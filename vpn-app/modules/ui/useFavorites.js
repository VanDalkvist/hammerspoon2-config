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

// The view preference survives native window destruction and is independent of the favorite names.
export function useFavoritesMode(controller){
  const [mode,setMode]=useState({only:false,ready:false,pending:true,error:false});
  const locked=useRef(false);
  async function run(op,only){
    if(locked.current)return;
    locked.current=true;setMode(m=>({...m,pending:true,error:false}));
    try{
      const result=await controller.favoritesMode(op,only);
      if(!result.ok)throw Error("favorites mode unavailable");
      setMode({only:result.only,ready:true,pending:false,error:false});
    }catch{setMode(m=>({...m,pending:false,error:true}));}
    finally{locked.current=false;}
  }
  useEffect(()=>{void run("read");},[controller]);
  return {...mode,toggle:()=>run("set",!mode.only),reload:()=>run("read")};
}
