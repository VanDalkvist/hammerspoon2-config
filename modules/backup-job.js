// Read-only presentation of independent PM2 backup scheduling and product receipts.
const statuses={waiting:"Scheduled",running:"Running",complete:"Verified",review:"Needs review",failed:"Failed",blocked:"Blocked",busy:"Busy",interrupted:"Interrupted"};
const n=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const stamp=x=>typeof x==="string"&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
const safe=x=>typeof x==="string"&&/^[a-z_]{1,80}$/.test(x)?x.replace(/_/g," "):null;
function parse(raw){if(typeof raw!=="string"||raw.length>16384)return null;try{const value=JSON.parse(raw);return value&&typeof value==="object"&&!Array.isArray(value)?value:null;}catch(_){return null;}}
const clock=x=>new Date(x).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
function projectBackup(read,processes,fresh,now=Date.now(),action=null){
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
 const tone=!active||!schedule?"unknown":now>schedule.nextAt+90000?"warning":["failed","interrupted","blocked"].includes(schedule.status)?"critical":["review","busy"].includes(schedule.status)?"warning":schedule.status==="waiting"?"unknown":"normal";
 const reason=!fresh?"PM2 status unavailable":!active?"Scheduler offline":!schedule?"Scheduler receipt unavailable":now>schedule.nextAt+90000?"Scheduler receipt stale":schedule.status==="running"?"Already running":!(/^[a-f0-9]{16}$/.test(schedule.manualToken||""))?"Update scheduler":null;
 const rows=[{label:"GitHub → GitLab",value,tone,detail:details.join(" · "),...(action?{action:action("backup",reason)}:{})}];
 if(schedule){const last=n(schedule.finishedAt);rows.push({label:"Next backup",value:clock(schedule.nextAt),tone:active?"normal":"unknown",detail:last===null?"Daily · 02:00 UTC":"Last finish "+clock(last)});}
 return {title:"Backup",note:"Verified refs · daily PM2 schedule",rows};
}
function createBackupSection(fs,action=null){
 return (processes,fresh)=>projectBackup(kind=>{
  if(typeof fs?.read!=="function"||typeof fs?.homeDirectory!=="function")return null;
  const home=fs.homeDirectory();
  const file=kind==="schedule"?"/.local/state/harness-settings/backup-job/status.json":"/.local/state/gickup-guard/.gickup-guard/receipt.json";
  return fs.read(home+file,0,16385);
 },processes,fresh,Date.now(),action);
}
module.exports={projectBackup,createBackupSection};
