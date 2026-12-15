// Read-only consumer of source-owned event outcome receipts and PM2 wake admission.
const definitions=Object.freeze({
 "telegram-collector":{label:"Collection",counts:[["written","written"],["failed","failed"]]},
 knowledge:{label:"Publication",counts:[["created","created"],["updated","updated"],["unchanged","unchanged"],["failed","failed"],["oversized","oversized"]],extra:["records"]}
});
const statuses=Object.freeze({reconciled:["Last OK","normal"],partial:["Partial","warning"],disabled:["Disabled","normal"],unknown:["Unconfirmed","warning"]});
const stamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
function parseEventReceipt(raw,job){
 if(typeof raw!=="string"||raw.length>4096||!Object.hasOwn(definitions,job))return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1||v.job!==job||!stamp(v.observedAt)||!Object.hasOwn(statuses,v.status))return null;
  const result={version:1,job,observedAt:v.observedAt,status:v.status},def=definitions[job];
  for(const key of [...def.counts.map(([k])=>k),...(def.extra||[])]){
   if(Object.hasOwn(v,key)){if(!Number.isSafeInteger(v[key])||v[key]<0)return null;result[key]=v[key];}
  }
  if(v.status==="reconciled"&&result.failed>0)return null;
  if(job==="knowledge"&&v.status==="partial"&&Array.isArray(v.failureCodes))
   result.failureCodes=[...new Set(v.failureCodes.filter(code=>typeof code==="string"&&/^[A-Z][A-Z0-9_]{0,80}$/.test(code)))].slice(0,10);
  return result;
 }catch(_){return null;}
}
const clock=t=>new Date(t).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
function resultRow(job,receipt,now){
 const def=definitions[job],label=def.label;
 if(!receipt||receipt.observedAt>now+90000)return {label,value:"Unknown",tone:"unknown",detail:"No current automatic result receipt"};
 const [value,tone]=statuses[receipt.status];
 const counts=def.counts.filter(([k])=>Object.hasOwn(receipt,k)&&(receipt[k]>0||k==="written"||k==="created")).map(([k,unit])=>receipt[k]+" "+unit);
 const parts=[...counts,clock(receipt.observedAt)];
 const old=now-receipt.observedAt>900000;
 const short=[...(old?[value]:[]),...parts];
 const codes=receipt.failureCodes||[];
 return {label,value:old?"Stale result":value,tone:old?"warning":tone,
  detail:[...short,...codes,"Last automatic run"].join(" · "),
  compactDetail:[...short,...codes.slice(0,1)].join(" · ")};
}
function wakeRow(process,fresh,now){
 const label="Wake clock";
 if(!fresh)return {label,value:"Unknown",tone:"unknown"};
 if(!process)return {label,value:"Not registered",tone:"warning"};
 if(process.status!=="online")return {label,value:"Offline",tone:"warning",detail:"Process "+process.status};
 const receipt=process.wakeReceipt;
 if(!receipt||!stamp(receipt.nextAt)||receipt.nextAt>now+390000)return {label,value:"Wake unknown",tone:"unknown",detail:"No current request receipt"};
 const detail="Collect "+receipt.collect+" · Publish "+receipt.publish;
 if(now>receipt.nextAt+90000)return {label,value:"Wake stale",tone:"warning",detail};
 const next=new Date(receipt.nextAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
 const unconfirmed=receipt.collect!=="accepted"||receipt.publish!=="accepted";
 return {label,value:unconfirmed?"Wake unconfirmed":"Requests accepted",tone:unconfirmed?"warning":"normal",detail:unconfirmed?detail+" · Next "+next:"Next "+next};
}
function projectDataPipes({collection,publication},processes,fresh,now){
 return {rows:[resultRow("telegram-collector",collection,now),resultRow("knowledge",publication,now),wakeRow(processes.find(p=>p.name==="data-pipes-wake"),fresh,now)]};
}
function createDataPipesSection(fs,now=Date.now){
 const read=job=>{
  if(typeof fs?.read!=="function"||typeof fs?.homeDirectory!=="function")return null;
  try{return parseEventReceipt(fs.read(fs.homeDirectory()+"/.local/state/varc-meat/"+job+"/last-event-result.json",0,4097),job);}catch(_){return null;}
 };
 return (processes,fresh)=>projectDataPipes({collection:read("telegram-collector"),publication:read("knowledge")},processes,fresh,now());
}
module.exports={parseEventReceipt,projectDataPipes,createDataPipesSection};
