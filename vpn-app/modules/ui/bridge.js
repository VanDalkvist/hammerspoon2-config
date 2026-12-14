// WebKit bridge is the only UI port; no network, credentials or arbitrary URLs.
export function createBridge(host,clock=globalThis) {
  let next=0,pending=null,healthListener=null,lastHealth=null;
  const receive=receipt=>{
    if(!receipt||!Number.isSafeInteger(receipt.seq)||lastHealth&&receipt.seq<=lastHealth.seq)return;
    lastHealth=receipt;healthListener?.(receipt);
  };
  host.__vpnHealth=receive;
  async function health(op){
    try{receive(JSON.parse(await host.webkit.messageHandlers.vpnHealth.postMessage(JSON.stringify({op}))));}catch{}
  }
  host.__vpnDeliver=(id,result)=>{
    if(pending?.id!==id)return;
    const {resolve,timer}=pending;pending=null;clock.clearTimeout(timer);resolve(result);
  };
  return {
    subscribeHealth(listener){healthListener=listener;if(lastHealth)listener(lastHealth);void health("read");return ()=>{if(healthListener===listener)healthListener=null;};},
    refreshHealth(){return health("refresh");},
    async favorites(op,name){
      try{
        const raw=await host.webkit.messageHandlers.vpnFavorites.postMessage(JSON.stringify(op==="toggle"?{op,name}:{op}));
        const result=JSON.parse(raw);
        return result?.ok&&Array.isArray(result.names)&&result.names.every(n=>typeof n==="string")?result:{ok:false};
      }catch{return {ok:false};}
    },
    async favoritesMode(op,only){
      if(op!=="read"&&(op!=="set"||typeof only!=="boolean"))return {ok:false};
      try{
        const raw=await host.webkit.messageHandlers.vpnFavorites.postMessage(JSON.stringify(op==="set"?{op:"setMode",only}:{op:"readMode"}));
        const result=JSON.parse(raw);
        return result?.ok&&typeof result.only==="boolean"&&(op==="read"||result.only===only)?result:{ok:false};
      }catch{return {ok:false};}
    },
    async providerChoice(op,id){
      if(op!=="read"&&op!=="set")return {ok:false};
      try{
        const raw=await host.webkit.messageHandlers.vpnProviderChoice.postMessage(JSON.stringify(op==="set"?{op,id}:{op}));
        const result=JSON.parse(raw);
        return result?.ok&&typeof result.id==="string"&&(op==="read"||result.id===id)?result:{ok:false};
      }catch{return {ok:false};}
    },
    async settings(op){
      if(!["copyStart","copyStop","openConfig"].includes(op))return "unavailable";
      try{
        const result=await host.webkit.messageHandlers.vpnSettings.postMessage(JSON.stringify({op}));
        return ["copied","opened","missing"].includes(result)?result:"unavailable";
      }catch{return "unavailable";}
    },
    request(command) {
      if(pending)return Promise.resolve({ok:false,code:"busy"});
      return new Promise(resolve=>{
        const id=++next;
        const uncertain=["read","probe"].includes(command.op)?"unavailable":"unconfirmed";
        const finish=code=>{
          if(pending?.id!==id)return;
          clock.clearTimeout(pending.timer);pending=null;resolve({ok:false,code});
        };
        pending={id,resolve,timer:clock.setTimeout(()=>finish(uncertain),39000)};
        try {
          Promise.resolve(host.webkit.messageHandlers.vpnRequest.postMessage(JSON.stringify({id,command})))
            .then(ack=>{if(ack!=="accepted")finish(ack==="busy"?"busy":ack==="unavailable"?"unavailable":uncertain);},()=>finish(uncertain));
        } catch { finish(uncertain); }
      });
    }
  };
}
