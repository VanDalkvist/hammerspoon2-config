// WebKit bridge is the only UI port; no network, credentials or arbitrary URLs.
export function createBridge(host,clock=globalThis) {
  let next=0,pending=null;
  host.__vpnDeliver=(id,result)=>{
    if(pending?.id!==id)return;
    const {resolve,timer}=pending;pending=null;clock.clearTimeout(timer);resolve(result);
  };
  return {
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
