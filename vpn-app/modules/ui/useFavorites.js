import {useEffect,useRef,useState} from "react";
// Native storage is authoritative. Never optimistically claim a persisted favorite.
export function useFavorites(controller){
  const [names,setNames]=useState(null),[error,setError]=useState(false),[pending,setPending]=useState(false);
  const locked=useRef(false);
  async function run(op,name){
    if(locked.current)return;
    locked.current=true;setPending(true);
    try{
      const result=await controller.favorites(op,name);
      if(result.ok){setNames(result.names);setError(false);}else setError(true);
    }catch{setError(true);}
    finally{locked.current=false;setPending(false);}
  }
  useEffect(()=>{void run("read");},[controller]);
  return {names:names||[],available:names!==null,error,pending,toggle:name=>run("toggle",name),reload:()=>run("read")};
}
