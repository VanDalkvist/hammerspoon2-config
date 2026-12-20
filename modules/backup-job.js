// Read-only presentation of independent PM2 backup scheduling and product receipts.
const statuses={waiting:"Scheduled",running:"Running",complete:"Verified",review:"Needs review",failed:"Failed",blocked:"Blocked",busy:"Busy",interrupted:"Interrupted"};
const n=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const stamp=x=>typeof x==="string"&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
const safe=x=>typeof x==="string"&&/^[a-z_]{1,80}$/.test(x)?x.replace(/_/g," "):null;
function parse(raw){if(typeof raw!=="string"||raw.length>16384)return null;try{const value=JSON.parse(raw);return value&&typeof value==="object"&&!Array.isArray(value)?value:null;}catch(_){return null;}}
const clock=x=>new Date(x).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
const time=x=>new Date(x).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const receiptReasons=new Set(["verified","pending_repositories","provider_or_state_failure","discovery_gap","seed_required","credentials_missing","lock_present","invalid_config","transport_unavailable","node_24_required","worker_outcome_unconfirmed","state_unavailable","process_interrupted","previous_run_interrupted","varc_exit","invalid_varc_receipt","spawn_failed"]);
const receiptPhases=new Set(["preflight","transfer_verify","finished"]);
function copyReceipt(clipboard,schedule,worker,counts){
 const base={kind:"copy",label:"Copy latest GitHub → GitLab backup log"};
 if(typeof clipboard?.writeString!=="function"||!schedule)return {...base,reason:"Backup log unavailable"};
 const log={job:"varc-backup",status:schedule.status};
 if(receiptReasons.has(schedule.reason))log.reason=schedule.reason;
 if(receiptPhases.has(worker?.phase))log.phase=worker.phase;
 for(const key of ["startedAt","finishedAt","nextAt"]){
  const value=n(schedule[key]);
  if(value!==null&&value<=8640000000000000)log[key]=new Date(value).toISOString();
 }
 log.counts=Object.fromEntries(["examined","matched","empty","queued","verified","pending"]
  .filter(key=>n(counts?.[key])!==null).map(key=>[key,counts[key]]));
 return {...base,run:()=>{
  try{return clipboard.writeString(JSON.stringify(log,null,2))===false?"Backup log unavailable":"Copied backup log";}
  catch(_){return "Backup log unavailable";}
 }};
}
function projectBackup(read,processes,fresh,now=Date.now(),action=null,clipboard=null){
 let schedule=null,worker=null;
 try{schedule=parse(read("schedule"));worker=parse(read("receipt"));}catch(_){}
 if(schedule?.version!==1||schedule.job!=="varc-backup"||!Object.hasOwn(statuses,schedule.status)||n(schedule.nextAt)===null||n(schedule.updatedAt)===null)schedule=null;
 const process=processes.find(p=>p.name==="varc-backup");
 const active=fresh&&process?.status==="online";
 const relevant=worker&&schedule&&n(schedule.startedAt)!==null&&stamp(worker.startedAt)!==null&&stamp(worker.startedAt)>=schedule.startedAt-1000;
 const counts=relevant&&schedule.status==="running"?worker.counts:schedule?.counts;
 const details=[];
 for(const [key,label] of [["examined","examined"],["matched","already matched"],["verified","verified"],["pending","pending"]]){
  const value=n(counts?.[key]);if(value!==null)details.push(value+" "+label);
 }
 if(schedule&&schedule.status==="running"&&relevant&&safe(worker.phase))details.push(safe(worker.phase));
 else if(schedule&&safe(schedule.reason))details.push(safe(schedule.reason));
 const value=!fresh?"PM2 unknown":!process?"Not installed":!active?"Offline":!schedule?"Status unavailable":now>schedule.nextAt+90000?"Status stale":statuses[schedule.status];
 const tone=!active||!schedule?"unknown":now>schedule.nextAt+90000?"warning":["failed","interrupted","blocked"].includes(schedule.status)?"critical":["review","busy"].includes(schedule.status)?"warning":"normal";
 const reason=!fresh?"PM2 status unavailable":!active?"Scheduler offline":!schedule?"Scheduler receipt unavailable":now>schedule.nextAt+90000?"Scheduler receipt stale":schedule.status==="running"?"Already running":!(/^[a-f0-9]{16}$/.test(schedule.manualToken||""))?"Update scheduler":null;
 if(schedule){const last=n(schedule.finishedAt);if(last!==null)details.push("Last "+clock(last));details.push("Next "+clock(schedule.nextAt));}
 const short=[];
 if(active&&schedule&&now<=schedule.nextAt+90000){
  if(schedule.status==="running"){
   if(n(counts?.pending)!==null)short.push(counts.pending+" pending");
   if(relevant&&safe(worker.phase))short.push(safe(worker.phase));
  }else{
   if(safe(schedule.reason)&&tone!=="normal")short.push(safe(schedule.reason));
   
   if(n(schedule.finishedAt)!==null&&tone==="normal")short.push("Last "+time(schedule.finishedAt));
   short.push("Next "+time(schedule.nextAt));
  }
 }else short.push(...details);
 const runIdentity=schedule?JSON.stringify([schedule.startedAt??null,schedule.finishedAt??null,schedule.status]):null;
 const metric=active&&schedule?.status==="running"?n(counts?.pending):active&&schedule?.status==="complete"?n(counts?.verified):null;
 const rows=[{jobId:"backup",label:"GitHub → GitLab",value,jobStatus:value,tone,runIdentity,...(metric!==null?{jobMetric:metric.toLocaleString("en-US"),metricSuffix:schedule.status==="running"?"pending":"verified"}:{}),detail:details.join(" · "),compactDetail:short.join(" · "),...(action?{action:action("backup",reason,runIdentity)}:{}),...(clipboard?{copyAction:copyReceipt(clipboard,schedule,relevant?worker:null,counts)}:{})}];
 return {title:"Backup",note:"Verified refs · daily PM2 schedule",rows};
}
function createBackupSection(fs,action=null,clipboard=null){
 return (processes,fresh)=>projectBackup(kind=>{
  if(typeof fs?.read!=="function"||typeof fs?.homeDirectory!=="function")return null;
  const home=fs.homeDirectory();
  const file=kind==="schedule"?"/.local/state/harness-settings/backup-job/status.json":"/.local/state/gickup-guard/.gickup-guard/receipt.json";
  return fs.read(home+file,0,16385);
 },processes,fresh,Date.now(),action,clipboard);
}
module.exports={projectBackup,createBackupSection};
