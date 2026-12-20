// Read-only consumer of source-owned event outcome receipts and PM2 wake admission.
const definitions=Object.freeze({
 "telegram-collector":{label:"On this Mac",counts:[["written","written"],["failed","failed"]]},
 knowledge:{label:"Remote · R2",counts:[["created","uploaded"],["updated","updated"],["oversized","oversized"]]}
});
const inventoryReasons=Object.freeze({"R2_INVENTORY_ACCESS_DENIED":"permission denied","R2_INVENTORY_TIMEOUT":"check timed out","R2_INVENTORY_INVALID_RESPONSE":"invalid response","R2_INVENTORY_PAGE_LIMIT":"scan limit reached","R2_INVENTORY_CREDENTIALS_MISSING":"credentials missing","R2_INVENTORY_UNAVAILABLE":"check unavailable","R2_INVENTORY_RATE_LIMITED":"rate limit reached"});
const statusLabels=Object.freeze({reconciled:"Last OK",partial:"Partial",disabled:"Disabled",unknown:"Unconfirmed"});
const stamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
const count=n=>Number.isSafeInteger(n)&&n>=0;
function parseEventReceipt(raw,job){
 // This function is serialized into the existing native Node sample; no closure dependencies.
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const stamp=n=>count(n)&&n<=8640000000000000;
 const keys=job==="telegram-collector"?["written","failed"]:job==="knowledge"?["records","created","updated","unchanged","failed","oversized"]:null;
 if(typeof raw!=="string"||raw.length>4096||!keys)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1||v.job!==job||!Number.isSafeInteger(v.observedAt)||v.observedAt<0||v.observedAt>8640000000000000||!["reconciled","partial","disabled","unknown"].includes(v.status))return null;
  const result={version:1,job,observedAt:v.observedAt,status:v.status};
  for(const key of keys){
   if(Object.hasOwn(v,key)){if(!Number.isSafeInteger(v[key])||v[key]<0)return null;result[key]=v[key];}
  }
  if(job==="knowledge"){
   for(const key of ["localTotal","confirmedTotal"])if(count(v[key]))result[key]=v[key];
   if(count(v.remoteTotal)&&stamp(v.remoteCheckedAt)&&stamp(v.remoteFreshUntil)&&v.remoteFreshUntil>v.remoteCheckedAt&&v.remoteCheckedAt<=v.observedAt)for(const key of ["remoteTotal","remoteCheckedAt","remoteFreshUntil"])result[key]=v[key];
  }
  if(v.status==="reconciled"&&result.failed>0)return null;
  if(job==="knowledge"&&Array.isArray(v.failureCodes)){
   const inventory=["R2_INVENTORY_ACCESS_DENIED","R2_INVENTORY_TIMEOUT","R2_INVENTORY_INVALID_RESPONSE","R2_INVENTORY_PAGE_LIMIT","R2_INVENTORY_CREDENTIALS_MISSING","R2_INVENTORY_UNAVAILABLE","R2_INVENTORY_RATE_LIMITED"];
   const codes=[...new Set(v.failureCodes.filter(code=>typeof code==="string"&&
    (inventory.includes(code)||v.status==="partial"&&!code.startsWith("R2_INVENTORY_")&&/^[A-Z][A-Z0-9_]{0,80}$/.test(code))))].slice(0,10);
   if(codes.length)result.failureCodes=codes;
  }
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
const quantity=(n,unit)=>fmt(n)+" "+unit+(n===1?"":"s");
function resultRow(job,receipt,now,issue){
 const def=definitions[job],label=def.label;
 const collection=job==="telegram-collector",remoteTotalNote=collection?"":"Remote total not checked";
 const scope=collection?"Knowledge keeps messages as JSON on this Mac; SQLite keeps progress and receipts":"Only configured routes can upload";
 if(!receipt||receipt.observedAt>now+90000){
  const state=receipt?"Invalid run time":typeof issue==="string"&&Object.hasOwn(issueLabels,issue)?issueLabels[issue]:"Run result unavailable";
  return {label,value:state,jobStatus:state,tone:"unknown",detail:"No usable terminal result for the latest automatic run · "+scope,compactDetail:remoteTotalNote};
 }
 const {status,observedAt,failed}=receipt;
 const old=now-observedAt>900000;
 let jobStatus=status==="disabled"?"Disabled":status==="unknown"?"Run result unconfirmed":collection?"Collection complete":"Publication complete";
 let reason=null;
 if(status==="partial"||status==="reconciled"){
  if(collection){
   if(receipt.written!==undefined)jobStatus=quantity(receipt.written,"message")+" saved";
   else if(status==="partial")jobStatus="Incomplete collection";
   if(status==="partial")reason=failed>0?quantity(failed,"source")+" failed":failed===0?"Page limit reached":"Incomplete pass";
  }else{
   const changes=[receipt.created>0?fmt(receipt.created)+" uploaded":null,receipt.updated>0?fmt(receipt.updated)+" updated":null].filter(Boolean).join(" · ");
   if(changes)jobStatus=changes;
   else if(status==="partial")jobStatus="Incomplete publication";
   else if(receipt.created===0&&receipt.updated===0)jobStatus="No new uploads";
   if(status==="partial")reason=failed>0?quantity(failed,"route")+" failed":changes?"Incomplete publication":null;
  }
 }
 const when=(old?"Older result ":status==="unknown"?"Last attempt ":collection?"Last collection ":"Last sync ")+time(observedAt);
 const counts=def.counts.filter(([key])=>receipt[key]>0).map(([key,unit])=>fmt(receipt[key])+" "+unit);
 const tone=old||status==="unknown"||status==="partial"&&(!collection||failed!==0)?"warning":"normal";
 const failures=(receipt.failureCodes||[]).filter(code=>!code.startsWith("R2_INVENTORY_"));
 const inventory=(receipt.failureCodes||[]).find(code=>Object.hasOwn(inventoryReasons,code));
 const inventoryNote=inventory?"R2 inventory: "+inventoryReasons[inventory]:null;
 return {label,value:old?"Stale result":statusLabels[status],jobStatus,tone,reason,
  inventoryNote,detail:[clock(observedAt),...counts,...failures,inventoryNote,
   !collection&&receipt.records!==undefined?quantity(receipt.records,"local record")+" checked across routes":null,scope].filter(Boolean).join(" · "),
  compactDetail:[when,reason,inventoryNote,remoteTotalNote].filter(Boolean).join(" · ")};
}
function wakeRow(process,fresh,now){
 const label="Schedule";
 if(!fresh)return {label,value:"PM2 status unavailable",tone:"unknown"};
 if(!process)return {label,value:"Not registered",tone:"warning"};
 if(process.status!=="online")return {label,value:"Offline",tone:"warning",detail:"Process "+process.status,compactDetail:"Check the PM2 wake process"};
 const receipt=process.wakeReceipt;
 if(!receipt||!stamp(receipt.nextAt)||receipt.nextAt>now+390000)return {label,value:"Schedule result unavailable",tone:"unknown",detail:"Latest scheduled request unavailable",compactDetail:""};
 const detail="Collection "+receipt.collect+" · Publication "+receipt.publish;
 if(now>receipt.nextAt+90000)return {label,value:"Next tick overdue",tone:"warning",detail,compactDetail:"Check the PM2 wake process"};
 const next="Next "+new Date(receipt.nextAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
 const missing=[receipt.collect!=="accepted"?"Collection":null,receipt.publish!=="accepted"?"Publication":null].filter(Boolean);
 const warning=missing.length===2?"Both requests unconfirmed":missing.length===1?missing[0]+" request unconfirmed":null;
 return {label,value:warning?"Wake unconfirmed":"Requests accepted",jobStatus:next,tone:warning?"warning":"normal",
  detail:detail+" · "+next,compactDetail:warning?warning+" · Check Runtime if it repeats":""};
}
function historyNote(c){
 if(!c)return undefined;
 const remaining=c.initializing+c.newSources;
 const pending=remaining>0?"History not ready · "+quantity(remaining,"source"):null;
 const blocked=c.blocked>0?"History status unreadable · "+quantity(c.blocked,"source"):null;
 return [pending,blocked].filter(Boolean).join(" · ")||undefined;
}
function projectDataPipes({collection,publication,issues},processes,fresh,now,overview=null){
 const collect=resultRow("telegram-collector",collection,now,issues?.collection),publish=resultRow("knowledge",publication,now,issues?.publication);
 const totals=publication&&stamp(publication.observedAt)&&publication.observedAt<=now+90000?publication:null;
 const promote=(row,title,note)=>{
  row.compactDetail=[note,row.jobStatus,row.compactDetail].filter(Boolean).join(" · ");
  row.jobStatus=title;
 };
 if(count(totals?.localTotal)){
  const measured="Local count "+clock(totals.observedAt);
  collect.detail=[collect.detail,measured].filter(Boolean).join(" · ");
  promote(collect,quantity(totals.localTotal,"local record"),now-totals.observedAt>900000?measured:null);
 }
 if(count(totals?.remoteTotal)&&stamp(totals.remoteCheckedAt)&&stamp(totals.remoteFreshUntil)&&totals.remoteFreshUntil>totals.remoteCheckedAt&&totals.remoteCheckedAt<=now){
  const stale=now>=totals.remoteFreshUntil;
  publish.detail=[publish.detail,"Count verified from R2 object metadata; document bodies and search indexing are not checked",
   count(totals.confirmedTotal)?quantity(totals.confirmedTotal,"prior journal confirmation"):null].filter(Boolean).join(" · ");
  publish.compactDetail=[(stale?"Stale R2 check ":"R2 checked ")+clock(totals.remoteCheckedAt),
   "Last sync: "+publish.jobStatus,publish.reason,publish.inventoryNote].filter(Boolean).join(" · ");
  publish.jobStatus=quantity(totals.remoteTotal,"record")+" in R2";
  if(stale)publish.tone="warning";
 }else if(count(totals?.confirmedTotal)){
  promote(publish,fmt(totals.confirmedTotal)+" previously confirmed",null);
 }
 const c=overview?.collector;
 if(c?.blocked>0)collect.tone="warning";
 return {headingStatus:"",note:historyNote(c),rows:[collect,publish,wakeRow(processes.find(p=>p.name==="data-pipes-wake"),fresh,now)]};
}

// Native CLI adapter runs in existing short-lived Node sample. Only bounded projections leave it.
function parseVarcOverview(raw){
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 const r=raw?.runtime,c=raw?.collector;
 const runtime=r&&["stopped","running-unverified","recovering-unverified","starting-or-stopping","unknown"].includes(r.state)&&["open","closed","unknown"].includes(r.composePort)?{state:r.state,composePort:r.composePort,profileMatches:[true,false,null].includes(r.profileMatches)?r.profileMatches:null}:null;
 let collector=null;
 if(c&&[c.sources,c.checkpointed,c.initializing,c.newSources,c.blocked].every(count)&&c.checkpointed+c.initializing+c.newSources+c.blocked===c.sources){
  collector={sources:c.sources,checkpointed:c.checkpointed,initializing:c.initializing,newSources:c.newSources,blocked:c.blocked};
 }
 return {runtime,collector};
}
function readVarcOverview({load,home,env},parse){
 const {execFileSync}=load("node:child_process");
 const read=args=>{try{return JSON.parse(execFileSync("varc",args,{encoding:"utf8",timeout:1500,maxBuffer:262144,env:{...env,HOME:home,VARC_EVENTS:"0"},stdio:["ignore","pipe","pipe"]}));}catch(_){return null;}};
 const runtime=read(["status","--json"]);
 const status=read(["telegram-collector","status"]);
 return parse({runtime,collector:status});
}
function projectRuntime(overview){
 const r=overview?.runtime;
 const state=r?.state==="running-unverified"&&r.composePort==="open"&&r.profileMatches===true?"Running":r?.state==="stopped"?"Stopped":r?.state==="recovering-unverified"?"Recovering":r?.state==="starting-or-stopping"?"Starting / stopping":r?.state==="running-unverified"?"Check Runtime":"Unknown";
 return {id:"varc",title:"vArc",rows:[{label:"Runtime",value:state,jobStatus:state,tone:state==="Running"?"normal":state==="Unknown"?"unknown":"warning",compactDetail:"",detail:r?"Runtime "+r.state+" · Compose "+r.composePort:"Runtime status unavailable"}]};
}

module.exports={parseOperationIssues,parseEventReceipt,projectDataPipes,parseVarcOverview,readVarcOverview,projectRuntime};
