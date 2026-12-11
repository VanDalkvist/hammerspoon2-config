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
  return {name,flag:flag(name),direct:sample?.direct||"unknown",node,delay};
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
