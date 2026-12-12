const {runHelper}=require("./task.js");
const INTERVAL=30, TTL=75000;
const reasons=["endpoint","auth","offline","api","invalid","ambiguous","unavailable","test","config","conflict"];
const describe=(status,reason)=>({ok:"доступен",failed:"сбой теста",unknown:"неизвестно"}[status])+(reasons.includes(reason)?" ("+reason+")":"");
const positive=value=>typeof value==="number"&&Number.isFinite(value)&&value>0;
const flag=name=>typeof name==="string"?name.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u)?.[0]||"":"";
function title(receipt){
  const {state,health}=receipt;
  if(!state||!health?.selected)return "—";
  const prefix=flag(health.selected)||"●";
  return prefix+" "+(state.mode==="rule"&&state.tunEnabled===true&&health.node==="ok"&&positive(health.delay)?Math.round(health.delay)+" ms":"—");
}
function createMonitor({hs,item,icons=null,generation,busy,publish,now=Date.now}){
  let seq=0,epoch=0,reading=false,wanted=false,stopped=false;
  let receipt={seq,at:0,health:null,state:null,error:null};
  function render(){
    item.title=title(receipt);
    if(icons)item.setIcon(icons[receipt.health?.direct]||icons.unknown);
    item.setTooltip(receipt.health?"Проверка выбранного узла и DIRECT · "+"узел: "+describe(receipt.health.node,receipt.health.nodeReason)+" · DIRECT: "+describe(receipt.health.direct,receipt.health.directReason):"Состояние соединения неизвестно");
  }
  function emit(value){
    receipt={seq:++seq,...value};
    render();
    publish(receipt);
  }
  const unknown=error=>({at:0,health:null,state:null,error:error||null});
  function expire(){if(receipt.at&&(now()<receipt.at||now()-receipt.at>TTL))emit(unknown());}
  function invalidate(){epoch++;wanted=true;emit(unknown());}
  function beginRead(){epoch++;wanted=true;}
  function reconcile(result){if((!result.ok&&!(result.scope==="probe"&&result.state))||receipt.health&&(result.state?.activeProxy!==receipt.health.selected||result.state?.mode!==receipt.state?.mode||result.state?.tunEnabled!==receipt.state?.tunEnabled))invalidate();}
  function refresh(){
    if(stopped)return;
    expire();
    if(busy()||reading){wanted=true;return;}
    const assets=generation();
    if(!assets){emit(unknown("unavailable"));return;}
    const mine=epoch;
    reading=true;wanted=false;
    runHelper(hs,assets.helper,{op:"health"},{
      onResult(result){
        if(stopped||mine!==epoch)return;
        if(!result.ok||!result.state||!result.health){emit(unknown(result.code||"unavailable"));return;}
        const h=result.health;
        const statuses=["ok","failed","unknown"];
        if(!statuses.includes(h.node)||!statuses.includes(h.direct)||h.selected!==null&&typeof h.selected!=="string"||
          h.selected!==null&&h.selected!==result.state.activeProxy||
          h.node==="ok"&&(!h.selected||!positive(h.delay))){emit(unknown("unavailable"));return;}
        emit({at:now(),health:{selected:h.selected,delay:h.node==="ok"?h.delay:null,node:h.node,direct:h.direct,...(reasons.includes(h.nodeReason)?{nodeReason:h.nodeReason}:{}),...(reasons.includes(h.directReason)?{directReason:h.directReason}:{})},state:result.state,error:null});
      },
      onExit(){reading=false;if(wanted&&!busy())refresh();}
    },20);
  }
  function handle(raw){
    try{
      const request=JSON.parse(raw);
      if(!request||Object.keys(request).length!==1||!["read","refresh"].includes(request.op))return JSON.stringify(null);
      if(request.op==="refresh")refresh();
      expire();return JSON.stringify(receipt);
    }catch{return JSON.stringify(null);}
  }
  render();
  // Native lifecycle owns cadence even while the panel is closed.
  const ticker=hs.timer.doEvery(INTERVAL,refresh);
  const initial=hs.timer.doAfter(0.1,refresh);
  return {invalidate,beginRead,reconcile,refresh,handle,stop(){stopped=true;epoch++;wanted=false;ticker.stop();initial.stop();}};
}
module.exports={createMonitor,title};
