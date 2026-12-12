export function sameOrder(a,b){
  return a.length===b.length&&a.every((id,i)=>id===b[i]);
}
export function moveOrder(order,id,target){
  const from=order.indexOf(id),to=order.indexOf(target);
  if(from<0||to<0||from===to)return order;
  const next=[...order];next.splice(from,1);next.splice(to,0,id);return next;
}
export function moveBy(order,id,delta){
  const from=order.indexOf(id),to=from+delta;
  return from<0||to<0||to>=order.length?order:moveOrder(order,id,order[to]);
}
export function needsApply(order,savedOrder,bootOrder){
  return !sameOrder(order,savedOrder)||!sameOrder(order,bootOrder);
}
