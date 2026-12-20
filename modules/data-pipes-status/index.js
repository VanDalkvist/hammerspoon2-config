// Read-only consumer of source-owned event outcome receipts and PM2 wake admission.
const definitions=Object.freeze({
 "telegram-collector":{label:"Collection",counts:[["written","written"],["failed","failed"]]},
 knowledge:{label:"Publication",counts:[["created","created"],["updated","updated"],["unchanged","unchanged"],["failed","failed"],["oversized","oversized"]],extra:["records"]}
});
const statuses=Object.freeze({reconciled:["Last OK","normal"],partial:["Partial","warning"],disabled:["Disabled","normal"],unknown:["Unconfirmed","warning"]});
const stamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
function parseEventReceipt(raw,job){
 const keys=job==="telegram-collector"?["written","failed"]:job==="knowledge"?["records","created","updated","unchanged","failed","oversized"]:null;
 if(typeof raw!=="string"||raw.length>4096||!keys)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1||v.job!==job||!Number.isSafeInteger(v.observedAt)||v.observedAt<0||v.observedAt>8640000000000000||!["reconciled","partial","disabled","unknown"].includes(v.status))return null;
  const result={version:1,job,observedAt:v.observedAt,status:v.status};
  for(const key of keys){
   if(Object.hasOwn(v,key)){if(!Number.isSafeInteger(v[key])||v[key]<0)return null;result[key]=v[key];}
  }
  if(v.status==="reconciled"&&result.failed>0)return null;
  if(job==="knowledge"&&v.status==="partial"&&Array.isArray(v.failureCodes))
   result.failureCodes=[...new Set(v.failureCodes.filter(code=>typeof code==="string"&&/^[A-Z][A-Z0-9_]{0,80}$/.test(code)))].slice(0,10);
  return result;
 }catch(_){return null;}
}
const issueLabels=Object.freeze({
 reader_missing:"Run reader not built",reader_unavailable:"Run reader unavailable",
 store_unavailable:"Run history unavailable",no_receipt:"No recorded run",invalid_receipt:"Invalid run result"
});
function parseOperationIssues(issues){
 return Object.fromEntries(["collection","publication"].filter(key=>typeof issues?.[key]==="string"&&Object.hasOwn(issueLabels,issues[key])).map(key=>[key,issues[key]]));
}
const clock=t=>new Date(t).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
const time=t=>new Date(t).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const fmt=n=>n.toLocaleString("en-US");
function resultRow(job,receipt,now,issue){
 const def=definitions[job],label=def.label;
 if(!receipt||receipt.observedAt>now+90000){
  const state=receipt?"Invalid run time":typeof issue==="string"&&Object.hasOwn(issueLabels,issue)?issueLabels[issue]:"Run result unavailable";
  return {label,value:state,jobStatus:state,tone:"unknown",detail:"No usable terminal result for the latest automatic run",compactDetail:"",metrics:[]};
 }
 const [value,tone]=statuses[receipt.status];
 const nothing=receipt.status==="reconciled"?(job==="telegram-collector"&&receipt.written===0?"0 messages written":
   job==="knowledge"&&receipt.created===0&&receipt.updated===0?"No changes published":null):null;
 const counts=def.counts.filter(([k])=>Object.hasOwn(receipt,k)&&(receipt[k]>0||k==="written"||k==="created")).map(([k,unit])=>receipt[k]+" "+unit);
 const parts=[...counts,clock(receipt.observedAt)];
 const old=now-receipt.observedAt>900000;
 const short=[...(old?[value]:[]),...parts];
 const codes=receipt.failureCodes||[];
 return {label,value:old?"Stale result":value,tone:old?"warning":tone,
  detail:[...short,...codes,"Last automatic run"].join(" · "),
  jobStatus:old?"Older result":receipt.status==="reconciled"?(nothing||"Done"):receipt.status==="unknown"?"Run unconfirmed":value,
  metrics:job==="telegram-collector"?(receipt.written===undefined?[]:[{label:"Messages · last sync",value:fmt(receipt.written)}]):[
   ...(receipt.records===undefined?[]:[{label:"Records · last sync",value:fmt(receipt.records)}]),
   ...(receipt.created===undefined||receipt.updated===undefined?[]:[{label:"Created / updated",value:fmt(receipt.created)+" / "+fmt(receipt.updated)}])
  ],
  compactDetail:[(receipt.failed||0)>0?fmt(receipt.failed)+" failed":null,"Last "+time(receipt.observedAt)].filter(Boolean).join(" · ")};
}
function wakeRow(process,fresh,now){
 const label="Schedule";
 if(!fresh)return {label,value:"PM2 status unavailable",tone:"unknown"};
 if(!process)return {label,value:"Not registered",tone:"warning"};
 if(process.status!=="online")return {label,value:"Offline",tone:"warning",detail:"Process "+process.status};
 const receipt=process.wakeReceipt;
 if(!receipt||!stamp(receipt.nextAt)||receipt.nextAt>now+390000)return {label,value:"Schedule result unavailable",tone:"unknown",detail:"Latest scheduled request unavailable",compactDetail:""};
 const detail=[["Collect",receipt.collect],["Publish",receipt.publish]].sort((a,b)=>Number(a[1]==="accepted")-Number(b[1]==="accepted")).map(([label,status])=>label+" "+status).join(" · ");
 if(now>receipt.nextAt+90000)return {label,value:"Next tick overdue",tone:"warning",detail,compactDetail:detail};
 const next=new Date(receipt.nextAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
 const unconfirmed=receipt.collect!=="accepted"||receipt.publish!=="accepted";
 return {label,value:unconfirmed?"Wake unconfirmed":"Requests accepted",jobStatus:unconfirmed?"Request unconfirmed":"Scheduled",tone:unconfirmed?"warning":"normal",detail:detail+" · Next "+next,compactDetail:(unconfirmed?detail+" · ":"")+"Next "+next};
}
function projectDataPipes({collection,publication,issues},processes,fresh,now,overview=null){
 const collect=resultRow("telegram-collector",collection,now,issues?.collection),publish=resultRow("knowledge",publication,now,issues?.publication),c=overview?.collector;
 if(c){
  collect.metrics=[{label:"Sources",value:fmt(c.sources)},{label:"History ready",value:fmt(c.checkpointed)+" / "+fmt(c.sources)},...collect.metrics];
  collect.groups=c.groups.map(g=>({label:g.label,value:fmt(g.sources),unit:"sources"}));
  if(c.blocked>0)collect.tone="warning";
  collect.compactDetail=[c.initializing>0?fmt(c.initializing)+" initializing":null,c.newSources>0?fmt(c.newSources)+" awaiting first checkpoint":null,c.blocked>0?fmt(c.blocked)+" blocked":null,collect.compactDetail].filter(Boolean).join(" · ");
 }
 return {rows:[collect,publish,wakeRow(processes.find(p=>p.name==="data-pipes-wake"),fresh,now)]};
}

// Native CLI adapter runs in existing short-lived Node sample. Only bounded projections leave it.
function parseVarcOverview(raw){
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 const r=raw?.runtime,c=raw?.collector;
 const runtime=r&&["stopped","running-unverified","recovering-unverified","starting-or-stopping","unknown"].includes(r.state)&&["open","closed","unknown"].includes(r.composePort)?{state:r.state,composePort:r.composePort,profileMatches:[true,false,null].includes(r.profileMatches)?r.profileMatches:null}:null;
 const validLabel=v=>typeof v==="string"&&v.length>0&&v.length<=80&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(v);
 let collector=null;
 if(c&&[c.sources,c.checkpointed,c.initializing,c.newSources,c.blocked].every(count)&&c.checkpointed+c.initializing+c.newSources+c.blocked===c.sources&&Array.isArray(c.groups)&&c.groups.length<=1000&&c.groups.every(g=>validLabel(g.label)&&count(g.sources)&&g.sources<=c.sources)){
  collector={sources:c.sources,checkpointed:c.checkpointed,initializing:c.initializing,newSources:c.newSources,blocked:c.blocked,groups:c.groups.map(g=>({label:g.label,sources:g.sources}))};
 }
 return {runtime,collector};
}
function readVarcOverview({load,home,env},parse){
 const {execFileSync}=load("node:child_process");
 const read=args=>{try{return JSON.parse(execFileSync("varc",args,{encoding:"utf8",timeout:1500,maxBuffer:262144,env:{...env,HOME:home,VARC_EVENTS:"0"},stdio:["ignore","pipe","pipe"]}));}catch(_){return null;}};
 const runtime=read(["status","--json"]);
 const status=read(["telegram-collector","status"]);
 let collector=null;
 if(status&&Array.isArray(status.sourceSettings)&&status.sourceSettings.length<=1000){
  const groups=new Map();
  for(const s of status.sourceSettings){
   if(s?.active!==true)continue;
   const labels=Array.isArray(s.folders)&&s.folders.length?s.folders:[s.alias==="self"?"Self":"Other sources"];
   for(const label of new Set(labels))if(typeof label==="string")groups.set(label,(groups.get(label)||0)+1);
  }
  collector={sources:status.sources,checkpointed:status.checkpointed,initializing:status.initializing,newSources:status.newSources,blocked:status.blocked,groups:[...groups].map(([label,sources])=>({label,sources}))};
 }
 return parse({runtime,collector});
}
function projectRuntime(overview){
 const r=overview?.runtime;
 const state=r?.state==="running-unverified"&&r.composePort==="open"&&r.profileMatches===true?"Running":r?.state==="stopped"?"Stopped":r?.state==="recovering-unverified"?"Recovering":r?.state==="starting-or-stopping"?"Starting / stopping":r?.state==="running-unverified"?"Check Runtime":"Unknown";
 return {id:"varc",title:"vArc",rows:[{label:"Runtime",value:state,jobStatus:state,tone:state==="Running"?"normal":state==="Unknown"?"unknown":"warning",compactDetail:"",detail:r?"Runtime "+r.state+" · Compose "+r.composePort:"Runtime status unavailable"}]};
}

module.exports={parseOperationIssues,parseEventReceipt,projectDataPipes,parseVarcOverview,readVarcOverview,projectRuntime};
