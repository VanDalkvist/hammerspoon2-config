import {useEffect,useRef,useState} from "react";
import {needsApply} from "./order.js";
const initial={phase:"loading",order:[],savedOrder:[],bootOrder:[],labels:{},error:null,pending:false,reloadScheduled:false};
export function useToolsOrder(controller){
  const [state,setState]=useState(initial);
  const busy=useRef(false);
  useEffect(()=>{
    let active=true;
    async function read(){
      const result=await controller.read();
      if(!active)return;
      if(result.ok){busy.current=result.pending;setState({...result,savedOrder:[...result.order],phase:"ready",error:null,reloadScheduled:result.pending});}
      else setState({...initial,phase:"error",error:result.code});
    }
    read();return ()=>{active=false;};
  },[controller]);
  function reorder(update){
    if(busy.current)return;
    setState(s=>s.phase==="ready"?{...s,order:update(s.order),error:null}:s);
  }
  const dirty=state.phase==="ready"&&needsApply(state.order,state.savedOrder,state.bootOrder);
  async function apply(){
    if(busy.current||!dirty)return;
    busy.current=true;const order=[...state.order];
    setState(s=>({...s,pending:true,reloadScheduled:false,error:null}));
    const result=await controller.apply(order);
    if(result.ok&&result.scheduled){
      setState(s=>({...s,savedOrder:result.order,reloadScheduled:true}));return;
    }
    busy.current=false;
    setState(s=>({...s,pending:false,reloadScheduled:false,error:result.ok?null:result.code,...(result.ok||result.saved===true?{savedOrder:result.order}:{}),...(result.ok?{bootOrder:result.order}:{})}));
  }
  return {state,reorder,apply,dirty};
}
