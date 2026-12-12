// VPN copy updates and migration of the owned desktop entrypoints.
const fs=require("node:fs");
const path=require("node:path");
const {execFileSync}=require("node:child_process");
const BEGIN="// BEGIN managed VPN panel", END="// END managed VPN panel";
const OLD='try { require("./modules/vpn-panel/index.js").start(hs); }';
const CATCH='catch (error) { console.error("[VPN] Loader unavailable"); }';
const PREVIOUS='try { const vpnHost=require("./modules/vpn-panel/index.js").start(hs); if(vpnHost){const previousShutdown=hs.onShutdown; hs.onShutdown=reason=>{try{vpnHost.stop()}finally{if(typeof previousShutdown==="function")previousShutdown(reason)}};} }';
const DESKTOP="try { require(\"./modules/desktop-utilities.js\").start(hs); }";
const OLD_DESKTOP="try { require(\"./modules/desktop-utilities.js\"); }";
const DESKTOP_CATCH="catch (error) { console.error(\"[Desktop utilities] Loader FAILED: \"+String(error)); }";
const FILES=["modules/vpn-panel/index.js","modules/vpn-panel/settings.js","modules/vpn-panel/favorites.js","modules/vpn-panel/monitor.js","modules/vpn-panel/task.js","modules/vpn-panel/protocol.js","modules/menu-ui.js"];
function entrypoint(source){
  const lines=source.split(/\r?\n/);
  const i=lines.indexOf(DESKTOP);
  if(i<0||lines.lastIndexOf(DESKTOP)!==i||lines[i+1]!==DESKTOP_CATCH)throw Error("Desktop source entrypoint ambiguous");
  return [DESKTOP,DESKTOP_CATCH];
}
function stripDesktopInit(original){
  const lines=original.split(/\r?\n/),out=[];
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(line===DESKTOP||line===OLD_DESKTOP){
      let end=i+1;while(end<lines.length&&!lines[end].trim())end++;
      if(lines[end]!==DESKTOP_CATCH)throw Error("Incomplete desktop entrypoint");
      i=end;continue;
    }
    if(/^\s*require\((["'])\.\/modules\/desktop-utilities\.js\1\)\s*;?\s*$/.test(line))continue;
    if(line===DESKTOP_CATCH||line.includes("modules/desktop-utilities.js"))throw Error("Unknown desktop entrypoint; inspect local config");
    out.push(line);
  }
  return out.join("\n").trimEnd()+"\n";
}
function mergeFullInit(original,source){
  const block=entrypoint(source),clean=stripDesktopInit(stripVpnInit(original));
  return clean.trimEnd()+"\n"+block.join("\n")+"\n";
}
function mergeVpnInit(original,source,remove=false){
  // A full installation owns the composed host. A VPN-only update of an existing
  // standalone copied config must not introduce a dependency on uninstalled desktop files.
  if(source){entrypoint(source);if(original.split(/\r?\n/).includes(DESKTOP))return stripVpnInit(original);}
  const block=[BEGIN,PREVIOUS,CATCH,END];
  const known=new Set([OLD,PREVIOUS,block[1]]);
  const lines=original.split(/\r?\n/),out=[];
  let inserted=false,inside=false,managed=0;
  const insert=()=>{if(!inserted){if(!remove)out.push(...block);inserted=true;}};
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(line===BEGIN){if(inside||managed++)throw Error("Ambiguous VPN managed block");inside=true;insert();continue;}
    if(line===END){if(!inside)throw Error("Unmatched VPN managed end");inside=false;continue;}
    if(inside)continue;
    if(known.has(line)){
      // Recognized historical duplicate/dangling try from the old line-wise installer.
      insert();let end=i+1;while(end<lines.length&&!lines[end].trim())end++;
      if(lines[end]===CATCH)i=end;continue;
    }
    if(line.includes("vpn-panel/index.js")||line===CATCH)throw Error("Unknown VPN init entrypoint; inspect local config");
    out.push(line);
  }
  if(inside)throw Error("Unclosed VPN managed block");
  if(!inserted&&!remove){while(out.at(-1)==="")out.pop();if(out.length)out.push("");insert();}
  return out.join("\n").trimEnd()+"\n";
}
function stripVpnInit(original){return mergeVpnInit(original,null,true);}
function isLinked(original,root){
  const start="// BEGIN managed Hammerspoon checkout",end="// END managed Hammerspoon checkout";
  const lines=original.split(/\r?\n/),a=lines.indexOf(start),b=lines.indexOf(end);
  if(a<0&&b<0)return false;
  if(a<0||b<=a||lines.lastIndexOf(start)!==a||lines.lastIndexOf(end)!==b||!lines.slice(a+1,b).includes("require("+JSON.stringify(root+"/init.js")+");"))
    throw Error("Linked Hammerspoon checkout differs; inspect local init.js");
  if(lines.some((line,i)=>(i<a||i>b)&&(line.includes("vpn-panel/index.js")||line===BEGIN||line.includes("modules/desktop-utilities.js"))))throw Error("Duplicate local desktop entrypoint outside linked checkout");
  return true;
}
function regular(file){
  try{const st=fs.lstatSync(file);if(!st.isFile())throw Error("Expected regular file: "+file);return st;}
  catch(e){if(e.code==="ENOENT")return null;throw e;}
}
function stageInit(config,source,backup){
  const target=path.join(config,"init.js"),st=regular(target);
  const original=st?fs.readFileSync(target,"utf8"):"";
  const next=mergeVpnInit(original,source);
  const staged=path.join(backup,"init.next.js");
  fs.writeFileSync(staged,next,{mode:st?.mode??0o600});
  execFileSync(process.execPath,["--check",staged],{stdio:"pipe"});
  return {target,staged,original,next};
}
function installNative(root,config){
  const source=fs.readFileSync(path.join(root,"init.js"),"utf8");
  const target=path.join(config,"init.js"),st=regular(target);
  const original=st?fs.readFileSync(target,"utf8"):"";
  if(isLinked(original,root))return {mode:"linked",rollback(){}};
  fs.mkdirSync(config,{recursive:true});
  // Verify every source and destination before writing any live file.
  for(const name of FILES){if(!regular(path.join(root,name)))throw Error("Missing runtime file: "+name);regular(path.join(config,name));}
  const backup=fs.mkdtempSync(path.join(config,"backup.vpn."));
  fs.chmodSync(backup,0o700);
  const init=stageInit(config,source,backup);
  const changes=[];
  function replace(name,from,to){
    const existed=!!regular(to),saved=path.join(backup,name);
    if(existed&&fs.readFileSync(from).equals(fs.readFileSync(to)))return;
    if(existed){fs.mkdirSync(path.dirname(saved),{recursive:true});fs.copyFileSync(to,saved);}
    fs.mkdirSync(path.dirname(to),{recursive:true});
    const tmp=path.join(backup,"next-"+changes.length);
    fs.copyFileSync(from,tmp);
    fs.renameSync(tmp,to);
    changes.push({to,saved,existed});
  }
  function rollback(){
    for(const entry of [...changes].reverse()){
      if(entry.existed)fs.copyFileSync(entry.saved,entry.to);
      else fs.rmSync(entry.to,{force:true});
    }
  }
  try{
    for(const name of FILES){
      // Shared host module is owned by the broader installation; preserve existing file.
      if(name==="modules/menu-ui.js"&&regular(path.join(config,name)))continue;
      replace(name,path.join(root,name),path.join(config,name));
    }
    replace("init.js",init.staged,init.target);
  }catch(error){rollback();throw error;}
  return {mode:"copy",backup,rollback};
}
module.exports={mergeVpnInit,stripVpnInit,stripDesktopInit,mergeFullInit,isLinked,installNative,entrypoint};
if(require.main===module){
  const [op,root,input,output]=process.argv.slice(2);
  if(op!=="stage-full"||!root||!input||!output)throw Error("Expected stage-full ROOT INPUT OUTPUT");
  const next=mergeFullInit(fs.readFileSync(input,"utf8"),fs.readFileSync(path.join(root,"init.js"),"utf8"));
  fs.writeFileSync(output,next,{mode:0o600});
  execFileSync(process.execPath,["--check",output],{stdio:"pipe"});
}
