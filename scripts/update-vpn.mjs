import {execFileSync} from "node:child_process";
import {homedir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {realpathSync} from "node:fs";
import native from "./vpn-native-install.js";
import {install} from "../vpn-app/modules/pack/index.mjs";
const root=realpathSync(fileURLToPath(new URL("../",import.meta.url)));
export const dependencyArgs=["--prefix","vpn-app","install","--ignore-scripts","--allow-git=all","--no-audit","--no-fund"];
export async function update({depsOnly=false,run=execFileSync,config=join(homedir(),".config","Hammerspoon2"),dist=join(root,"vpn-app","dist")}={}){
  run("npm",dependencyArgs,{cwd:root,stdio:"inherit"});
  if(depsOnly)return;
  run("npm",["--prefix","vpn-app","run","build"],{cwd:root,stdio:"inherit"});
  const host=native.installNative(root,config);
  try{
    const generation=await install({dist,target:join(config,"vpn-panel")});
    console.log("VPN generation installed:",generation,"native mode:",host.mode);
    if(host.backup)console.log("Native backup:",host.backup);
    console.log("Reload Config in Hammerspoon 2.");
  }catch(error){host.rollback();throw error;}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const args=process.argv.slice(2);
  if(args.length>1||args.length===1&&args[0]!=="--deps-only")throw Error("Expected --deps-only or no arguments");
  await update({depsOnly:args.length===1});
}
