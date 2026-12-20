// Native Node composition. Hammerspoon receives only the bounded projection.
const {join}=require("node:path");
const {resolveCredentialFile,readCredential,resolveEnvFilePath}=require("@vanya/host-integrations/credential-file");
const {createOperationResultStore}=require("@vanya/host-integrations/operation-results");

function readOperationResults({home,env},parseReceipt){
 const unknown={collection:null,publication:null,issues:{collection:"store_unavailable",publication:"store_unavailable"}};
 try{
  let databasePath=env.VARC_OPS_DB_PATH;
  if(!Object.hasOwn(env,"VARC_OPS_DB_PATH")){
   const ownerHome=resolveEnvFilePath(env.VANYA_ARC_HOME||join(home,".config","vanya-arc"),home);
   const {canonicalPath}=resolveCredentialFile({configPath:join(ownerHome,"credentials.json"),home});
   databasePath=readCredential({file:canonicalPath,key:"VARC_OPS_DB_PATH"});
  }
  const store=createOperationResultStore({databasePath,home});
  const issues={};
  const latest=(key,brick)=>{
   try{
    const raw=store.latest(brick,"sync");
    if(raw===null){issues[key]="no_receipt";return null;}
    const valid=parseReceipt(JSON.stringify(raw),brick);
    if(!valid)issues[key]="invalid_receipt";
    return valid;
   }catch(_){issues[key]="store_unavailable";return null;}
  };
  const collection=latest("collection","telegram-collector"),publication=latest("publication","knowledge");
  return {collection,publication,...(Object.keys(issues).length?{issues}:{})};
 }catch(_){return unknown;}
}
module.exports={readOperationResults};
