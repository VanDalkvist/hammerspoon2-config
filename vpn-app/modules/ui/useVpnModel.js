import {useEffect,useReducer,useRef} from "react";
import {initialModel,transition,selectedProvider} from "./model.js";

export function useVpnModel(controller){
  const [model,dispatch]=useReducer(transition,initialModel);
  const locked=useRef(false);
  useEffect(()=>controller.subscribeHealth(receipt=>dispatch({type:"health",receipt})),[controller]);
  async function run(command){
    if(locked.current)return;
    locked.current=true;
    dispatch({type:"start",command});
    try{
      const result=await controller.request(command);
      dispatch({type:"settled",command,result});
    }catch{
      dispatch({type:"settled",command,result:{ok:false,code:"unavailable"}});
    }finally{locked.current=false;}
  }
  return {...model,providerId:selectedProvider(model),chooseProvider:id=>dispatch({type:"provider",id}),dismiss:op=>dispatch({type:"dismiss",op}),run};
}
