// Presentation only: the provider owns route selection and command capability.
export function routePresentation(state,op){
  if(!state)return {selected:null,canEnable:false,canDisable:false,reason:null,degraded:false};
  const control=op==="power"?state.controls.general:state.controls.ai;
  const active=op==="power"?state.enabled:state.aiEnabled;
  return {...control,degraded:control.selected===true&&active!==true};
}
