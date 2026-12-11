import {defaultProvider} from "./presentation.js";

// Presentation model owns observed snapshots, transient command identity and freshness.
// Domain eligibility stays in the provider's RouteControl contract.
export const initialModel={snapshot:null, pending:null, error:null, probeError:null, delays:null, providerChoice:null};

export function commandKey(command){
  if(!command)return "";
  if(command.op==="power"||command.op==="aiPower")return command.op+":"+String(command.enabled);
  if(command.op==="select"||command.op==="selectAi")return command.op+":"+command.name;
  return command.op;
}
export function selectedProvider(model){
  if(!model.snapshot)return "";
  return model.snapshot.providers.some(p=>p.id===model.providerChoice)?model.providerChoice:defaultProvider(model.snapshot);
}
export function transition(model,event){
  if(event.type==="provider")return {...model,providerChoice:event.id};
  if(event.type==="start")return model.pending?model:{...model,pending:event.command};
  if(event.type!=="settled"||model.pending!==event.command)return model;
  const result=event.result;
  const probeOnly=event.command.op==="probe"&&result?.scope==="probe"&&result.state;
  if((result?.ok||probeOnly)&&result.state){
    return {...model,pending:null,snapshot:result.state,error:null,delays:result.delays??null,
      probeError:probeOnly?(result.code||"unavailable"):null,
      providerChoice:result.state.providers.some(p=>p.id===model.providerChoice)?model.providerChoice:null};
  }
  return {...model,pending:null,error:result?.code||"unavailable"};
}
