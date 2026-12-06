// Native task adapter; Enrich publishes a VarcSeed through vArc. Other jobs retain scheduler admission.
const names=new Set(["import","enrich","publish","backup"]);
const labels={accepted:"Run accepted",busy:"Already running",hold:"Reconcile before resume",cooldown:"Quota cooldown",stopping:"Scheduler stopping",failed:"Launch failed",unavailable:"Run unconfirmed · inspect status before retry"};
const reasons={scheduler_update_required:"Update scheduler before launch",receipt_missing:"Scheduler receipt missing",invalid_receipt:"Invalid scheduler receipt",unsafe_receipt:"Unsafe scheduler receipt",socket_or_ack_unavailable:"Scheduler socket or acknowledgement unavailable · inspect status",preflight_failed:"Launch preflight failed"};
function createJobActions(hs,onChange=()=>{}){
 const pending=new Map(),feedback=new Map();
 function action(id,reason){
  const base={kind:"run",label:"Run "+id};
  if(!names.has(id))return {...base,reason:"Unknown operation"};
  if(pending.has(id))return {...base,reason:"Requesting launch"};
  if(reason)return {...base,reason};
  return {...base,run:()=>launch(id)};
 }
 function launch(id){
  if(!names.has(id)||pending.has(id))return "Action unavailable";
  let output="",task,timer,settled=false;
  const finish=code=>{
   if(settled)return;settled=true;if(timer)timer.stop();pending.delete(id);
   let status="unavailable",reason=null;
   try{if(code===0&&output.length<=512){const r=JSON.parse(output);if(Object.hasOwn(labels,r.status))status=r.status;if(Object.hasOwn(reasons,r.reason))reason=reasons[r.reason];}}catch(_){}
   feedback.set(id,id==='enrich'&&status==='accepted'?'Event published · execution unconfirmed':reason||labels[status]);onChange();
  };
  try{
   const command=id==="enrich"
    ? ["-c",'export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; id=$(/usr/bin/uuidgen | /usr/bin/tr A-F a-f) || exit 1; seed=$(printf \'{"specversion":"1.0","id":"%s","source":"urn:hammerspoon","type":"ferma.enrich.requested","data":{"workers":1,"batch":500,"batches":1}}\' "$id"); exec "$HOME/Projects/varc-zero/bin/varc" runtime publish --input "$seed"',"varc-publish"]
    : ["-c",'export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; exec node "$HOME/Projects/harness-settings/scripts/run-job.cjs" "$1"',"run-job",id];
   task=hs.task.create("/bin/sh",command,finish,null,(stream,data)=>{
    if(stream==="stdout"&&!settled){if(output.length+data.length>512)output="!".repeat(513);else output+=data;}
   });
   pending.set(id,task);feedback.delete(id);
   timer=hs.timer.doAfter(id==='enrich'?15:6,()=>{finish(1);try{task.kill9();}catch(_){}});
   task.start();task.closeInput();onChange();return "Requesting launch";
  }catch(_){finish(1);return "Action unavailable";}
 }
 function decorate(section,ids){
  return {...section,rows:section.rows.map((row,i)=>{
   const id=ids[i],message=feedback.get(id);
   return message?{...row,detail:[row.detail,message].filter(Boolean).join(" · ")}:row;
  })};
 }
 return {action,decorate};
}
module.exports={createJobActions};
