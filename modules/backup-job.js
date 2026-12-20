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
const diagnosticStages={reconcile_inventory:"GitHub inventory",github_inventory:"GitHub inventory",github_account:"GitHub account",gitlab_account:"GitLab account",gitlab_group:"GitLab group",source_visibility:"GitHub repository access",local_state:"Local backup state",preflight:"Preflight",transfer_verify:"Transfer verification"};
const diagnosticCodes=new Set(["provider_http","request_failed","account_mismatch","visibility_below_minimum","retry_source_not_visible","isolated_source_unavailable","failed"]);
function readDiagnostic(worker){
 const d=worker?.status==="failed"?worker.diagnostic:null;
 if(!d||typeof d.stage!=="string"||typeof d.code!=="string"||!Object.hasOwn(diagnosticStages,d.stage)||!diagnosticCodes.has(d.code))return null;
 return {stage:d.stage,code:d.code,...(d.code==="provider_http"&&n(d.httpStatus)!==null&&d.httpStatus>=400&&d.httpStatus<600?{httpStatus:d.httpStatus}:{})};
}
// A local reconcile writes the worker receipt, not the PM2 scheduler receipt.
function newerLocalOutcome(schedule,worker,now){
 if(schedule?.status!=="blocked"||schedule.reason!=="discovery_gap"||worker?.phase!=="finished")return null;
 const success=worker.status==="complete"&&worker.reason==="verified"&&worker.counts?.pending===0&&n(worker.counts?.examined)!==null&&worker.counts.examined>0;
 const failure=(worker.status==="failed"&&worker.reason==="provider_or_state_failure")||(worker.status==="review"&&worker.reason==="pending_repositories");
 if(!success&&!failure)return null;
 const blockedAt=n(schedule.finishedAt),startedAt=stamp(worker.startedAt),finishedAt=stamp(worker.finishedAt);
 if(blockedAt===null||startedAt===null||finishedAt===null||startedAt<=blockedAt||finishedAt<startedAt||finishedAt>now)return null;
 if(typeof worker.runId!=="string"||!(/^[a-f0-9-]{36}$/).test(worker.runId))return null;
 return {status:worker.status,reason:worker.reason,startedAt,finishedAt,nextAt:schedule.nextAt,source:"local_worker",counts:worker.counts};
}
function copyReceipt(clipboard,receipt,worker,counts,diagnostic){
 const base={kind:"copy",label:"Copy latest GitHub → GitLab backup log"};
 if(typeof clipboard?.writeString!=="function"||!receipt)return {...base,reason:"Backup log unavailable"};
 const log={job:"varc-backup",status:receipt.status};
 if(receipt.source==="local_worker")log.source=receipt.source;
 if(receiptReasons.has(receipt.reason))log.reason=receipt.reason;
 if(receiptPhases.has(worker?.phase))log.phase=worker.phase;
 if(diagnostic)log.diagnostic=diagnostic;
 for(const key of ["startedAt","finishedAt","nextAt"]){
  const value=n(receipt[key]);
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
 if(schedule?.version!==1||schedule.job!=="varc-backup"||typeof schedule.status!=="string"||!Object.hasOwn(statuses,schedule.status)||n(schedule.nextAt)===null||n(schedule.updatedAt)===null)schedule=null;
 const process=processes.find(p=>p.name==="varc-backup");
 const active=fresh&&process?.status==="online";
 const relevant=worker&&schedule&&n(schedule.startedAt)!==null&&stamp(worker.startedAt)!==null&&stamp(worker.startedAt)>=schedule.startedAt-1000;
 const recovery=active&&schedule&&now<=schedule.nextAt+90000?newerLocalOutcome(schedule,worker,now):null;
 const outcome=recovery||schedule;
 const counts=relevant&&schedule.status==="running"?worker.counts:outcome?.counts;
 const workerMatchesSchedule=relevant&&(schedule.status==="running"||stamp(worker.startedAt)<=n(schedule.finishedAt));
 const terminalWorkerAt=stamp(worker?.finishedAt);
 const sameFailedRun=workerMatchesSchedule&&terminalWorkerAt!==null&&terminalWorkerAt<=n(schedule.finishedAt)&&worker.reason===schedule.reason;
 const diagnostic=outcome?.status==="failed"&&(recovery||sameFailedRun)?readDiagnostic(worker):null;
 const failureDetail=diagnostic?diagnosticStages[diagnostic.stage]+" · "+(diagnostic.httpStatus?"HTTP "+diagnostic.httpStatus:safe(diagnostic.code)):null;
 const details=[];
 for(const [key,label] of [["examined","examined"],["matched","already matched"],["verified","verified"],["pending","pending"]]){
  const value=n(counts?.[key]);if(value!==null)details.push(value+" "+label);
 }
 if(schedule&&schedule.status==="running"&&relevant&&safe(worker.phase))details.push(safe(worker.phase));
 else if(outcome&&(failureDetail||safe(outcome.reason)))details.push(failureDetail||safe(outcome.reason));
 const value=!fresh?"PM2 unknown":!process?"Not installed":!active?"Offline":!schedule?"Status unavailable":now>schedule.nextAt+90000?"Status stale":statuses[outcome.status];
 const tone=!active||!schedule?"unknown":now>schedule.nextAt+90000?"warning":["failed","interrupted","blocked"].includes(outcome.status)?"critical":["review","busy"].includes(outcome.status)?"warning":"normal";
 const reason=!fresh?"PM2 status unavailable":!active?"Scheduler offline":!schedule?"Scheduler receipt unavailable":now>schedule.nextAt+90000?"Scheduler receipt stale":schedule.status==="running"?"Already running":!(/^[a-f0-9]{16}$/.test(schedule.manualToken||""))?"Update scheduler":null;
 if(schedule){const last=n(outcome.finishedAt);if(last!==null)details.push("Last "+clock(last));details.push("Next "+clock(schedule.nextAt));}
 const short=[];
 if(active&&schedule&&now<=schedule.nextAt+90000){
  if(schedule.status==="running"){
   if(n(counts?.pending)!==null)short.push(counts.pending+" pending");
   if(relevant&&safe(worker.phase))short.push(safe(worker.phase));
  }else{
   if((failureDetail||safe(outcome.reason))&&tone!=="normal")short.push(failureDetail||safe(outcome.reason));
   
   if(n(outcome.finishedAt)!==null&&tone==="normal")short.push("Last "+time(outcome.finishedAt));
   short.push("Next "+time(schedule.nextAt));
  }
 }else short.push(...details);
 const runIdentity=outcome?JSON.stringify([outcome.startedAt??null,outcome.finishedAt??null,outcome.status]):null;
 const metric=active&&outcome?.status==="running"?n(counts?.pending):active&&outcome?.status==="complete"?n(counts?.verified):null;
 const rows=[{jobId:"backup",label:"GitHub → GitLab",value,jobStatus:value,tone,runIdentity,...(metric!==null?{jobMetric:metric.toLocaleString("en-US"),metricSuffix:schedule.status==="running"?"pending":"verified"}:{}),detail:details.join(" · "),compactDetail:short.join(" · "),...(action?{action:action("backup",reason,runIdentity)}:{}),...(clipboard?{copyAction:copyReceipt(clipboard,outcome,recovery||workerMatchesSchedule?worker:null,counts,diagnostic)}:{})}];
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
