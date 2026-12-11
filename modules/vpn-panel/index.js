// Native lifecycle and transport only. No credentials or raw controller responses here.
const {panelFrame}=require("../menu-ui.js");
const {createSettingsHandler}=require("./settings.js");
function start(hs) {
  const dir=hs.fs.homeDirectory()+"/.config/Hammerspoon2/vpn-panel";
  const exists=p=>typeof hs.fs.exists==="function"?hs.fs.exists(p):!!hs.fs.attributes(p);
  function generation(){
    if(typeof hs.fs.read!=="function"||!exists(dir+"/current"))return null;
    const value=hs.fs.read(dir+"/current");
    if(typeof value!=="string"||!/^gen-[A-Za-z0-9]+$/.test(value.trim()))return null;
    const base=dir+"/"+value.trim();
    const html=base+"/panel.html",helper=base+"/vpn-helper.mjs";
    return exists(html)&&exists(helper)?{html,helper}:null;
  }
  const settings=createSettingsHandler(hs,exists);
  if(!generation())return false;
  if(typeof hs.ui?.webview!=="function"||typeof hs.ui?.window!=="function")return false;
  const item=hs.menubar.create(false);
  item.title="VPN";
  item.setTooltip("Управление Mihomo");
  let session=null,inflight=null;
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
    if(!Number.isSafeInteger(id)||id<1||!command||!["read","select","selectAi","power","aiPower","probe"].includes(command.op))return "unavailable";
    const uncertain=()=>({ok:false,code:["read","probe"].includes(command.op)?"unavailable":"unconfirmed"});
    let task,timer,output="",overflow=false,finished=false,reported=false;
    const report=result=>{if(!reported){reported=true;deliver(current,id,result);}};
    const finish=code=>{
      if(finished)return;
      finished=true;try{timer?.stop();}catch{}inflight=null;
      let result=uncertain();
      if(code===0&&!overflow)try{const parsed=JSON.parse(output);if(typeof parsed.ok==="boolean")result=parsed;}catch{}
      report(result);
    };
    try{
      inflight={};
      const script='export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; exec node "$1" "$2"';
      task=hs.task.create("/bin/sh",["-c",script,"vpn-panel",current.helper,JSON.stringify(command)],finish,null,(stream,data)=>{
        if(stream!=="stdout"||finished||overflow)return;
        if(output.length+data.length>1200000){overflow=true;output="";}else output+=data;
      });
      inflight.task=task;
      timer=hs.timer.doAfter(35,()=>{report(uncertain());try{task.kill9();}catch{}});
      if(task.start()===false){finish(1);return "accepted";}try{task.closeInput();}catch{}
      return "accepted";
    }catch{try{task?.kill9();}catch{}finish(1);return "accepted";}
  }
  item.setClickCallback(()=>{
    if(session){close();return;}
    let win,wv,attached=false;
    try{
      const frame=panelFrame(hs.mouse.getCurrentScreen()?.frame,hs.mouse.absolutePosition(),560);
      if(!frame)throw Error("panel frame unavailable");
      const assets=generation();
      if(!assets)throw Error("panel assets unavailable");
      const html=hs.fs.read(assets.html);
      if(typeof html!=="string"||!html)throw Error("panel assets unavailable");
      wv=hs.ui.webview();
      if(typeof wv.onMessage!=="function"||typeof wv.evalJSResult!=="function")throw Error("bridge unavailable");
      win=hs.ui.window(frame).titled(true).windowTitle("VPN").closable(true).miniaturizable(false).allowResize(true).level("floating");
      win.webview(wv);attached=true;
      const current={window:win,wv,helper:assets.helper};session=current;
      wv.onMessage("vpnRequest",raw=>request(current,raw));
      wv.onMessage("vpnSettings",raw=>session===current?settings(raw):"unavailable");
      wv.loadHTML(html);
      win.onHide(()=>{if(session===current)close();}).show();
    }catch{
      if(session?.window===win)close();
      else if(win)try{win.destroy();}catch{}
      if(wv&&!attached)try{wv.destroy();}catch{}
      console.error("[VPN] Panel unavailable");
    }
  });
  return {close};
}
module.exports={start};
