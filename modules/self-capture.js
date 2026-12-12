const {browserScript,validURL,shouldSkip}=require("./desktop-logic.js");
function composeText(note,selection="",url=""){
 return [note.trim(),selection.trim(),url].filter(Boolean).join("\n\n");
}
const CAPTURE_MARKER="<!doctype html><!-- tools-manager:1 --><!-- self-capture:1 -->";
function createCaptureSession({selection,url,warning,send,onResult,close}){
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
   if(q.op==="read"&&only("op"))return response({ok:true,...context,phase});
   if(q.op==="status"&&only("op"))return response({ok:true,phase});
   if(q.op==="close"&&only("op")){close();return response({ok:true,phase});}
   if(q.op!=="submit"||!only("op","note")||typeof q.note!=="string")return response({ok:false,code:"invalid_input"});
   if(phase!=="ready")return response({ok:false,code:"already_dispatched"});
   if(q.note.length>4096)return response({ok:false,code:"too_long"});
   const text=composeText(q.note,selection,url);
   if(!text.trim())return response({ok:false,code:"empty"});
   if(text.length>4096)return response({ok:false,code:"too_long"});
   if(shouldSkip([],null,false,text))return response({ok:false,code:"secret"});
   phase="pending";
   const finish=outcome=>{
    if(phase!=="pending")return;
    phase=outcome==="sent"||outcome==="submitted"?outcome:"unconfirmed";
    onResult(phase);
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
 function send(text,done){
  let task,timer,output="",finished=false,overflow=false,timedOut=false;
  const finish=code=>{
   if(finished)return;finished=true;timer?.stop();
   if(code===0&&!overflow&&!timedOut)try{
    const r=JSON.parse(output);
    if(r.status==="sent"||r.status==="submitted"){done(r.status);return;}
   }catch{}
   done("unconfirmed");
  };
  try{
   task=hs.task.create("/usr/bin/env",["node",script,"--config",config],finish,env,(stream,chunk)=>{
    if(stream!=="stdout"||finished||overflow)return;
    if(output.length+chunk.length>4096){overflow=true;output="";}else output+=chunk;
   });
   timer=hs.timer.doAfter(35,()=>{timedOut=true;try{task.kill9();}catch{}});
   task.start();task.sendInput(text);task.closeInput();
  }catch{try{task?.kill9();}catch{}finish(1);}
 }
 function prompt(selection="",url="",warning=""){
  const html=hs.fs.read(home+"/.config/Hammerspoon2/tools-manager/panel.html");
  if(typeof html!=="string"||!html.startsWith(CAPTURE_MARKER)){clear("Обнови панель: npm run update:tools");return;}
  const screen=hs.mouse.getCurrentScreen()?.frame;
  if(!screen||![screen.x,screen.y,screen.w,screen.h].every(Number.isFinite)||screen.w<300||screen.h<250){clear("Окно недоступно");return;}
  const w=Math.min(480,screen.w-32),h=Math.min(selection||url?380:270,screen.h-64);
  const frame={x:Math.round(screen.x+(screen.w-w)/2),y:Math.round(screen.y+(screen.h-h)/3),w,h};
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
   const controller=createCaptureSession({selection,url,warning,send,close,onResult(phase){
    if(phase==="sent"||phase==="submitted"){
     notify(phase==="sent"?"Отправлено":"Принято Telegram · доставка ожидается");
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
 function open(){if(busy)return;busy=true;try{prompt();}catch{clear("Не удалось открыть ввод");}}
 function capture(){
  if(busy)return;busy=true;
  const app=hs.application.frontmost(),pid=app?.pid,bundle=app?.bundleID;
  if(!pid||shouldSkip([],bundle,hs.eventtap.isSecureInputEnabled(),"")){clear("Захват недоступен");return;}
  const before=hs.pasteboard.changeCount;
  function collect(attempt){
   if(hs.application.frontmost()?.pid!==pid){clear("Активное приложение изменилось");return;}
   const changed=hs.pasteboard.changeCount!==before;
   if(!changed&&attempt<6){hs.timer.doAfter(0.08,()=>collect(attempt+1));return;}
   const selection=changed?hs.pasteboard.readString()||"":"";
   if(changed&&shouldSkip(hs.pasteboard.types(),bundle,hs.eventtap.isSecureInputEnabled(),selection)){clear("Выделение похоже на секрет");return;}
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
 const first=hs.hotkey.bind(["ctrl","alt"],1,()=>{},open,null);
 if(!first)throw Error("Self capture shortcut unavailable");
 const second=hs.hotkey.bind(["ctrl","alt","shift"],1,()=>{},capture,null);
 if(!second){first.destroy();throw Error("Self selection shortcut unavailable");}
}
module.exports={start,composeText,createCaptureSession};
