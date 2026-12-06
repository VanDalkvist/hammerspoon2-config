// Thin external publisher adapter. No Engine/Bus provider dependency.
function createPublisher({hs,executable,environment}){
 if(typeof executable!=="string"||!executable.startsWith("/")||typeof hs?.task?.create!=="function")throw Error("Publisher unavailable");
 function run(path,args,timeout){
  return new Promise((resolve,reject)=>{
   let task,timer,output="",settled=false;
   const finish=error=>{if(settled)return;settled=true;timer?.stop();error?reject(Error("Publication unconfirmed")):resolve(output);};
   try{
    task=hs.task.create(path,args,code=>finish(code!==0),environment,(stream,chunk)=>{
     if(settled||stream!=="stdout")return;
     if(output.length+chunk.length>512){finish(true);try{task.kill9();}catch(_){};return;}
     output+=chunk;
    });
    timer=hs.timer.doAfter(timeout,()=>{finish(true);try{task.kill9();}catch(_){}});
    task.start();task.closeInput();
   }catch(_){finish(true);}
  });
 }
 return Object.freeze({
  async newId(){
   const value=(await run("/usr/bin/uuidgen",[],5)).trim().toLowerCase();
   if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value))throw Error("Seed ID unavailable");
   return value;
  },
  async publish(seed){
   const receipt=JSON.parse(await run(executable,["publish","--input",JSON.stringify(seed)],15));
   if(receipt?.status!=="accepted"||receipt.id!==seed.id)throw Error("Publication unconfirmed");
   return receipt;
  }
 });
}
module.exports={createPublisher};
