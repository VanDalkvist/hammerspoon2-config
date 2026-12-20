// Native task adapter; Enrich publishes a VarcSeed through vArc. Other jobs retain scheduler admission.
const allowedCommands=new Set(["import","snapshot","enrich"]);
const labels={accepted:"Run accepted",busy:"Already running",hold:"Reconcile before resume",cooldown:"Quota cooldown",stopping:"Scheduler stopping",failed:"Launch failed",unavailable:"Run unconfirmed · inspect status before retry"};
const reasons={scheduler_update_required:"Update scheduler before launch",receipt_missing:"Scheduler receipt missing",invalid_receipt:"Invalid scheduler receipt",unsafe_receipt:"Unsafe scheduler receipt",socket_or_ack_unavailable:"Scheduler socket or acknowledgement unavailable · inspect status",preflight_failed:"Launch preflight failed"};
function createJobActions(hs,onChange=()=>{},{publisher,createVarcSeed,resolveFermaJob=()=>null}={}){
 const pending=new Map(),feedback=new Map();
 function resolveCommand(id,expected){
  if(id==="backup")return expected===undefined||expected==="backup"?"backup":null;
  const job=resolveFermaJob(id);
  if(job?.id!==id||job.manualStart!==true||!allowedCommands.has(job.command)||expected!==undefined&&job.command!==expected)return null;
  return job.command;
 }
 function action(id,reason,runIdentity,expected){
  const command=resolveCommand(id,expected);
  if(!command)return null;
  const base={kind:"run",label:command==="enrich"?"Start Enrich":"Run "+id};
  if(pending.has(id))return {...base,reason:"Requesting launch"};
  if(reason)return {...base,reason,...(!["Already running","Quota cooldown"].includes(reason)?{attention:true}:{})};
  if(command==='enrich'&&(!publisher||typeof createVarcSeed!=='function'))return {...base,reason:'vArc Publisher unavailable',attention:true};
  return {...base,run:()=>launch(id,runIdentity,command)};
 }
 async function publishEnrich(id,runIdentity){
  try{
   const seed=createVarcSeed({id:await publisher.newId(),source:'urn:hammerspoon',type:'ferma.enrich.requested',data:{workers:1,batch:500,batches:1}});
   await publisher.publish(seed);feedback.set(id,{message:'Launch requested',runIdentity});
  }catch(_){feedback.set(id,{message:labels.unavailable,runIdentity,attention:true});}
  finally{pending.delete(id);onChange();}
 }
 function launch(id,runIdentity,command){
  if(resolveCommand(id,command)!==command||pending.has(id))return "Action unavailable";
  if(command==='enrich'){
   if(!publisher||typeof createVarcSeed!=='function')return 'Action unavailable';
   pending.set(id,true);feedback.delete(id);void publishEnrich(id,runIdentity);onChange();return 'Requesting launch';
  }
  let output="",task,timer,settled=false;
  const finish=code=>{
   if(settled)return;settled=true;if(timer)timer.stop();pending.delete(id);
   let status="unavailable",reason=null;
   try{if(code===0&&output.length<=512){const r=JSON.parse(output);if(Object.hasOwn(labels,r.status))status=r.status;if(Object.hasOwn(reasons,r.reason))reason=reasons[r.reason];}}catch(_){}
   feedback.set(id,{message:reason||labels[status],runIdentity,attention:!["accepted","busy","cooldown"].includes(status)});onChange();
  };
  try{
   const command=["-c",'export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; exec node "$HOME/Projects/harness-settings/scripts/run-job.cjs" "$1"',"run-job",id];
   task=hs.task.create("/bin/sh",command,finish,null,(stream,data)=>{
    if(stream==="stdout"&&!settled){if(output.length+data.length>512)output="!".repeat(513);else output+=data;}
   });
   pending.set(id,task);feedback.delete(id);
   timer=hs.timer.doAfter(6,()=>{finish(1);try{task.kill9();}catch(_){}});
   task.start();task.closeInput();onChange();return "Requesting launch";
  }catch(_){finish(1);return "Action unavailable";}
 }
 function decorate(section){
  return {...section,rows:section.rows.map(row=>{
   if(row.tone==='normal'&&row.action?.attention===true)row={...row,tone:'warning'};
   const id=row.jobId,receipt=feedback.get(id);
   if(!receipt)return row;
   if(receipt.runIdentity!==row.runIdentity){feedback.delete(id);return row;}
   const message=receipt.message;
   return {...row,...(receipt.attention&&row.action?{action:{...row.action,attention:true},...(row.tone==='normal'?{tone:'warning'}:{})}:{}),detail:[row.detail,message].filter(Boolean).join(" · "),...(row.compactDetail!==undefined?{compactDetail:[row.compactDetail,message].filter(Boolean).join(" · ")}:{})};
  })};
 }
 return {action,decorate};
}
module.exports={createJobActions};
