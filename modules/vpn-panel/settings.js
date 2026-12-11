// Native-only actions. The WebView supplies an operation name, never a path or command.
const LABEL="io.github.metacubex.mihomo";
const PLIST="/Library/LaunchDaemons/"+LABEL+".plist";
const commands={
  copyStart:"sudo launchctl bootstrap system "+PLIST,
  copyStop:"sudo launchctl bootout system/"+LABEL
};
function configPath(plist){
  if(plist?.Label!==LABEL||!Array.isArray(plist.ProgramArguments))return null;
  const args=plist.ProgramArguments;
  const absolute=value=>typeof value==="string"&&value.startsWith("/")&&!/[\u0000-\u001f\u007f]/u.test(value);
  const explicit=args.indexOf("-f");
  if(explicit>=0)return absolute(args[explicit+1])?args[explicit+1]:null;
  const directory=args.indexOf("-d");
  const dir=args[directory+1];
  return directory>=0&&absolute(dir)?dir.replace(/\/+$/,"")+"/config.yaml":null;
}
function createSettingsHandler(hs,exists){
  return raw=>{
    if(typeof raw!=="string"||raw.length>128)return "unavailable";
    try{
      const value=JSON.parse(raw);
      if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).length!==1||typeof value.op!=="string")return "unavailable";
      const {op}=value;
      if(Object.hasOwn(commands,op))return hs.pasteboard.writeString(commands[op])===true?"copied":"unavailable";
      if(op!=="openConfig")return "unavailable";
      const path=configPath(hs.plist.fromFile(PLIST));
      if(!path)return "unavailable";
      if(!exists(path))return "missing";
      const uri="file://"+path.split("/").map(encodeURIComponent).join("/");
      return hs.urlevent.openURL(uri)===true?"opened":"unavailable";
    }catch{return "unavailable";}
  };
}
module.exports={createSettingsHandler};
