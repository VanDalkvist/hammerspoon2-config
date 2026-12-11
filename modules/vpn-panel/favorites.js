// Owner-local preferences; no network, paths, arbitrary setting keys or remote persistence.
const KEY="vanya.vpn.favorites";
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
module.exports={createFavoritesHandler};
