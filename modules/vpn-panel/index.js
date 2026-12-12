// Native lifecycle and transport only. No credentials or raw controller responses here.
const {panelFrame}=require("../menu-ui.js");
const {createSettingsHandler}=require("./settings.js");
const {createFavoritesHandler,createProviderChoiceHandler}=require("./favorites.js");
const {createMonitor}=require("./monitor.js");
const {runHelper}=require("./task.js");
const protocol=require("./protocol.js");
function resolveAssets(hs) {
  const dir=hs.fs.homeDirectory()+"/.config/Hammerspoon2/vpn-panel";
  const exists=p=>typeof hs.fs.exists==="function"?hs.fs.exists(p):!!hs.fs.attributes(p);
  function generation(){
    if(typeof hs.fs.read!=="function"||!exists(dir+"/current"))return null;
    const value=hs.fs.read(dir+"/current");
    if(typeof value!=="string"||!/^gen-[A-Za-z0-9]+$/.test(value.trim()))return null;
    const base=dir+"/"+value.trim();
    const html=base+"/panel.html",helper=base+"/vpn-helper.mjs";
    const icons=Object.fromEntries(["ok","failed","unknown"].map(status=>[status,base+"/internet-"+status+".png"]));
    return exists(html)&&exists(helper)?{html,helper,icons,compatible:exists(base+"/protocol")&&String(hs.fs.read(base+"/protocol")).trim()===protocol&&Object.values(icons).every(exists)}:null;
  }
  if(typeof hs.ui?.webview!=="function"||typeof hs.ui?.window!=="function")return null;
  return generation();
}
function start(hs,{item:allocated,assets=resolveAssets(hs),loadIcon=path=>HSImage.fromPath(path)}={}) {
  if(!assets)return false;
  const exists=p=>typeof hs.fs.exists==="function"?hs.fs.exists(p):!!hs.fs.attributes(p);
  const settings=createSettingsHandler(hs,exists);
  const favorites=createFavoritesHandler(hs.userdefaults);
  const providerChoice=createProviderChoiceHandler(hs.userdefaults);
  const item=allocated||hs.menubar.create(false);
  if(!assets.compatible){
    item.title="↻";item.setTooltip("VPN: требуется update:vpn и Reload Config");
    return {close(){},stop(){}};
  }
  let icons=null;
  try{
    const loaded=Object.fromEntries(Object.entries(assets.icons).map(([status,path])=>{
      const image=loadIcon(path);
      if(!image)throw Error("image unavailable");
      image.template=false;
      return [status,image];
    }));
    icons=loaded;
  }catch{console.error("[VPN] Internet icon unavailable");}
  let session=null,inflight=false;
  const monitor=createMonitor({hs,item,icons,generation:()=>assets,busy:()=>inflight,publish:receipt=>{
    const current=session;if(!current)return;
    try{current.wv.evalJSResult("window.__vpnHealth?.("+JSON.stringify(receipt)+");",()=>{});}catch{}
  }});
  function close(){
    const prior=session;session=null;
    if(prior)try{prior.window.destroy();}catch{}
  }
  function deliver(current,id,result){
    if(session!==current)return;
    try{current.wv.evalJSResult("window.__vpnDeliver("+id+","+JSON.stringify(result)+");",()=>{});}catch{}
  }
  function request(current,raw){
    if(session!==current||typeof raw!=="string"||raw.length>32768)return "unavailable";
    if(inflight)return "busy";
    let envelope;
    try{envelope=JSON.parse(raw);}catch{return "unavailable";}
    const {id,command}=envelope||{};
    if(!Number.isSafeInteger(id)||id<1||!command||!["read","select","probe","refreshSubscriptions"].includes(command.op))return "unavailable";
    const mutation=!["read","probe"].includes(command.op);
    inflight=true;
    if(mutation)monitor.invalidate();else monitor.beginRead();
    runHelper(hs,current.helper,command,{
      onResult(result){if(!mutation)monitor.reconcile(result);deliver(current,id,result);},
      onExit(){inflight=false;monitor.refresh();}
    });
    return "accepted";
  }

  item.setClickCallback(()=>{
    if(session){close();return;}
    let win,wv,attached=false;
    try{
      const frame=panelFrame(hs.mouse.getCurrentScreen()?.frame,hs.mouse.absolutePosition(),560);
      if(!frame)throw Error("panel frame unavailable");
      const html=hs.fs.read(assets.html);
      if(typeof html!=="string"||!html)throw Error("panel assets unavailable");
      wv=hs.ui.webview();
      if(typeof wv.onMessage!=="function"||typeof wv.evalJSResult!=="function")throw Error("bridge unavailable");
      win=hs.ui.window(frame).titled(true).windowTitle("Серверы").closable(true).miniaturizable(false).allowResize(true).level("floating");
      win.webview(wv);attached=true;
      const current={window:win,wv,helper:assets.helper};session=current;
      wv.onMessage("vpnRequest",raw=>request(current,raw));
      wv.onMessage("vpnSettings",raw=>session===current?settings(raw):"unavailable");
      wv.onMessage("vpnFavorites",raw=>session===current?favorites(raw):JSON.stringify({ok:false}));
      wv.onMessage("vpnProviderChoice",raw=>session===current?providerChoice(raw):JSON.stringify({ok:false}));
      wv.onMessage("vpnHealth",raw=>session===current?monitor.handle(raw):JSON.stringify(null));
      wv.loadHTML(html);
      win.onHide(()=>{if(session===current)close();}).show();
    }catch{
      if(session?.window===win)close();
      else if(win)try{win.destroy();}catch{}
      if(wv&&!attached)try{wv.destroy();}catch{}
      console.error("[VPN] Panel unavailable");
    }
  });
  return {close,stop(){monitor.stop();close();}};
}
module.exports={start,resolveAssets};
