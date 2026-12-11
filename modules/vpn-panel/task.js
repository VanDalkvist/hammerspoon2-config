// Fixed bundled helper, bounded output and timeout. A timed-out process owns its lane until actual exit.
function runHelper(hs,helper,command,{onResult,onExit},seconds=35){
  const uncertain=()=>({ok:false,code:["read","probe","health"].includes(command.op)?"unavailable":"unconfirmed"});
  let task,timer,output="",overflow=false,finished=false,reported=false;
  const report=result=>{if(!reported){reported=true;onResult(result);}};
  const finish=code=>{
    if(finished)return;
    finished=true;try{timer?.stop();}catch{}
    let result=uncertain();
    if(code===0&&!overflow)try{const parsed=JSON.parse(output);if(typeof parsed.ok==="boolean")result=parsed;}catch{}
    try{report(result);}finally{onExit();}
  };
  try{
    const script='export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; exec node "$1" "$2"';
    task=hs.task.create("/bin/sh",["-c",script,"vpn-panel",helper,JSON.stringify(command)],finish,null,(stream,data)=>{
      if(stream!=="stdout"||finished||overflow)return;
      if(output.length+data.length>1200000){overflow=true;output="";}else output+=data;
    });
    timer=hs.timer.doAfter(seconds,()=>{try{report(uncertain());}finally{try{task.kill9();}catch{}}});
    if(task.start()===false){finish(1);return;}try{task.closeInput();}catch{}
  }catch{try{task?.kill9();}catch{}finish(1);}
}
module.exports={runHelper};
