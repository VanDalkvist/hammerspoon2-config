// Present observed selector intent separately from controller availability.
export function routePresentation(state,op){
  if(!state||state.mode!=="rule"||!state.controlsReady)return {selected:null,degraded:false};
  const gate=op==="power"?state.generalGate:state.aiGate;
  const on=op==="power"?"PROXY":"AI-NODES";
  const off=op==="power"?"DIRECT":"REJECT";
  const selected=gate?.selected===on?true:gate?.selected===off?false:null;
  const active=op==="power"?state.enabled:state.aiEnabled;
  return {selected,degraded:selected===true&&active!==true};
}
