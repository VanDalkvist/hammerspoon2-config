const {panelFrame}=require("../menu-ui.js");
const {createManagerHandler}=require("./layout.js");
const MARKER="<!doctype html><!-- tools-manager:"+require("./protocol.js")+" -->";
function startManager(hs,{item,preferences,bootOrder,labels,report,Image=typeof HSImage!=="undefined"?HSImage:null}){
  let session=null,reloadTimer=null;
  if(!item)throw Error("Manager item unavailable");
  // Use the same native template SF Symbol path as PM2.
  let icon=null;
  try{
    icon=Image?.fromSymbol("gearshape")||null;
    if(icon){icon.template=true;item.setIcon(icon);}
  }catch{icon=null;}
  item.title=icon?"":"⚙";
  if(!icon)report("gear_symbol_unavailable");
  item.setTooltip("Управление инструментами Hammerspoon");
  function close(){
    const prior=session;session=null;
    if(prior)try{prior.window.destroy();}catch{report("window_close_failed");}
  }
  const handle=createManagerHandler({preferences,bootOrder,labels,scheduleReload(onFailure){
    reloadTimer=hs.timer.doAfter(0.2,()=>{
      reloadTimer=null;
      try{hs.reload();}catch{onFailure();report("reload_failed");close();}
    });
    if(!reloadTimer)throw Error("reload timer unavailable");
  }});
  function open(){
    if(session){close();return;}
    let win,wv,attached=false;
    try{
      const path=hs.fs.homeDirectory()+"/.config/Hammerspoon2/tools-manager/panel.html";
      const html=hs.fs.read(path);
      if(typeof html!=="string"||!html.startsWith(MARKER))throw Error("assets");
      const frame=panelFrame(hs.mouse.getCurrentScreen()?.frame,hs.mouse.absolutePosition(),340);
      if(!frame)throw Error("frame");
      wv=hs.ui.webview();
      if(typeof wv.onMessage!=="function")throw Error("bridge");
      win=hs.ui.window(frame).titled(true).windowTitle("Инструменты").closable(true).miniaturizable(false).allowResize(true).level("floating");
      win.webview(wv);attached=true;
      const current={window:win};session=current;
      wv.onMessage("toolsOrder",raw=>session===current?handle(raw):JSON.stringify({ok:false,code:"session_closed"}));
      wv.loadHTML(html);
      win.onHide(()=>{if(session===current)close();}).show();
    }catch{
      if(session?.window===win)close();
      else if(win)try{win.destroy();}catch{}
      if(wv&&!attached)try{wv.destroy();}catch{}
      report("panel_unavailable");
      item.popUpMenu([{title:"Tools Manager: запусти npm run update:tools",disabled:true}]);
    }
  }
  item.setClickCallback(open);
  return {close,stop(){if(reloadTimer)reloadTimer.stop();close();item.destroy();}};
}
module.exports={startManager};
