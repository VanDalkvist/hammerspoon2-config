// Read-only projection of scheduler status files. No Ferma execution or credentials.
const jobs=[["import","Import"],["enrich","Enrichment"],["publish","Publish"]];
const statusNames={waiting:"Scheduled",running:"Running",complete:"Complete",idle:"Unchanged",progress:"Batch complete",deferred:"Deferred",review:"Needs review",paused:"Paused",failed:"Failed",interrupted:"Interrupted"};
const counts=["expected","completed","remaining","commits","failed","verified","pending","ready","claimed","active","batches","modelCalls","batchNumber","batchSelected","batchDone","batchVerified","budget","selected","remainingBudget","runSelected","runVerified"];
const n=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const f=v=>v===null?"—":String(v);
const safe=v=>typeof v==="string"&&/^[a-z][a-z0-9_]{0,79}$/.test(v)?v:null;
const human=v=>v?v.replace(/_/g," "):"";
function parseStatus(raw,id){
    if(typeof raw!=="string"||raw.length>16384)return null;
    try{
        const s=JSON.parse(raw);
        if(s.version!==1||s.job!==id||!Object.hasOwn(statusNames,s.status)||n(s.updatedAt)===null||(id==="enrich"?(s.nextAt!==null||s.intervalMinutes!==null):(n(s.nextAt)===null||n(s.intervalMinutes)===null||s.intervalMinutes===0))||!s.counts||typeof s.counts!=="object")return null;
        return {status:s.status,phase:safe(s.phase),reason:safe(s.reason),intervalMinutes:s.intervalMinutes,
            manualReady:typeof s.manualToken==="string"&&/^[a-f0-9]{16}$/.test(s.manualToken),updatedAt:s.updatedAt,nextAt:s.nextAt,startedAt:n(s.startedAt),finishedAt:n(s.finishedAt),cooldownUntil:n(s.cooldownUntil),hold:s.hold===true,
            counts:Object.fromEntries(counts.map(k=>[k,n(s.counts[k])]))};
    }catch(_){return null;}
}
function clock(t){return new Date(t).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});}
function dateClock(t){return new Date(t).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});}
function projectJobs(read,processes,fresh,now=Date.now(),action=null,copy=null){
    const rows=jobs.map(([id,label])=>{
        const button=reason=>{const gate=id==="enrich"?(s?.hold?"Reconcile before resume":s?.cooldownUntil>now?"Quota cooldown":fresh&&process?.status==="online"&&s?.status==="running"&&(s.nextAt===null||now<=s.nextAt+90000)?"Already running":null):reason;return {...action?{action:action(id,gate,runIdentity)}:{},...copy?{copyAction:copy(id)}:{}};};
        const process=processes.find(p=>p.name==="ferma-"+id);
        let s=null;try{s=parseStatus(read(id),id);}catch(_){}
        const runIdentity=s?JSON.stringify([s.startedAt,s.finishedAt,s.status]):null;
        if(!fresh)return {...button("PM2 status unavailable"),label,value:"PM2 unknown",tone:"unknown",detail:s?"Last recorded: "+statusNames[s.status]:"No verified supervisor observation"};
        if(!process||process.status!=="online")return {...button("Scheduler offline"),label,value:process?"Offline":"Not installed",tone:process?"warning":"unknown",detail:s?"Last recorded: "+statusNames[s.status]:"No active scheduler"};
        if(!s)return {...button("Scheduler receipt unavailable"),label,value:"Status unavailable",tone:"unknown",detail:"Supervisor online · no valid receipt"};
        if(s.nextAt!==null&&now>s.nextAt+90000)return {...button("Scheduler receipt stale"),label,value:"Status stale",tone:"warning",detail:"Supervisor online · last recorded "+statusNames[s.status]};
        const c=s.counts;
        const tone=s.hold||["failed","interrupted"].includes(s.status)?"critical":["paused","deferred","review"].includes(s.status)||c.failed>0?"warning":"normal";
        let value=s.hold?"On hold":s.nextAt===null&&s.status==="waiting"?"Manual ready":s.status==="paused"&&s.cooldownUntil>now?"Cooldown":statusNames[s.status],ratio=null;
        const parts=[];
        let progress=null;
        if(id==="import"){
            if(c.expected!==null&&c.completed!==null&&c.expected>0&&c.completed<=c.expected){value=f(c.completed)+"/"+f(c.expected)+" · "+value;ratio=c.completed/c.expected;}
            if(c.commits!==null)parts.push(f(c.commits)+" commits");
            if(c.failed!==null&&c.failed>0)parts.push(f(c.failed)+" errors");
        }
        if(id==="enrich"){
            if(c.verified!==null)parts.push(f(c.verified)+" verified this run");
            if(c.pending!==null)parts.push(f(c.pending)+(s.status==="running"?" pending at start":" pending"));
            if(c.ready!==null)parts.push(f(c.ready)+(s.status==="running"?" ready at start":" ready"));
            if(c.modelCalls!==null)parts.push(f(c.modelCalls)+" Codex calls");
            const runVerified=c.runVerified??c.verified;
            const budget=s.status==="running"&&c.budget>0&&runVerified!==null&&runVerified<=c.budget;
            const batch=s.status==="running"&&c.batchNumber>0&&c.batchSelected>0&&c.batchDone!==null&&c.batchDone<=c.batchSelected;
            if(budget){progress="Run "+runVerified+"/"+c.budget;parts.push("Selected "+f(c.runSelected??c.selected)+"/"+c.budget);if(batch)parts.push("Repo batch "+c.batchNumber+" · "+c.batchDone+"/"+c.batchSelected);}
            else if(batch){progress="Batch "+c.batchNumber+" · "+c.batchDone+"/"+c.batchSelected;parts.push("Current batch · "+f(c.batchVerified)+" verified");}
            else if(s.status==="running"&&c.verified!==null)progress=c.verified+" verified this run";
            if(c.ready!==null&&c.pending!==null&&c.ready+c.pending>0){ratio=c.ready/(c.ready+c.pending);parts.push("Recorded ready / (ready + pending)");}
            if(progress)parts.push(progress);
        }
        if(s.status==="running"&&s.phase)parts.push(human(s.phase));
        else if(s.reason)parts.push(human(s.reason));
        if(s.finishedAt!==null)parts.push("Last "+clock(s.finishedAt));
        if(s.hold)parts.push("Reconcile before resume");
        else if(s.cooldownUntil!==null&&s.cooldownUntil>now)parts.push("Cooldown until "+clock(s.cooldownUntil));
        else parts.push(s.nextAt===null?"Manual only":"Next slot "+clock(s.nextAt));
        const short=[];
        if(id==="import"&&c.commits!==null)short.push(f(c.commits)+" commits");
        if(id==="import"&&c.failed>0)short.push(f(c.failed)+" errors");
        if(id==="enrich"){
            if(ratio!==null)short.push(Math.round(ratio*100)+"% recorded · "+f(c.ready)+"/"+(c.ready+c.pending));
            else short.push("Coverage unknown");
            if(s.startedAt!==null)short.push("Run started "+dateClock(s.startedAt));
            else if(s.finishedAt!==null)short.push("Run ended "+dateClock(s.finishedAt));
            else if(ratio!==null)short.push("Inventory time unknown");
            if(progress)short.push(progress);
        }
        if(s.status==="running"&&s.phase)short.push(human(s.phase));
        else if(s.reason&&(["critical","warning"].includes(tone)||id==="publish"))short.push(human(s.reason));
        if(s.hold)short.push("Reconcile before resume");
        else if(s.cooldownUntil!==null&&s.cooldownUntil>now)short.push("Cooldown until "+clock(s.cooldownUntil));
        else if(s.status!=="running"){
            if(s.finishedAt!==null&&id!=="enrich")short.push((id==="publish"&&s.status==="complete"?"Published ":"Last run ended ")+dateClock(s.finishedAt));
            if(s.nextAt!==null)short.push("Next "+clock(s.nextAt));
            else if(id!=="enrich")short.push("Manual");
        }
        return {...button(!s.manualReady?"Update scheduler":s.status==="running"?"Already running":s.hold?"Reconcile before resume":s.cooldownUntil>now?"Quota cooldown":null),label,value,tone,ratio,runIdentity,detail:parts.join(" · "),compactDetail:short.join(" · ")};
    });
    return {title:"Ferma pipelines",note:"Independent jobs · Enrich manual only",rows};
}
function createFermaJobSection(fs,action=null,clipboard=null){
    const copy=clipboard?id=>createLogCopy(fs,clipboard,id):null;
    return (processes,fresh)=>projectJobs(id=>{
        if(typeof fs?.read!=="function"||typeof fs?.homeDirectory!=="function")return null;
        return fs.read(fs.homeDirectory()+"/.local/state/harness-settings/ferma-jobs/"+id+".json",0,16385);
    },processes,fresh,Date.now(),action,copy);
}
const MAX_LOG=4*1024*1024;
function createLogCopy(fs,clipboard,id){
 const base={kind:"copy",label:"Copy latest "+id+" log"};
 if(!jobs.some(([key])=>key===id)||typeof fs?.read!=="function"||typeof clipboard?.writeString!=="function")return {...base,reason:"Log copy unavailable"};
 return {...base,run(){
  try{
   const raw=fs.read(fs.homeDirectory()+"/.local/state/harness-settings/ferma-jobs/"+id+".last.jsonl",0,MAX_LOG+1);
   if(typeof raw!=="string"||!raw.length)return "No captured job log yet";
   if(raw.length>MAX_LOG||!raw.endsWith("\n"))return "Log incomplete · try again";
   const rows=raw.trimEnd().split("\n").map(JSON.parse);
   if(!rows.length||rows[0].event!=="job_started"||rows.some(e=>e.version!==1||e.job!==id||!Number.isSafeInteger(e.at)||typeof e.event!=="string"))return "Invalid job log";
   return clipboard.writeString(raw)===true?"Copied "+rows.length+" JSON events"+(rows.at(-1).truncated?" · truncated":""):"Clipboard write failed";
  }catch(_){return "Job log unavailable";}
 }};
}
module.exports={parseStatus,projectJobs,createFermaJobSection,createLogCopy};
