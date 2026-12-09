// User-triggered report publication. Reuse the workstation reports command.
const LABEL="Publish backup diagnostics and copy prompt";
const idPattern=/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-[a-f0-9-]{36}$/;
function validLink(result){
 if(result?.status!=="published"||typeof result.id!=="string"||!idPattern.test(result.id)||typeof result.url!=="string")return false;
 const match=/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/blob\/main\/reports\/local-backup\/([^/]+)\/([^/]+)$/.exec(result.url);
 return !!match&&match[1]===result.id.slice(0,7)&&match[2].startsWith(result.id+"-")&&/^[a-f0-9]{16}\.json$/.test(match[2].slice(result.id.length+1));
}
const prompt=url=>"Разбери диагностику local-backup по Arch Loop, найди причину и исправь:\n"+url;
function createBackupReportAction(hs,onChange=()=>{}){
 let active=false,feedback="";
 function launch(snapshot){
  if(active)return "Report already publishing";
  if(typeof hs?.pasteboard?.writeString!=="function")return "Clipboard unavailable";
  let output="",overflow=false,task,timer,settled=false;
  const finish=exitCode=>{
   if(settled)return;settled=true;active=false;
   if(timer)timer.stop();
   let result;try{if(!overflow)result=JSON.parse(output);}catch(_){}
   if(exitCode===0&&validLink(result)){
    try{feedback=hs.pasteboard.writeString(prompt(result.url))===true?"Published · prompt copied":"Published · clipboard unavailable";}catch(_){feedback="Published · clipboard unavailable";}
   }else if(result?.status==="pending"&&typeof result.id==="string"&&idPattern.test(result.id))feedback="Saved locally · publication pending";
   else feedback="Report unavailable · inspect report status";
   onChange();
  };
  active=true;feedback="Publishing report…";
  try{
   const command='export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; exec node "$HOME/Projects/harness-settings/scripts/macos/reports.cjs" backup "$1"';
   task=hs.task.create("/bin/sh",["-c",command,"backup-report",JSON.stringify(snapshot)],finish,null,(stream,data)=>{
    if(settled||overflow||stream!=="stdout")return;
    if(output.length+data.length>4096){overflow=true;output="";}else output+=data;
   });
   timer=hs.timer.doAfter(100,()=>{finish(1);try{task.kill9();}catch(_){}});
   task.start();task.closeInput();onChange();return "Publishing diagnostic report…";
  }catch(_){finish(1);return feedback;}
 }
 function decorate(section,processes,fresh,sampledAt){
  const p=processes.find(x=>x.name==="local-backup");
  const snapshot={fresh:fresh===true,sampledAt:Number.isSafeInteger(sampledAt)?sampledAt:null,registered:fresh?!!p:null,process:p?{status:p.status,exitCode:p.exitCode,cronConfigured:p.cronConfigured===true,restarts:p.restarts,reportLogs:p.reportLogs}:null};
  const base={kind:"copy",label:LABEL};
  const action=active?{...base,reason:"Publishing report…"}:typeof hs?.task?.create!=="function"||typeof hs?.pasteboard?.writeString!=="function"?{...base,reason:"Report publication unavailable"}:{...base,run:()=>launch(snapshot)};
  return {...section,rows:section.rows.map(row=>({...row,copyAction:action,detail:[row.detail,feedback].filter(Boolean).join(" · ")}))};
 }
 return {decorate};
}
module.exports={createBackupReportAction,validLink,prompt};
