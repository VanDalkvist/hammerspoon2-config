// Pure projections. Selector identity is the exact node name, across subscriptions.
const flag=name=>typeof name==="string"?name.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u)?.[0]||"":"";
const positive=value=>typeof value==="number"&&Number.isFinite(value)&&value>0;
export function deriveDailyList(state,providerId,favoritesOnly,favorites){
  const providers=state?.providers||[];
  const provider=providers.find(p=>p.id===providerId);
  const selected=state?.activeProxy??null;
  const source=favoritesOnly||!provider?providers:[provider];
  const unique=new Map();
  for(const p of source)for(const node of p.nodes)if(!unique.has(node.name))unique.set(node.name,node);
  const saved=new Set(favorites);
  let rows=[...unique.values()].map(n=>({name:n.name,selected:n.name===selected,favorite:saved.has(n.name),eligible:Boolean(state?.controls.select),delay:n.delay}));
  if(favoritesOnly)rows=rows.filter(n=>n.favorite||n.selected).sort((a,b)=>Number(b.selected)-Number(a.selected));
  return {rows,providers,provider,count:rows.length};
}
export function deriveHealth(state,receipt,stale,pending,now=Date.now()){
  const name=!stale&&state?.providers.some(p=>p.nodes.some(n=>n.name===state.activeProxy))?state.activeProxy:null;
  const fresh=!stale&&receipt?.at>0&&now>=receipt.at&&now-receipt.at<=75000;
  const sample=fresh?receipt.health:null;
  const same=Boolean(name&&sample?.selected===name&&!["select","refreshSubscriptions"].includes(pending?.op));
  const node=same?sample.node:"unknown";
  const delay=node==="ok"&&positive(sample.delay)&&state.mode==="rule"&&state.tunEnabled===true?sample.delay:null;
  return {name,flag:flag(name),direct:sample?.direct||"unknown",node,delay,...(same&&sample.nodeReason?{nodeReason:sample.nodeReason}:{}),...(sample?.directReason?{directReason:sample.directReason}:{})};
}

export function subscriptionLabel(name,count){return name+" ("+count+")";}
export function refreshScope(state,providerId,favoritesOnly,stale){
  const id=favoritesOnly||!providerId?null:providerId;
  const available=!state||stale||state.providers.some(p=>p.refreshable===true&&(id===null||p.id===id));
  return {id,available};
}

// A partially visible selected row remains in the list. Only a wholly offscreen
// row gets a pinned copy; no duplicate for a filtered-out row or missing geometry.
export function needsPinnedRow(top,bottom,viewportTop,viewportBottom){
  return viewportBottom>viewportTop&&bottom>top&&(bottom<=viewportTop||top>=viewportBottom);
}

// Row latency is independent of the current route-health badge.
// Explicit manual failure remains a measured null.
export function rowMeasurement(row,health,delays,lastKnown){
  if(row.selected&&health.node==="ok"&&positive(health.delay))return {delay:health.delay,source:"live"};
  if(delays&&Object.hasOwn(delays,row.name))return {delay:positive(delays[row.name])?delays[row.name]:null,source:"manual"};
  if(positive(row.delay))return {delay:row.delay,source:"provider"};
  if(Object.hasOwn(lastKnown,row.name)&&positive(lastKnown[row.name]))return {delay:lastKnown[row.name],source:"lastKnown"};
  return {delay:null,source:"unknown"};
}
export function retainLatency(state,previous){
  const values=new Map();
  for(const provider of state.providers)for(const node of provider.nodes){
    if(positive(node.delay))values.set(node.name,node.delay);
    else if(!values.has(node.name)&&Object.hasOwn(previous,node.name)&&positive(previous[node.name]))values.set(node.name,previous[node.name]);
  }
  return Object.fromEntries(values);
}

// Drop a manual override when the authoritative provider observation changes.
// Native history time identifies even equal-valued new measurements.
export function reconcileDelays(previous,state,delays){
  if(!delays||!previous)return null;
  const inventory=s=>{
    const nodes=new Map();
    for(const provider of s.providers)for(const node of provider.nodes){
      const entries=nodes.get(node.name)||[];
      entries.push([provider.id,node.measuredAt??null,node.delay??null]);
      nodes.set(node.name,entries);
    }
    return nodes;
  };
  const old=inventory(previous),next=inventory(state);
  return Object.fromEntries(Object.entries(delays).filter(([name])=>{
    const a=old.get(name),b=next.get(name);
    return a&&b&&JSON.stringify(a)===JSON.stringify(b);
  }));
}
