// Owner-local preferences; no network, paths, arbitrary setting keys or remote persistence.
const KEY="vanya.vpn.favorites";
const MODE_KEY="vanya.vpn.favoritesOnly";
const validName=name=>typeof name==="string"&&name.length>0&&name.length<=4096&&!/[\u0000-\u001f\u007f]/u.test(name);
function createFavoritesHandler(store){
  const fail=()=>JSON.stringify({ok:false});
  function read(){
    const value=store.get(KEY);
    if(value==null)return [];
    if(!Array.isArray(value)||value.length>256||!value.every(validName))throw Error("invalid favorites");
    return [...new Set(value)];
  }
  return raw=>{
    if(typeof raw!=="string"||raw.length>32768)return fail();
    try{
      const data=JSON.parse(raw);
      if(!data||typeof data!=="object"||Array.isArray(data))return fail();
      if(data.op==="readMode"||data.op==="setMode"){
        const readMode=()=>{
          const value=store.get(MODE_KEY)??false;
          if(typeof value!=="boolean")throw Error("invalid favorites mode");
          return value;
        };
        if(data.op==="readMode"&&Object.keys(data).length===1)return JSON.stringify({ok:true,only:readMode()});
        if(data.op!=="setMode"||Object.keys(data).length!==2||typeof data.only!=="boolean")return fail();
        store.set(MODE_KEY,data.only);
        if(readMode()!==data.only)return fail();
        return JSON.stringify({ok:true,only:data.only});
      }
      const names=read();
      if(data.op==="read"&&Object.keys(data).length===1)return JSON.stringify({ok:true,names});
      if(data.op!=="toggle"||Object.keys(data).length!==2||!validName(data.name))return fail();
      const next=names.includes(data.name)?names.filter(n=>n!==data.name):[...names,data.name];
      if(next.length>256)return fail();
      store.set(KEY,next);
      if(JSON.stringify(read())!==JSON.stringify(next))return fail();
      return JSON.stringify({ok:true,names:next});
    }catch{return fail();}
  };
}
// A separate fixed key for the view filter; neither controller state nor favorites.
const PROVIDER_KEY="vanya.vpn.providerChoice";
const validId=id=>id===""||validName(id);
function createProviderChoiceHandler(store){
  const fail=()=>JSON.stringify({ok:false});
  function read(){
    const id=store.get(PROVIDER_KEY)??"";
    if(!validId(id))throw Error("invalid provider preference");
    return id;
  }
  return raw=>{
    if(typeof raw!=="string"||raw.length>32768)return fail();
    try{
      const data=JSON.parse(raw);
      if(!data||typeof data!=="object"||Array.isArray(data))return fail();
      const keys=Object.keys(data);
      if(data.op==="read"&&keys.length===1)return JSON.stringify({ok:true,id:read()});
      if(data.op!=="set"||keys.length!==2||!validId(data.id))return fail();
      store.set(PROVIDER_KEY,data.id);
      if(read()!==data.id)return fail();
      return JSON.stringify({ok:true,id:data.id});
    }catch{return fail();}
  };
}
module.exports={createFavoritesHandler,createProviderChoiceHandler};
