// Native Node composition. Hammerspoon receives only the bounded projection.
const {join}=require("node:path");
const {resolveCredentialFile,readCredential,resolveEnvFilePath}=require("@vanya/host-integrations/credential-file");
const {createOperationResultStore}=require("@vanya/host-integrations/operation-results");

function readOperationResults({home,env},parseReceipt){
 const unknown={collection:null,publication:null};
 try{
  let databasePath=env.VARC_OPS_DB_PATH;
  if(!Object.hasOwn(env,"VARC_OPS_DB_PATH")){
   const ownerHome=resolveEnvFilePath(env.VANYA_ARC_HOME||join(home,".config","vanya-arc"),home);
   const {canonicalPath}=resolveCredentialFile({configPath:join(ownerHome,"credentials.json"),home});
   databasePath=readCredential({file:canonicalPath,key:"VARC_OPS_DB_PATH"});
  }
  const store=createOperationResultStore({databasePath,home});
  const latest=brick=>{
   try{return parseReceipt(JSON.stringify(store.latest(brick,"sync")),brick);}catch(_){return null;}
  };
  return {collection:latest("telegram-collector"),publication:latest("knowledge")};
 }catch(_){return unknown;}
}
module.exports={readOperationResults};
