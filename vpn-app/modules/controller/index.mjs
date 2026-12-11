// Host command boundary; business rules and provider DTOs belong to mihomo-daemon/vpn-control.
export function parseCommand(value) {
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const keys=Object.keys(value);
  if(["read","probe","health"].includes(value.op)&&keys.length===1)return {op:value.op};
  if(value.op==="refreshSubscriptions"&&keys.length===2&&(value.id===null||typeof value.id==="string"&&value.id.length>0&&value.id.length<=4096&&!/[\u0000-\u001f\u007f]/u.test(value.id)))return {op:value.op,id:value.id};
  if(["select","selectAi"].includes(value.op)&&keys.length===2&&typeof value.name==="string"&&value.name.length>0&&value.name.length<=4096&&!/[\u0000-\u001f\u007f]/u.test(value.name))
    return {op:value.op,name:value.name};
  if(["power","aiPower"].includes(value.op)&&keys.length===2&&typeof value.enabled==="boolean")
    return {op:value.op,enabled:value.enabled};
  return null;
}
function errorCode(error) {
  const code=error?.code;
  return code==="conflict"?"unconfirmed":["invalid","auth","config","offline","api"].includes(code)?code:"unavailable";
}
export function createCommandHandler(service) {
  return async function execute(input,signal) {
    const command=parseCommand(input);
    if(!command)return {ok:false,code:"invalid"};
    try{
      if(command.op==="read")return {ok:true,state:await service.read(signal)};
      if(command.op==="health")return {ok:true,...await service.health(signal)};
      if(command.op==="refreshSubscriptions"){
        const {state,outcomes}=await service.refreshSubscriptions(command.id,signal);
        const ok=Boolean(state)&&outcomes.every(x=>x.status==="updated");
        return {ok,scope:"refreshSubscriptions",state,outcomes,...(!ok?{code:"unconfirmed"}:{})};
      }
      if(command.op==="probe"){
        const result=await service.probe(signal);
        if(result.kind==="measurement_failed")return {ok:false,scope:"probe",state:result.state,code:errorCode(result.cause)};
        return {ok:true,state:result.state,delays:result.delays};
      }
      const state=command.op==="select"?await service.select(command.name,signal):
        command.op==="selectAi"?await service.selectAi(command.name,signal):
        command.op==="power"?await service.power(command.enabled,signal):await service.aiPower(command.enabled,signal);
      return {ok:true,state};
    }catch(error){
      return {ok:false,code:errorCode(error)};
    }
  };
}
