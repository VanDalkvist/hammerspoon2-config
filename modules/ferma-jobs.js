// Read-only projection of scheduler status files. No Ferma execution or credentials.
const catalogPath="/Projects/harness-settings/configs/macos/ferma-jobs/processes.json";
const statusPath="/.local/state/harness-settings/ferma-jobs/";
const labels={import:"Import",enrich:"Enrichment",snapshot:"Publish"};
const safeId=id=>typeof id==="string"&&/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)&&id.length<=48;
const boundedRead=(fs,path,max)=>typeof fs?.read==="function"&&typeof fs?.homeDirectory==="function"
 ?fs.read(fs.homeDirectory()+path,0,max+1):null;
function parseJobCatalog(raw){
 if(typeof raw!=="string"||raw.length>8192)return null;
 try{
  const catalog=JSON.parse(raw);
  if(!catalog||typeof catalog!=="object"||Array.isArray(catalog))return null;
  const entries=Object.entries(catalog);
  if(!entries.length||entries.length>32)return null;
  const jobs=[];
  let enrichmentSeen=false;
  for(const [id,def] of entries){
   if(!safeId(id)||!def||!Object.hasOwn(labels,def.command)||!(def.manualStart===undefined||typeof def.manualStart==="boolean"))return null;
   const manual=def.command==="enrich";
   if(manual&&enrichmentSeen)return null;
   if(manual)enrichmentSeen=true;
   if(manual?(!["manual","twice_daily"].includes(def.cadence)||def.period!==undefined):(def.cadence!=="hourly"||typeof def.period!=="string"||!/^[1-9][0-9]{0,3}d$/.test(def.period)))return null;
   jobs.push({id,command:def.command,manual,cadence:def.cadence,period:def.period,manualStart:def.manualStart===true,label:labels[def.command]+(def.period?" "+def.period:"")});
  }
  return jobs;
 }catch(_){return null;}
}
function fermaGroup(jobs){
 return {id:"ferma",title:"Ferma",services:(jobs??[]).map(job=>["ferma-"+job.id,job.label])};
}
const statusNames={waiting:"Scheduled",running:"Running",complete:"Complete",idle:"Unchanged",progress:"Batch complete",deferred:"Deferred",review:"Needs review",paused:"Paused",failed:"Failed",interrupted:"Interrupted"};
const counts=["expected","completed","commits","failed"];
const n=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const f=v=>v===null?"—":String(v);
const safe=v=>typeof v==="string"&&/^[a-z][a-z0-9_]{0,79}$/.test(v)?v:null;
const human=v=>v?v.replace(/_/g," "):"";
function parseStatus(raw,job){
    if(typeof raw!=="string"||raw.length>16384)return null;
    try{
        const s=JSON.parse(raw);
        if(s.version!==1||s.job!==job.id||!Object.hasOwn(statusNames,s.status)||n(s.updatedAt)===null||(job.manual?(s.nextAt!==null||s.intervalMinutes!==null):(n(s.nextAt)===null||n(s.intervalMinutes)===null||s.intervalMinutes===0))||!s.counts||typeof s.counts!=="object")return null;
        // Older monthly receipts omit both fields; a present conflicting value is never monthly evidence.
        if(s.scheduledPeriod!==undefined?s.scheduledPeriod!==job.period:
          job.period!==undefined&&job.period!=="30d")return null;
        if(s.period!==undefined&&s.period!==job.period)return null;
        return {status:s.status,phase:safe(s.phase),reason:safe(s.reason),intervalMinutes:s.intervalMinutes,
            manualReady:typeof s.manualToken==="string"&&/^[a-f0-9]{16}$/.test(s.manualToken),updatedAt:s.updatedAt,nextAt:s.nextAt,startedAt:n(s.startedAt),finishedAt:n(s.finishedAt),cooldownUntil:n(s.cooldownUntil),hold:s.hold===true,
            counts:Object.fromEntries(counts.map(k=>[k,n(s.counts[k])]))};
    }catch(_){return null;}
}
function clock(t){return new Date(t).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hourCycle:"h23"});}
function dateClock(t){return new Date(t).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});}
// The native Ferma audit owns the corpus and run metrics. No scheduler inference.
function parseEnrichmentStatus(raw){
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 const i=raw?.inventory,r=raw?.run;
 const inventory=i&&count(i.total)&&count(i.remaining)&&i.remaining<=i.total&&typeof i.partial==="boolean"?{total:i.total,remaining:i.remaining,partial:i.partial}:null;
 const run=r&&["running","complete","idle","progress","deferred","review","paused","failed","interrupted"].includes(r.status)&&[r.startedAt,r.updatedAt,r.verified,r.budget].every(count)&&r.updatedAt>=r.startedAt&&r.budget>0&&r.verified<=r.budget?{status:r.status,startedAt:r.startedAt,updatedAt:r.updatedAt,verified:r.verified,budget:r.budget}:null;
 return {inventory,run};
}
function projectEnrichment(observation,action,now,id="enrich"){
 const {inventory:i,run:r}=parseEnrichmentStatus(observation);
 const active=r?.status==="running";
 const state=active?"Running":({paused:"Paused",review:"Review",deferred:"Deferred",failed:"Failed",interrupted:"Interrupted"}[r?.status]??(i?"Ready":"Unknown"));
 const tone=["Failed","Interrupted"].includes(state)?"critical":["Paused","Review","Deferred"].includes(state)||i?.partial?"warning":i?"normal":"unknown";
 const format=v=>v.toLocaleString("en-US");
 const value=i?format(i.remaining)+" / "+format(i.total)+" left":"— / — left";
 const progress=active?"Running · "+format(r.verified)+" / "+format(r.budget):state;
 const compactDetail=[active?format(r.verified)+" / "+format(r.budget)+" verified":null,i?.partial?"Partial source":null,!i?"Inventory unknown":null].filter(Boolean).join(" · ");
 const detail=[i?format(i.total-i.remaining)+" processed · latest observed corpus":"Inventory unavailable",progress,r?"Last observation "+dateClock(r.updatedAt):null,i?.partial?"Some sources incomplete":null].filter(Boolean).join(" · ");
 const runIdentity=r?JSON.stringify([r.startedAt,r.status]):null;
 const button=action?action(id,active?"Already running":null,runIdentity,"enrich"):null;
 return {label:"Enrichment",value,jobStatus:state,jobMetric:i?format(i.remaining)+" / "+format(i.total):"— / —",metricSuffix:"left",ratio:i?(i.total?(i.total-i.remaining)/i.total:1):null,tone,detail,compactDetail,runIdentity,...(button?{action:button}:{})};
}
function projectJobs(jobs,read,processes,fresh,now=Date.now(),action=null,copy=null,enrichment=null){
    if(jobs===null)return {headingStatus:"—",headingTone:"unknown",rows:[{label:"Schedule",value:"Job catalog unavailable",tone:"unknown"}]};
    const order={import:0,snapshot:1,enrich:2};
    const rows=[...jobs].sort((a,b)=>order[a.command]-order[b.command]).map(job=>{
        const {id,command,label,manualStart}=job;
        if(command==="enrich"){
          const row={...projectEnrichment(enrichment,manualStart?action:null,now,id),jobId:id,label};
          if(job.cadence!=="twice_daily"||!fresh||!processes.some(p=>p.name==="ferma-"+id&&p.status==="online"))return row;
          let schedule=null;
          try{schedule=parseStatus(read(id),{...job,manual:false});}catch(_){}
          if(!schedule||schedule.intervalMinutes!==720||schedule.nextAt<=now||!Number.isFinite(new Date(schedule.nextAt).getTime()))return row;
          return {...row,detail:row.detail+" · Next slot "+dateClock(schedule.nextAt),
            compactDetail:[row.compactDetail,"Next "+clock(schedule.nextAt)].filter(Boolean).join(" · ")};
        }
        const button=reason=>{
         const run=manualStart&&action?action(id,reason,runIdentity,command):null;
         return {jobId:id,groupTitle:labels[command],compactPeriod:job.period,
          ...(run?{action:run}:{}),...(copy?{copyAction:copy(id)}:{})};
        };
        const process=processes.find(p=>p.name==="ferma-"+id);
        let s=null;try{s=parseStatus(read(id),job);}catch(_){}
        const runIdentity=s?JSON.stringify([s.startedAt,s.finishedAt,s.status]):null;
        if(!fresh)return {...button("PM2 status unavailable"),label,value:"PM2 unknown",jobStatus:"Unknown",compactDetail:"",tone:"unknown",detail:s?"Last recorded: "+statusNames[s.status]:"No verified supervisor observation"};
        if(!process||process.status!=="online")return {...button("Scheduler offline"),label,value:process?"Offline":"Not installed",jobStatus:process?"Offline":"Not installed",compactDetail:"",tone:process?"warning":"unknown",detail:s?"Last recorded: "+statusNames[s.status]:"No active scheduler"};
        if(!s)return {...button("Scheduler receipt unavailable"),label,value:"Status unavailable",jobStatus:"Unknown",compactDetail:"",tone:"unknown",detail:"Supervisor online · no valid receipt"};
        if(s.nextAt!==null&&now>s.nextAt+90000)return {...button("Scheduler receipt stale"),label,value:"Status stale",jobStatus:"Stale",compactDetail:"",tone:"warning",detail:"Supervisor online · last recorded "+statusNames[s.status]};
        const c=s.counts;
        const tone=s.hold||["failed","interrupted"].includes(s.status)?"critical":["paused","deferred","review"].includes(s.status)||c.failed>0?"warning":"normal";
        let value=s.hold?"On hold":s.nextAt===null&&s.status==="waiting"?"Manual idle":s.status==="paused"&&s.cooldownUntil>now?"Cooldown":statusNames[s.status],ratio=null;
        const jobStatus=value;
        let jobMetric=null;
        const parts=[];
        if(command==="import"){
            if(c.expected!==null&&c.completed!==null&&c.expected>0&&c.completed<=c.expected){jobMetric=f(c.completed)+" / "+f(c.expected);value=f(c.completed)+"/"+f(c.expected)+" · "+value;ratio=c.completed/c.expected;}
            if(c.commits!==null)parts.push(f(c.commits)+" commits");
            if(c.failed!==null&&c.failed>0)parts.push(f(c.failed)+" errors");
        }
        if(s.status==="running"&&s.phase)parts.push(human(s.phase));
        else if(s.reason)parts.push(human(s.reason));
        if(s.finishedAt!==null)parts.push("Last "+dateClock(s.finishedAt));
        if(s.hold)parts.push("Reconcile before resume");
        else if(s.cooldownUntil!==null&&s.cooldownUntil>now)parts.push("Cooldown until "+clock(s.cooldownUntil));
        else parts.push(s.nextAt===null?"Manual only":"Next slot "+dateClock(s.nextAt));
        const short=[];
        if(command==="import"&&c.commits!==null)short.push(c.commits.toLocaleString("en-US")+" commits");
        if(command==="import"&&c.failed>0)short.push(f(c.failed)+" errors");
        if(s.status==="running"&&s.phase)short.push(human(s.phase));
        else if(s.reason&&["critical","warning"].includes(tone))short.push(human(s.reason));
        if(s.hold)short.push("Reconcile");
        else if(s.cooldownUntil!==null&&s.cooldownUntil>now)short.push("Until "+clock(s.cooldownUntil));
        else {
            if(s.finishedAt!==null&&s.status!=="running"){
                if(command==="import")short.push("Last "+clock(s.finishedAt));
                else if(s.status!=="complete")short.push((s.status==="idle"?"Checked ":"Last attempt ")+clock(s.finishedAt));
            }
            if(s.nextAt!==null)short.push("Next "+clock(s.nextAt));
        }
        return {...button(!s.manualReady?"Update scheduler":s.status==="running"?"Already running":s.hold?"Reconcile before resume":s.cooldownUntil>now?"Quota cooldown":null),label,value,jobStatus,...(jobMetric?{jobMetric,metricSuffix:"repos"}:command==="snapshot"&&s.status==="complete"&&s.finishedAt!==null?{jobMetric:clock(s.finishedAt),metricSuffix:"published"}:{}),tone,ratio,runIdentity,detail:parts.join(" · "),compactDetail:short.join(" · ")};
    });
    return {title:"Ferma pipelines",rows};
}
function createFermaJobSection(fs,action=null,clipboard=null){
    const copy=clipboard?id=>createLogCopy(fs,clipboard,id):null;
    return {
     readJobs(){try{return parseJobCatalog(boundedRead(fs,catalogPath,8192));}catch(_){return null;}},
     project:(jobs,processes,fresh,enrichment)=>projectJobs(jobs,id=>boundedRead(fs,statusPath+id+".json",16384),
      processes,fresh,Date.now(),action,copy,enrichment)
    };
}
const MAX_LOG=4*1024*1024;
function createLogCopy(fs,clipboard,id){
 const base={kind:"copy",label:"Copy latest "+id+" log"};
 if(!safeId(id)||typeof fs?.read!=="function"||typeof clipboard?.writeString!=="function")return {...base,reason:"Log copy unavailable"};
 return {...base,run(){
  try{
   const raw=boundedRead(fs,statusPath+id+".last.jsonl",MAX_LOG);
   if(typeof raw!=="string"||!raw.length)return "No captured job log yet";
   if(raw.length>MAX_LOG||!raw.endsWith("\n"))return "Log incomplete · try again";
   const rows=raw.trimEnd().split("\n").map(JSON.parse);
   if(!rows.length||rows[0].event!=="job_started"||rows.some(e=>e.version!==1||e.job!==id||!Number.isSafeInteger(e.at)||typeof e.event!=="string"))return "Invalid job log";
   return clipboard.writeString(raw)===true?"Copied "+rows.length+" JSON events"+(rows.at(-1).truncated?" · truncated":""):"Clipboard write failed";
  }catch(_){return "Job log unavailable";}
 }};
}
module.exports={parseJobCatalog,fermaGroup,parseStatus,parseEnrichmentStatus,projectEnrichment,projectJobs,createFermaJobSection,createLogCopy};
