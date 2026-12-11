import {useEffect,useReducer,useRef,useState} from "react";
import {initialModel,transition,selectedProvider} from "./model.js";

export function useVpnModel(controller){
  const [model,dispatch]=useReducer(transition,initialModel);
  const locked=useRef(false),preferenceLocked=useRef(false);
  const [preference,setPreference]=useState({ready:false,pending:true,error:false});
  async function savePreference(op,id){
    if(preferenceLocked.current)return;
    preferenceLocked.current=true;setPreference(p=>({...p,pending:true,error:false}));
    try{
      const result=await controller.providerChoice(op,id);
      if(!result.ok)throw Error("preference unavailable");
      dispatch({type:"provider",id:result.id});
      setPreference({ready:true,pending:false,error:false});
    }catch{setPreference(p=>({...p,pending:false,error:true}));}
    finally{preferenceLocked.current=false;}
  }
  useEffect(()=>{void savePreference("read");},[controller]);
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
  return {...model,providerId:selectedProvider(model),preference,chooseProvider:id=>savePreference("set",id),reloadPreference:()=>savePreference("read"),dismiss:op=>dispatch({type:"dismiss",op}),run};
}
