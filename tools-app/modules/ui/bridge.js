const unique=order=>Array.isArray(order)&&order.every(id=>typeof id==="string"&&id.length>0)&&new Set(order).size===order.length;
const sameSet=(a,b)=>a.length===b.length&&a.every(id=>b.includes(id));
const invalid=()=>({ok:false,code:"invalid_response"});
export function createBridge(host){
  async function send(request){
    try{
      const raw=await host.webkit.messageHandlers.toolsOrder.postMessage(JSON.stringify(request));
      const result=JSON.parse(raw);
      if(!result||typeof result.ok!=="boolean")return invalid();
      if(!result.ok){
        if(typeof result.code!=="string")return invalid();
        if(result.saved===true&&(!unique(result.order)||request.op!=="apply"||!sameSet(result.order,request.order)||result.order.some((id,i)=>id!==request.order[i])))return invalid();
        return result;
      }
      if(!unique(result.order))return invalid();
      if(request.op==="read"){
        if(!unique(result.bootOrder)||!sameSet(result.order,result.bootOrder)||typeof result.pending!=="boolean"||
           !result.labels||!result.order.every(id=>typeof result.labels[id]==="string"))return invalid();
      }else if(typeof result.scheduled!=="boolean"||!sameSet(result.order,request.order)||result.order.some((id,i)=>id!==request.order[i]))return invalid();
      return result;
    }catch{return {ok:false,code:"bridge_unavailable"};}
  }
  return {read:()=>send({op:"read"}),apply:order=>send({op:"apply",order})};
}
