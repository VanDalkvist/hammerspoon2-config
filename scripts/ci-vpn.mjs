// Build-only CI entrypoint. No provider credentials or deployment effects.
// Keep dependency declarations in the workspace SemVer policy. Public git
// dependencies resolve via anonymous HTTPS in the ephemeral CI process.
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
const npm=process.platform==="win32"?"npm.cmd":"npm";
function run(command,args,env=process.env){
  const r=spawnSync(command,args,{cwd:root,env,stdio:"inherit"});
  if(r.error)throw r.error;
  if(r.status!==0)throw Error(command+" "+args.join(" ")+" failed: "+(r.signal||r.status));
}
if(Number(process.versions.node.split(".")[0])<26)throw Error("VPN CI requires Node >=26");
run("git",["rev-parse","HEAD"]);
console.log("Node "+process.version);
run(npm,["--version"]);
const env={...process.env,GIT_TERMINAL_PROMPT:"0",
  GIT_CONFIG_COUNT:"2",
  GIT_CONFIG_KEY_0:"url.https://github.com/.insteadOf",GIT_CONFIG_VALUE_0:"ssh://git@github.com/",
  GIT_CONFIG_KEY_1:"url.https://github.com/.insteadOf",GIT_CONFIG_VALUE_1:"git@github.com:"};
run(npm,["--prefix","vpn-app","install","--ignore-scripts","--allow-git=all","--no-audit","--no-fund"],env);
const lock=readFileSync(join(root,"vpn-app/package-lock.json"));
const graph=JSON.parse(lock).packages;
for(const name of ["mihomo-daemon","@vanya/ui","@vanya/brand","react","vite","esbuild"]){
  const entry=graph["node_modules/"+name];
  if(!entry)throw Error("Missing installed package: "+name);
  const commit=typeof entry.resolved==="string"?entry.resolved.match(/#([a-f0-9]{40})$/i)?.[1]:undefined;
  console.log(JSON.stringify({package:name,version:entry.version,...(commit?{commit}:{})}));
}
console.log("package-lock sha256 "+createHash("sha256").update(lock).digest("hex"));
run(npm,["run","test:vpn"]);
run(npm,["--prefix","vpn-app","run","build"]);
run(npm,["--prefix","vpn-app","run","test:built"]);
console.log("VPN_CI_PASS");
