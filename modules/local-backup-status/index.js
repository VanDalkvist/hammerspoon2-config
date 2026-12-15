// Read-only local backup presentation. The receipt belongs to Backups;
// the supervisor snapshot belongs to PM2. No process launches or writes.
const stamp=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
function parseReceipt(raw){
 if(typeof raw!=="string"||raw.length>262144)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version!==1||!["running","complete","partial","failed"].includes(r.status)||!stamp(r.startedAt)||!Array.isArray(r.sources)||!r.sources.length||r.sources.length>1000||new Set(r.sources.map(s=>s.id)).size!==r.sources.length)return null;
  if(r.status==="running"?r.finishedAt!==null:!stamp(r.finishedAt))return null;
  if(r.sources.some(s=>!s||!["pending","complete","failed"].includes(s.status)||typeof s.id!=="string"||!/^[a-z0-9][a-z0-9-]{0,62}$/.test(s.id)||(s.status==="complete"&&!/^[a-f0-9]{64}$/.test(s.snapshotId))))return null;
  const complete=r.sources.filter(s=>s.status==="complete").length;
  if(r.status==="complete"&&complete!==r.sources.length)return null;
  if(r.status==="partial"&&!complete||r.status==="failed"&&complete)return null;
  return {status:r.status,startedAt:r.startedAt,finishedAt:r.finishedAt,total:r.sources.length,complete};
 }catch(_){return null;}
}
const clock=x=>new Date(x).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
const time=x=>new Date(x).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
function projectLocalBackup({receipt,lock},processes,fresh,now=Date.now()){
 const p=processes.find(x=>x.name==="local-backup");
 const active=fresh&&p?.status==="online";
 const idle=fresh&&p?.status==="stopped"&&p.cronConfigured===true&&p.exitCode===0&&lock===false&&receipt?.status==="complete";
 const details=[];
 if(receipt){
  details.push(receipt.complete+"/"+receipt.total+" sources");
  if(receipt.finishedAt!==null)details.push("Last "+clock(receipt.finishedAt));
  if(receipt.finishedAt!==null&&receipt.finishedAt>=receipt.startedAt)details.push(((receipt.finishedAt-receipt.startedAt)/1000).toFixed(1)+" s");
 }
 let value,tone;
 if(!fresh){value="PM2 unknown";tone="unknown";}
 else if(!p){value="Not registered";tone="warning";}
 else if(lock===null){value="Status unavailable";tone="unknown";}
 else if(active){value="Running";tone="normal";}
 else if(lock||receipt?.status==="running"){value="Run interrupted?";tone="critical";}
 else if(receipt?.status==="partial"||receipt?.status==="failed"){value=receipt.status==="partial"?"Partial":"Failed";tone="critical";}
 else if(p.status==="errored"||p.exitCode!==null&&p.exitCode!==undefined&&p.exitCode!==0){value="Failed";tone="critical";}
 else if(!receipt){value="No receipt";tone="unknown";}
 else if(idle){value="Local copy";tone="normal";details.push("Idle · cron configured");}
 else{value="Check PM2";tone="warning";}
 if(receipt?.finishedAt!==null&&receipt?.finishedAt!==undefined&&now-receipt.finishedAt>36*3600000&&tone==="normal"&&!active){value="Overdue";tone="warning";}
 const short=receipt&&receipt.finishedAt!==null?["Last "+time(receipt.finishedAt)]:[];
 if(receipt?.status==="complete"){details.push("Cloud recovery unverified");}
 return {headingStatus:active?"Running":idle?"Idle":p?.status||"—",headingTone:tone,expectedIdle:idle&&tone==="normal"?["local-backup"]:[],rows:[{label:"Mac → iCloud",value,jobStatus:value, ...(receipt?{jobMetric:receipt.complete+" / "+receipt.total,metricSuffix:"sources",ratio:receipt.complete/receipt.total}:{}),tone,detail:details.join(" · "),compactDetail:short.join(" · ")}]};
}
function createLocalBackupSection(fs,now=Date.now){
 return (processes,fresh)=>{
  let receipt=null,lock=null;
  try{
   const root=fs.homeDirectory()+"/.local/state/local-backup";
   receipt=parseReceipt(fs.read(root+"/last-run.json",0,262145));
   if(typeof fs.exists==="function")lock=!!fs.exists(root+"/run.lock");
   else if(typeof fs.attributes==="function")lock=!!fs.attributes(root+"/run.lock");
  }catch(_){}
  return projectLocalBackup({receipt,lock},processes,fresh,now());
 };
}
module.exports={parseReceipt,projectLocalBackup,createLocalBackupSection};
