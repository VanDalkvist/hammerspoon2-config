const {browserScript,validURL,shouldSkip}=require("./desktop-logic.js");
function composeText(note,selection="",url=""){
 return [note.trim(),selection.trim(),url].filter(Boolean).join("\n\n");
}
function start(hs){
 const home=hs.fs.homeDirectory(),script=home+"/Projects/telegram-experiments/scripts/self-send.mjs",config=home+"/Projects/data-pipes/config.json";
 const env={HOME:home,PATH:home+"/.local/bin:"+home+"/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"};
 let busy=false;
 const notify=text=>hs.notify.show("Self",text);
 const clear=text=>{busy=false;if(text)notify(text);};
 function send(text){
  if(!text.trim()){clear();return;}
  if(text.length>4096){clear("Текст слишком длинный (4096)");return;}
  if(shouldSkip([],null,false,text)){clear("Похож на секрет; отправка остановлена");return;}
  let task,timer,output="",finished=false,overflow=false,timedOut=false;
  const finish=code=>{
   if(finished)return;finished=true;timer?.stop();
   if(code===0&&!overflow&&!timedOut)try{
    const r=JSON.parse(output);
    if(r.status==="sent"||r.status==="submitted"){clear(r.status==="sent"?"Отправлено":"Принято Telegram · доставка ожидается");return;}
   }catch{}
   clear("Отправка не подтверждена. Проверь Self перед повтором.");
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
  const p=hs.ui.textPrompt("Self");
  const info=[selection?selection.slice(0,600)+(selection.length>600?"…":""):"",url,warning].filter(Boolean).join("\n\n");
  if(info)p.informativeText(info);
  p.defaultText("").buttons(["Отправить","Отмена"]).onButton((idx,note)=>{
    if(idx!==0){clear();return;}
    send(composeText(typeof note==="string"?note:"",selection,url));
  }).show();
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
module.exports={start,composeText};
