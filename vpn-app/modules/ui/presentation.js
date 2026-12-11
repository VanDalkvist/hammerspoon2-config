export function defaultProvider(state){
  return state.providers.find(p=>p.nodes.some(n=>n.name===state.activeProxy))?.id||state.providers.find(p=>p.nodes.length>0)?.id||state.providers[0]?.id||"";
}
export function deriveList(state,scope,providerId,query,delays=null){
  const providers=state?.providers||[];
  const provider=providers.find(p=>p.id===providerId);
  const ai=scope==="ai";
  const selected=ai?state?.aiSelection.selected:state?.activeProxy;
  const nodes=ai?(state?.aiSelection.candidates||[]).map(name=>({name,delay:null})):(provider?.nodes||[]);
  const eligible=ai?Boolean(state?.aiSelection.candidates.length):Boolean(state?.controls.select);
  const q=query.trim().toLocaleLowerCase();
  return {count:nodes.length,selected:selected??null,provider,providers,rows:nodes.filter(n=>n.name.toLocaleLowerCase().includes(q)).map(n=>({
    name:n.name,selected:n.name===selected,eligible,
    delay:ai?null:delays&&Object.hasOwn(delays,n.name)?delays[n.name]:n.delay
  }))};
}
export function deriveRoute(control,stale,pending){
  const selected=stale?null:control?.selected??null;
  const canEnable=!stale&&!pending&&Boolean(control?.canEnable);
  const canDisable=!stale&&!pending&&Boolean(control?.canDisable);
  return {selected,canEnable,canDisable,degraded:selected===true&&control?.reason==="node",nextAction:selected===true&&canDisable?false:selected===false&&canEnable?true:null};
}

// Flags are presentation metadata from the confirmed name, never inferred from location.
export function selectedFlag(state,scope,stale){
  if(!state||stale)return "";
  const ai=scope==="ai";
  const name=ai?state.aiSelection.selected:state.activeProxy;
  const eligible=ai?state.aiSelection.candidates.includes(name):state.providers.some(p=>p.nodes.some(n=>n.name===name));
  return eligible&&typeof name==="string"?name.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u)?.[0]||"":"";
}
