// Host command boundary; business rules and provider DTOs belong to mihomo-daemon/vpn-control.
export function parseCommand(value) {
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const keys=Object.keys(value);
  if(["read","probe"].includes(value.op)&&keys.length===1)return {op:value.op};
  if(["select","selectAi"].includes(value.op)&&keys.length===2&&typeof value.name==="string"&&value.name.length>0&&value.name.length<=4096&&!/[\u0000-\u001f\u007f]/u.test(value.name))
    return {op:value.op,name:value.name};
  if(["power","aiPower"].includes(value.op)&&keys.length===2&&typeof value.enabled==="boolean")
    return {op:value.op,enabled:value.enabled};
  return null;
}
export function createCommandHandler(service) {
  return async function execute(input,signal) {
    const command=parseCommand(input);
    if(!command)return {ok:false,code:"invalid"};
    try{
      if(command.op==="read")return {ok:true,state:await service.read(signal)};
      if(command.op==="probe"){
        const delays=await service.probe(signal);
        return {ok:true,state:await service.read(signal),delays};
      }
      const state=command.op==="select"?await service.select(command.name,signal):
        command.op==="selectAi"?await service.selectAi(command.name,signal):
        command.op==="power"?await service.power(command.enabled,signal):await service.aiPower(command.enabled,signal);
      return {ok:true,state};
    }catch(error){
      const code=error?.code;
      return {ok:false,code:code==="conflict"?"unconfirmed":["invalid","auth","config","offline","api"].includes(code)?code:"unavailable"};
    }
  };
}
