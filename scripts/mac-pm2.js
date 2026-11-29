#!/usr/bin/env node
"use strict";
const fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {spawnSync}=require("node:child_process");
const wanted=["telegram-mcp","gbrain-serve"];
const optional=["smart-light"];
function selectSaved(rows,exists){
  if(!Array.isArray(rows))throw Error("PM2 dump is not an array");
  const names=rows.map(r=>r.name||r.pm2_env?.name);
  if(names.some(n=>![...wanted,...optional].includes(n)))throw Error("Unexpected saved PM2 service; inspect before changing");
  if(new Set(names).size!==names.length)throw Error("Duplicate saved PM2 name");
  return wanted.map(name=>{
    const row=rows[names.indexOf(name)];
    if(!row)throw Error("Missing saved service: "+name);
    const p=row.pm2_env||row;
    for(const field of ["pm_exec_path","pm_cwd"]){
      if(typeof p[field]!=="string"||!path.isAbsolute(p[field])||!exists(p[field]))throw Error(name+": missing "+field);
    }
    if(path.isAbsolute(p.exec_interpreter||"")&&!exists(p.exec_interpreter))throw Error(name+": interpreter missing");
    return row;
  });
}
function startupHook(p,username,pmhome,exists){
  if(!["com.PM2","pm2."+username].includes(p.Label)||p.RunAtLoad!==true)throw Error("Unexpected PM2 launch agent");
  if(p.UserName&&p.UserName!==username)throw Error("Unexpected PM2 launch agent user");
  if(p.EnvironmentVariables?.PM2_HOME!==pmhome)throw Error("PM2_HOME mismatch");
  const a=p.ProgramArguments;
  if(!Array.isArray(a)||a.length!==3||a[0]!=="/bin/sh"||a[1]!=="-c")throw Error("Unexpected PM2 startup command");
  const m=/^(?:\"(\/[^"\r\n]+)\"|'(\/[^'\r\n]+)'|(\/[A-Za-z0-9_./@+-]+))\s+resurrect\s*$/.exec(a[2]);
  const bin=m&&(m[1]||m[2]||m[3]);
  if(!bin||path.basename(bin)!=="pm2"||!exists(bin))throw Error("PM2 startup executable unavailable or unrecognized");
  if(typeof p.EnvironmentVariables.PATH!=="string")throw Error("PM2 startup PATH missing");
  return {label:p.Label,bin,env:{...process.env,PATH:p.EnvironmentVariables.PATH,PM2_HOME:pmhome}};
}
function run(bin,args,opts={}){
  const r=spawnSync(bin,args,{encoding:"utf8",timeout:15000,maxBuffer:16*1024*1024,...opts});
  return {ok:r.status===0,status:r.status,out:r.stdout||"",err:r.stderr||""};
}
function must(bin,args,opts){
  const r=run(bin,args,opts);if(!r.ok)throw Error(path.basename(bin)+" "+args[0]+" failed");return r.out;
}
function pause(ms){Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);}
function daemon(uid){
  const r=run("/usr/bin/pgrep",["-u",String(uid),"-f","PM2.*God Daemon"]);
  if(r.status!==0&&r.status!==1)throw Error("PM2 daemon probe failed");
  return r.ok;
}
function atomicWrite(file,content){
  const temp=file+".next-"+process.pid;
  fs.writeFileSync(temp,content,{flag:"wx",mode:0o600});
  try{fs.renameSync(temp,file)}catch(e){fs.unlinkSync(temp);throw e}
}
function main(){
  if(process.platform!=="darwin"||process.getuid()===0)throw Error("Run as normal macOS user");
  process.umask(0o077);
  const mode=process.argv[2]||"plan";
  if(!["plan","apply"].includes(mode))throw Error("Usage: mac-pm2.js plan|apply");
  const home=os.homedir(), user=os.userInfo().username, uid=process.getuid();
  const pmhome=process.env.PM2_HOME||path.join(home,".pm2");
  const file=path.join(home,"Library/LaunchAgents","pm2."+user+".plist");
  const p=JSON.parse(must("/usr/bin/plutil",["-convert","json","-o","-",file]));
  const hook=startupHook(p,user,pmhome,fs.existsSync);
  const domain="gui/"+uid, target=domain+"/"+hook.label;
  const primary=path.join(pmhome,"dump.pm2"), fallback=primary+".bak";
  const original=fs.readFileSync(primary,"utf8");
  const rows=JSON.parse(original), selected=selectSaved(rows,fs.existsSync);
  const active=daemon(uid);
  const job=run("/bin/launchctl",["print",target]);
  if(!job.ok&&!/could not find service|service not found|no such process/i.test(job.err+" "+job.out))throw Error("Cannot establish startup job state");
  console.log(JSON.stringify({startupLabel:hook.label,loaded:job.ok,daemonRunning:active,keep:wanted,onDemand:optional,saved:rows.map(x=>x.name||x.pm2_env?.name)}));
  if(mode==="plan")return;
  if(active||job.ok)throw Error("PM2 already active/loaded; inspect before changing saved startup");
  for(const f of [primary,fallback])if(fs.existsSync(f)&&!fs.lstatSync(f).isFile())throw Error("Expected regular dump file");
  const state=path.join(home,".local/state/hammerspoon2-config");
  fs.mkdirSync(state,{recursive:true,mode:0o700});
  const backup=fs.mkdtempSync(path.join(state,"pm2-startup-"));
  for(const f of [primary,fallback])if(fs.existsSync(f)){
    const out=path.join(backup,path.basename(f));fs.copyFileSync(f,out,fs.constants.COPYFILE_EXCL);fs.chmodSync(out,0o600);
  }
  console.log("Private backup: "+backup);
  const filtered=JSON.stringify(selected,null,2);
  // Both PM2 dumps must exclude on-demand entries; preserve original copies above.
  atomicWrite(fallback,filtered);atomicWrite(primary,filtered);
  must("/bin/launchctl",["enable",target]);
  must("/bin/launchctl",["bootstrap",domain,file]);
  let status=[];
  for(let i=0;i<15;i++){
    if(daemon(uid)){
      const r=run(hook.bin,["jlist"],{env:hook.env});
      if(r.ok){
        try{status=JSON.parse(r.out).map(x=>({name:x.name,status:x.pm2_env?.status}));}catch(_){}
        if(status.length===wanted.length&&wanted.every(n=>status.some(x=>x.name===n&&x.status==="online"))){
          console.log(JSON.stringify({status,loginStartup:true}));return;
        }
      }
    }
    pause(1000);
  }
  console.log(JSON.stringify({status,loginStartup:"configured; runtime verification failed"}));
  throw Error("PM2 online verification failed; original dump backup retained");
}
module.exports={selectSaved,startupHook};
if(require.main===module){try{main()}catch(e){console.error(e.message);process.exitCode=1}}
