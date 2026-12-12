const {createOrderPreferences,createOrderHandler}=require("../tools-order/index.js");
const ORDER_KEY="vanya.tools.order";
const same=(a,b)=>a.length===b.length&&a.every((id,i)=>id===b[i]);
function localPreferences({catalog,active,store}){
  return createOrderPreferences({catalog,active,read:()=>store.get(ORDER_KEY),write:order=>store.set(ORDER_KEY,order)});
}
// Only composition creates native objects; modules receive the exact handles.
function createLayout({catalog,active,store,createItem,report}){
  const state=localPreferences({catalog,active,store}).read();
  if(!state.ok)report(state.code);
  // Preserve corrupt/unavailable preferences, keep utilities usable, surface error.
  const order=state.ok?state.order:catalog.filter(id=>active.includes(id));
  const items=new Map();
  for(const id of [...order].reverse()){
    try{const item=createItem(id);if(!item)throw Error("missing item");items.set(id,item);}
    catch{report("item_unavailable",id);}
  }
  return {items,order:order.filter(id=>items.has(id))};
}
function createManagerHandler({preferences,bootOrder,labels,scheduleReload}){
  const handle=createOrderHandler(preferences);
  const fail=(code,extra={})=>JSON.stringify({ok:false,code,...extra});
  let pending=false;
  return raw=>{
    if(typeof raw!=="string"||raw.length>4096)return fail("invalid_request");
    let request;try{request=JSON.parse(raw);}catch{return fail("invalid_request");}
    if(!request||typeof request!=="object"||Array.isArray(request))return fail("invalid_request");
    const keys=Object.keys(request);
    if(request.op==="read"&&keys.length===1){
      const result=preferences.read();
      if(!result.ok)return JSON.stringify(result);
      return JSON.stringify({...result,bootOrder:[...bootOrder],labels:Object.fromEntries(result.order.map(id=>[id,labels[id]])),pending});
    }
    if(request.op!=="apply"||keys.length!==2||!keys.includes("order"))return fail("invalid_request");
    if(pending)return fail("reload_pending");
    const result=JSON.parse(handle(JSON.stringify({op:"set",order:request.order})));
    if(!result.ok)return JSON.stringify(result);
    if(same(result.order,bootOrder))return JSON.stringify({...result,scheduled:false});
    pending=true;
    try{scheduleReload(()=>{pending=false;});}
    catch{pending=false;return fail("reload_unavailable",{saved:true,order:result.order});}
    return JSON.stringify({...result,scheduled:true});
  };
}
module.exports={ORDER_KEY,localPreferences,createLayout,createManagerHandler};
