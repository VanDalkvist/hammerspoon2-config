const {browserScript,validURL,shouldSkip}=require("./desktop-logic.js");
function composeText(note,selection="",url=""){
 return [note.trim(),selection.trim(),url].filter(Boolean).join("\n\n");
}
const CAPTURE_MARKER="<!doctype html><!-- tools-manager:1 --><!-- self-capture:2 -->";
const childEvents=new Set(["script_start","stdin_read","config_read","config_valid","native_start","native_exit","native_exception","native_invalid_json","native_response","script_result","script_error"]);
const childStrings={
 method:["getChat","sendMessage"],systemCode:["ENOENT","EACCES","EPERM","ETIMEDOUT","ENOBUFS","EPIPE","EINVAL","OTHER"],
 nativeCategory:["chat_not_found","unauthorized","rate_limited","write_forbidden","other"],kind:["chat","message","error","other"],
 sendingState:["none","pending","failed","other"],status:["sent","submitted"],stage:["arguments","stdin","config_read","config_validate","send"],
 code:["SELF_CONFIG_REQUIRED","SELF_CONFIG_INVALID","SELF_TEXT_INVALID","SELF_CHAT_UNVERIFIED","SELF_NATIVE_UNAVAILABLE","SELF_NATIVE_METHOD_INVALID","SELF_SEND_UNCONFIRMED","SELF_SEND_FAILED","SELF_UNAVAILABLE"]
};
function projectChild(line){
 let value;try{value=JSON.parse(line);}catch{return null;}
 if(value?.component!=="self-send"||!childEvents.has(value.event)){
  if(value?.status==="error"&&childStrings.code.includes(value.code))return {event:"script_error_receipt",code:value.code};
  return null;
 }
 const safe={event:value.event};
 for(const k of ["ms","bytes","chars","stdoutChars","stderrChars","nativeCode","exitCode"])if(Number.isSafeInteger(value[k])||k==="exitCode"&&value[k]===null)safe[k]=value[k];
 for(const k of ["chatMatches","outgoing"])if(typeof value[k]==="boolean")safe[k]=value[k];
 for(const [k,allowed] of Object.entries(childStrings))if(allowed.includes(value[k]))safe[k]=value[k];
 return safe;
}
function createTrace({clipboard,log=()=>{},clock=Date.now}={}){
 const entries=[],start=clock();
 const record=(event,data={})=>{
  const entry={ms:clock()-start,event,...data};
  if(entries.length<150)entries.push(entry);
  try{log(entry);}catch{}
 };
 return {record,report(ui){
  const report=JSON.stringify({component:"self-capture",protocol:2,startedAt:new Date(start).toISOString(),ui,events:entries},null,2);
  let copied=false;try{copied=clipboard?.(report)===true;}catch{}
  return {ok:true,copied,report:copied?undefined:report};
 }};
}
const uiFailureCodes=["none","read_failed","submit_failed","status_failed","host_unconfirmed","validation_failed","close_failed"];
function createCaptureSession({selection,url,warning,send,onResult,close,trace=createTrace()}){
 let phase="ready",closed=false;
 const response=value=>JSON.stringify(value);
 const context={selection,url,warning};
 return {
  get pending(){return phase==="pending";},
  invalidate(){closed=true;},
  handle(raw){
   if(closed)return response({ok:false,code:"session_closed"});
   if(typeof raw!=="string"||raw.length>30000)return response({ok:false,code:"invalid_input"});
   let q;try{q=JSON.parse(raw);}catch{return response({ok:false,code:"invalid_input"});}
   if(!q||typeof q!=="object"||Array.isArray(q))return response({ok:false,code:"invalid_input"});
   const only=(...keys)=>Object.keys(q).length===keys.length&&keys.every(k=>Object.hasOwn(q,k));
   if(q.op==="read"&&only("op")){trace.record("bridge_read",{phase});return response({ok:true,...context,phase});}
   if(q.op==="copyLogs"&&only("op","ui")&&uiFailureCodes.includes(q.ui))return response(trace.report(q.ui));
   if(q.op==="status"&&only("op"))return response({ok:true,phase});
   if(q.op==="close"&&only("op")){trace.record("window_close",{phase});close();return response({ok:true,phase});}
   if(q.op!=="submit"||!only("op","note")||typeof q.note!=="string")return response({ok:false,code:"invalid_input"});
   if(phase!=="ready")return response({ok:false,code:"already_dispatched"});
   if(q.note.length>4096)return response({ok:false,code:"too_long"});
   const text=composeText(q.note,selection,url);
   if(!text.trim())return response({ok:false,code:"empty"});
   if(text.length>4096)return response({ok:false,code:"too_long"});
   if(shouldSkip([],null,false,text))return response({ok:false,code:"secret"});
   trace.record("submit_accepted",{noteChars:q.note.length,selectionChars:selection.length,hasUrl:!!url,totalChars:text.length});
   phase="pending";
   const finish=outcome=>{
    if(phase!=="pending")return;
    phase=outcome==="sent"||outcome==="submitted"?outcome:"unconfirmed";
    trace.record("send_result",{phase});onResult(phase);
   };
   try{send(text,finish);}catch{finish("unconfirmed");}
   return response({ok:true,phase});
  }
 };
}
function start(hs){
 const home=hs.fs.homeDirectory(),script=home+"/Projects/telegram-experiments/scripts/self-send.mjs",config=home+"/Projects/data-pipes/config.json";
 const env={HOME:home,PATH:home+"/.local/bin:"+home+"/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"};
 let busy=false,session=null;
 const notify=text=>hs.notify.show("Self",text);
 const clear=text=>{busy=false;if(text)notify(text);};
 function send(text,done,trace){
  let task,timer,watchdog,output="",stderr="",finished=false,overflow=false,stderrOverflow=false,timedOut=false;
  trace.record("task_prepare",{inputChars:text.length});
  const diagnostics=()=>{
   let unknown=0;
   for(const line of stderr.split(/\r?\n/).filter(Boolean)){
    const row=projectChild(line);
    if(row){const {event,...data}=row;trace.record("cli_"+event,data);}
    else unknown++;
   }
   if(unknown||stderrOverflow)trace.record("stderr_redacted",{lines:unknown,truncated:stderrOverflow,
    nodeMissing:/env: node: (?:No such file|not found)/i.test(stderr),
    moduleMissing:/MODULE_NOT_FOUND|ERR_MODULE_NOT_FOUND/.test(stderr)});
   stderr="";
  };
  const finish=(code,reason)=>{
   if(finished)return;finished=true;timer?.stop();watchdog?.stop();
   diagnostics();
   trace.record("task_exit",{exitCode:Number.isSafeInteger(code)?code:null,reason:["exit","uncaughtSignal","start_failed","exception","timeout_no_callback"].includes(reason)?reason:"unknown",stdoutChars:output.length,stdoutTruncated:overflow,timedOut});
   if(code===0&&!overflow&&!timedOut)try{
    const r=JSON.parse(output);
    if(r.status==="sent"||r.status==="submitted"){trace.record("stdout_receipt",{status:r.status});done(r.status);return;}
    trace.record("stdout_invalid_receipt");
   }catch{trace.record("stdout_invalid_json");}
   done("unconfirmed");
  };
  try{
   task=hs.task.create("/usr/bin/env",["node",script,"--config",config],finish,env,(stream,chunk)=>{
    if(finished||typeof chunk!=="string")return;
    if(stream==="stderr"){
     if(stderr.length+chunk.length>16384){stderrOverflow=true;return;}stderr+=chunk;return;
    }
    if(stream!=="stdout"||overflow)return;
    if(output.length+chunk.length>4096){overflow=true;output="";}else output+=chunk;
   });
   timer=hs.timer.doAfter(35,()=>{
    timedOut=true;trace.record("task_timeout");diagnostics();
    try{task.kill9();}catch{trace.record("task_kill_failed");}
    if(!finished)watchdog=hs.timer.doAfter(2,()=>{if(!finished&&task.isRunning===false)finish(null,"timeout_no_callback");else if(!finished)trace.record("task_exit_pending");});
   });
   task.start();
   if(Number.isInteger(task.pid)&&task.pid<=0&&task.isRunning===false){finish(null,"start_failed");return;}
   trace.record("task_started");
   task.sendInput(text);task.closeInput();trace.record("stdin_closed");
  }catch{trace.record("task_exception");try{task?.kill9();}catch{}if(!task||task.isRunning!==true)finish(null,"exception");}

 }
 function prompt(selection="",url="",warning=""){
  const html=hs.fs.read(home+"/.config/Hammerspoon2/tools-manager/panel.html");
  if(typeof html!=="string"||!html.startsWith(CAPTURE_MARKER)){clear("Обнови панель: npm run update:tools");return;}
  const screen=hs.mouse.getCurrentScreen()?.frame;
  if(!screen||![screen.x,screen.y,screen.w,screen.h].every(Number.isFinite)||screen.w<300||screen.h<250){clear("Окно недоступно");return;}
  const w=Math.min(480,screen.w-32),h=Math.min(selection||url?380:270,screen.h-64);
  const frame={x:Math.round(screen.x+(screen.w-w)/2),y:Math.round(screen.y+(screen.h-h)/3),w,h};
  const trace=createTrace({clipboard:text=>hs.pasteboard.writeString(text),log:entry=>console.log("[Self] "+JSON.stringify(entry))});
  trace.record("capture_ready",{selectionChars:selection.length,hasUrl:!!url,urlUnavailable:!!warning});
  let win,wv,attached=false,current=null;
  function close(){
   if(!current||session!==current)return;
   session=null;current.controller.invalidate();
   try{win.destroy();}catch{}
   if(!current.controller.pending)clear();
  }
  try{
   wv=hs.ui.webview();
   if(typeof wv.onMessage!=="function")throw Error("bridge");
   win=hs.ui.window(frame).titled(true).windowTitle("Self").closable(true).miniaturizable(false).allowResize(true).level("floating");
   win.webview(wv);attached=true;
   const controller=createCaptureSession({selection,url,warning,send:(text,done)=>send(text,done,trace),close,trace,onResult(phase){
    if(phase==="sent"||phase==="submitted"){
     try{
      hs.ui.alert(phase==="sent"?"✓ Отправлено в Self":"✓ Принято Telegram · доставка ожидается").duration(1.8).padding(12).show();
      trace.record("success_feedback",{phase});
     }catch{trace.record("success_feedback_failed",{phase});}
    }
    if(session!==current){clear(phase==="unconfirmed"?"Отправка не подтверждена. Проверь Self перед повтором.":undefined);}
   }});
   current={controller};session=current;
   wv.onMessage("selfCapture",raw=>session===current?controller.handle(raw):JSON.stringify({ok:false,code:"session_closed"}));
   wv.loadHTML(html);
   win.onHide(close).show();
  }catch{
   if(current&&session===current)close();
   else if(win)try{win.destroy();}catch{}
   if(wv&&!attached)try{wv.destroy();}catch{}
   clear("Не удалось открыть окно Self");
  }
 }
 function blank(){try{prompt();}catch{clear("Не удалось открыть ввод");}}
 function capture(){
  if(busy)return;busy=true;
  const app=hs.application.frontmost(),pid=app?.pid,bundle=app?.bundleID;
  if(!pid||shouldSkip([],bundle,hs.eventtap.isSecureInputEnabled(),"")){blank();return;}
  const before=hs.pasteboard.changeCount;
  function collect(attempt){
   if(hs.application.frontmost()?.pid!==pid){clear("Активное приложение изменилось");return;}
   const changed=hs.pasteboard.changeCount!==before;
   if(!changed&&attempt<6){hs.timer.doAfter(0.08,()=>collect(attempt+1));return;}
   const selection=changed?hs.pasteboard.readString()||"":"";
   if(changed&&shouldSkip(hs.pasteboard.types(),bundle,hs.eventtap.isSecureInputEnabled(),selection)){blank();return;}
   if(!selection.trim()){blank();return;}
   const code=browserScript(bundle);
   const show=(url,warning)=>{if(hs.application.frontmost()?.pid!==pid){clear("Активное приложение изменилось");return;}try{prompt(selection,url,warning);}catch{clear("Не удалось открыть ввод");}};
   if(!code){show("","");return;}
   try{hs.osascript.applescript(code).then(result=>{
    const url=result.success&&validURL(result.result)?result.result:"";
    show(url,url?"":"URL недоступен");
   }).catch(()=>show("","URL недоступен"));}catch{show("","URL недоступен");}
  }
  try{hs.eventtap.keyStroke(["cmd"],8,app);hs.timer.doAfter(0.08,()=>collect(1));}catch{clear("Не удалось получить выделение");}
 }
 const key=hs.hotkey.bind(["alt","shift"],1,()=>{},capture,null);
 if(!key)throw Error("Self capture shortcut unavailable");
}
module.exports={start,composeText,createCaptureSession,createTrace,projectChild};
