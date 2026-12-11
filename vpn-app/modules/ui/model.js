import {retainLatency,reconcileDelays} from "./presentation.js";
// Presentation Model: observations and explicit command outcomes have independent lifetimes.
export const initialModel={snapshot:null,pending:null,error:null,providerChoice:null,receipt:null,delays:null,lastKnown:{},outcomes:{}};
export function commandKey(command){return !command?"":command.op==="select"?"select:"+command.name:command.op;}
export function selectedProvider(model){
  return model.snapshot?.providers.some(p=>p.id===model.providerChoice)?model.providerChoice:"";
}
function observed(model,state){
  return {...model,snapshot:state,error:null,delays:reconcileDelays(model.snapshot,state,model.delays),lastKnown:retainLatency(state,model.lastKnown),providerChoice:state.providers.some(p=>p.id===model.providerChoice)?model.providerChoice:null};
}
export function transition(model,event){
  if(event.type==="provider")return {...model,providerChoice:event.id||null};
  if(event.type==="dismiss"){const outcomes={...model.outcomes};delete outcomes[event.op];return {...model,outcomes};}
  if(event.type==="health"){
    const receipt=event.receipt;
    if(!receipt||model.receipt&&receipt.seq<=model.receipt.seq)return model;
    const next={...model,receipt};
    if(model.pending)return next;
    if(receipt.state)return observed(next,receipt.state);
    return receipt.error?{...next,error:receipt.error}:next;
  }
  if(event.type==="start"){
    if(model.pending)return model;
    const op=event.command.op,outcomes={...model.outcomes};delete outcomes[op];
    return {...model,pending:event.command,outcomes,receipt:op==="refreshSubscriptions"&&model.receipt?{...model.receipt,at:0,health:null,state:null}:model.receipt,delays:op==="refreshSubscriptions"?null:model.delays,lastKnown:op==="refreshSubscriptions"?{}:model.lastKnown};
  }
  if(event.type!=="settled"||model.pending!==event.command)return model;
  const op=event.command.op,result=event.result;
  let next={...model,pending:null};
  if(result?.state&&(result.ok||result.scope==="probe"||result.scope==="refreshSubscriptions"))next=observed(next,result.state);
  else next.error=result?.code||"unavailable";
  if(op==="probe"&&result?.ok&&result.delays)next.delays=result.delays;
  if(op!=="read"&&(!result?.ok||op==="refreshSubscriptions")){
    next.outcomes={...next.outcomes,[op]:{code:result?.code||null,ok:result?.ok===true,items:result?.outcomes||[],readback:Boolean(result?.state)}};
  }
  return next;
}
