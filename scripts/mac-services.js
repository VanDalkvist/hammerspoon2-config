#!/usr/bin/env node
"use strict";
const fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {spawnSync}=require("node:child_process");
const policy=require("./mac-services-policy.json");
function targets(policy,home,uid){
  return [
    ...policy.user.map(label=>({label,domain:"gui/"+uid,file:path.join(home,"Library/LaunchAgents",label+".plist")})),
    ...policy.globalAgent.map(label=>({label,domain:"gui/"+uid,file:"/Library/LaunchAgents/"+label+".plist"})),
    ...policy.system.map(label=>({label,domain:"system",file:"/Library/LaunchDaemons/"+label+".plist"}))
  ];
}
function disabledValue(output,label){
  for(const line of output.split("\n")){
    const m=/^\s*"([^"]+)"\s*=>\s*(disabled|enabled|true|false)\s*,?\s*$/.exec(line);
    if(m&&m[1]===label)return m[2]==="disabled"||m[2]==="true";
  }
  return null;
}
function run(bin,args,opts={}){
  const r=spawnSync(bin,args,{encoding:"utf8",timeout:15000,maxBuffer:4*1024*1024,...opts});
  return {ok:r.status===0,out:r.stdout||"",err:r.stderr||""};
}
function ctl(domain,args,privileged=false){
  return domain==="system"&&privileged?run("/usr/bin/sudo",["-n","/bin/launchctl",...args]):run("/bin/launchctl",args);
}
function readPlist(file){
  if(!fs.existsSync(file))return null;
  const r=run("/usr/bin/plutil",["-convert","json","-o","-",file]);
  if(!r.ok)throw Error("plist conversion failed");
  try{return JSON.parse(r.out)}catch(_){throw Error("plist JSON parse failed");}
}
function serviceState(t){
  const p=readPlist(t.file);
  if(!p)return {skip:"missing plist"};
  if(p.Label!==t.label)return {skip:"Label mismatch",actualLabel:typeof p.Label==="string"&&/^[A-Za-z0-9._-]{1,200}$/.test(p.Label)?p.Label:"invalid"};
  const d=ctl(t.domain,["print-disabled",t.domain]);
  if(!d.ok)return {skip:"cannot read disabled state"};
  const status=ctl(t.domain,["print",t.domain+"/"+t.label]);
  // A failed print can mean unavailable; only recognize known missing-service diagnostics.
  if(!status.ok&&!/could not find service|service not found|no such process/i.test(status.err+" "+status.out))return {skip:"cannot establish loaded state"};
  return {disabled:disabledValue(d.out,t.label),loaded:status.ok};
}
function change(t,verb){
  const r=ctl(t.domain,[verb,t.domain+"/"+t.label],true);
  if(!r.ok)throw Error(verb+" failed: "+t.label);
}
function selectTargets(list,labels){
  if(!labels.length)return list;
  if(labels.some(label=>!list.some(t=>t.label===label)))throw Error("Unknown label; use a label from plan.");
  return list.filter(t=>labels.includes(t.label));
}
function verifyDisabled(read,wait){
  let state;
  for(let i=0;i<9;i++){
    state=read();
    if(!state.skip&&state.disabled===true&&state.loaded===false)return state;
    if(i<8)wait(500);
  }
  throw Error("Verification failed: "+JSON.stringify(state));
}
function pause(ms){Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);}
function disable(t,before){
  if(before.disabled!==true)change(t,"disable");
  if(before.loaded)change(t,"bootout");
  verifyDisabled(()=>serviceState(t),pause);
}
function restore(t,before){
  const p=readPlist(t.file);
  if(!p||p.Label!==t.label)throw Error("Missing or changed plist: "+t.label);
  change(t,before.disabled===true?"disable":"enable");
  const now=serviceState(t);
  if(now.skip)throw Error("Cannot establish state: "+t.label);
  if(before.loaded&&!now.loaded){
    const r=ctl(t.domain,["bootstrap",t.domain,t.file],true);
    if(!r.ok)throw Error("bootstrap failed: "+t.label);
  }else if(!before.loaded&&now.loaded)change(t,"bootout");
}
function safeDescription(p){
  const a=Array.isArray(p.ProgramArguments)?p.ProgramArguments:[];
  const executable=typeof p.Program==="string"?p.Program:a[0];
  const joined=a.slice(1).filter(x=>typeof x==="string").join(" ");
  const envNames=[...new Set([...Object.keys(p.EnvironmentVariables||{}),...Array.from(joined.matchAll(/\bsetenv\s+([A-Za-z_][A-Za-z0-9_]*)\b/g),m=>m[1])])];
  return {executable:typeof executable==="string"?path.basename(executable):null,
    argumentCount:a.length,runAtLoad:p.RunAtLoad===true,keepAlive:!!p.KeepAlive,
    setsLaunchEnvironment:/\bsetenv\b/.test(joined),environmentNames:envNames.sort()};
}
function plistShape(p){
  const root=Array.isArray(p)?"array":p===null?"null":typeof p;
  const label=p?.Label;
  return {root,labelType:typeof label,hasLabel:!!p&&Object.prototype.hasOwnProperty.call(p,"Label")};
}
function runtimeSummary(output){
  const state=/^\s*state\s*=\s*([a-zA-Z -]+)\s*$/m.exec(output);
  const pid=/^\s*pid\s*=\s*(\d+)\s*$/m.exec(output);
  const exit=/^\s*last exit code\s*=\s*(-?\d+)\s*$/m.exec(output);
  return {state:state?state[1].trim():null,pid:pid?Number(pid[1]):null,lastExitCode:exit?Number(exit[1]):null};
}
function savedPm2(row,exists){
  const p=row.pm2_env||row;
  const exec=p.pm_exec_path||"";
  const cwd=p.pm_cwd||"";
  const interpreter=p.exec_interpreter||"";
  return {name:row.name||p.name,executable:path.basename(exec),interpreter:path.basename(interpreter),
    entrypointExists:exec&&path.isAbsolute(exec)?exists(exec):null,
    cwdExists:cwd&&path.isAbsolute(cwd)?exists(cwd):null,
    interpreterExists:path.isAbsolute(interpreter)?exists(interpreter):null,
    argumentCount:Array.isArray(p.args)?p.args.length:typeof p.args==="string"?1:0};
}
function mihomoPaths(p,exists){
  const args=Array.isArray(p.ProgramArguments)?p.ProgramArguments:[];
  const directory=args.indexOf("-d"), file=args.indexOf("-f");
  const check=i=>i>=0&&typeof args[i+1]==="string"&&path.isAbsolute(args[i+1])?exists(args[i+1]):null;
  const dir=directory>=0&&typeof args[directory+1]==="string"&&path.isAbsolute(args[directory+1])?args[directory+1]:null;
  return {configDirectoryExists:check(directory),explicitConfigExists:check(file),
    defaultConfigExists:dir?exists(path.join(dir,"config.yaml")):null};
}
function inspectJob(t){
  const p=readPlist(t.file);
  if(p===null)return {missing:true};
  const state=serviceState(t);
  const runtime=state.loaded?ctl(t.domain,["print",t.domain+"/"+t.label]):null;
  return {...state,shape:plistShape(p),...safeDescription(p),...(runtime?.ok?{runtime:runtimeSummary(runtime.out)}:{})};
}

function main(){
  if(process.platform!=="darwin"||process.getuid()===0)throw Error("Run as your normal macOS user (without sudo).");
  process.umask(0o077);
  const home=os.homedir(), uid=process.getuid(), mode=process.argv[2]||"plan";
  const all=targets(policy,home,uid), list=["plan","apply"].includes(mode)?selectTargets(all,process.argv.slice(3)):all, stateDir=path.join(home,".local/state/hammerspoon2-config");
  if(mode==="retire-codex"){
    const archive=fs.mkdtempSync(path.join(os.tmpdir(),"codex-retired-"));
    fs.chmodSync(archive,0o700);
    // Move the archive outside the temporary directory before any service changes.
    fs.mkdirSync(stateDir,{recursive:true,mode:0o700});
    const dest=fs.mkdtempSync(path.join(stateDir,"codex-retired-"));
    fs.rmdirSync(archive);
    console.log("Private archive: "+dest);
    let failed=0;
    for(const label of policy.inspect){
      const file=path.join(home,"Library/LaunchAgents",label+".plist");
      const t={label,domain:"gui/"+uid,file};
      try{
        if(!fs.existsSync(file)){console.log("SKIP",label,"missing plist");continue;}
        if(!fs.lstatSync(file).isFile())throw Error("Expected a regular plist");
        const before=serviceState(t);
        if(before.skip)throw Error(before.skip);
        const p=readPlist(file), description=safeDescription(p);
        disable(t,before);
        // Archive before removing original. Do not expose raw plist or credentials.
        const saved=path.join(dest,label+".plist");
        fs.copyFileSync(file,saved,fs.constants.COPYFILE_EXCL);
        fs.chmodSync(saved,0o600);
        fs.unlinkSync(file);
        for(const name of description.environmentNames.filter(n=>/^(?:N8N|PHONES|VANYA_N8N)_MCP_[A-Z0-9_]*TOKEN$/.test(n))){
          if(!ctl(t.domain,["unsetenv",name]).ok)console.log("WARN",label,"launch environment cleanup failed; next login clears it");
        }
        console.log("OK",label,"retired");
      }catch(e){failed++;console.log("FAILED",label,e.message);}
    }
    if(failed)process.exitCode=1;
    return;
  }
  if(mode==="inspect"){
    for(const t of all.filter(t=>t.label.startsWith("ai.perplexity.keystone."))){
      try{const p=readPlist(t.file);console.log(JSON.stringify({label:t.label,...(p===null?{missing:true}:{shape:plistShape(p),...serviceState(t)})}));}catch(e){console.log(JSON.stringify({label:t.label,error:e.message}));}
    }
    for(const label of policy.inspect){
      try{const t={label,domain:"gui/"+uid,file:path.join(home,"Library/LaunchAgents",label+".plist")};console.log(JSON.stringify({label,...inspectJob(t)}));}
      catch(e){console.log(JSON.stringify({label,error:e.message}));}
    }
    for(const [label,file,domain] of [["PM2",path.join(home,"Library/LaunchAgents","pm2."+os.userInfo().username+".plist"),"gui/"+uid],["Mihomo","/Library/LaunchDaemons/io.github.metacubex.mihomo.plist","system"],["Happ","/Library/LaunchDaemons/com.happ.happd.plist","system"],["Cloudflared","/Library/LaunchDaemons/com.cloudflare.cloudflared.plist","system"]]){
      try{const p=readPlist(file);console.log(JSON.stringify({label, ...(p?{...inspectJob({label:p.Label,domain,file}),...(label==="Mihomo"?mihomoPaths(p,fs.existsSync):{})}:{missing:true})}));}catch(e){console.log(JSON.stringify({label,error:e.message}));}
    }
    const pmhome=process.env.PM2_HOME||path.join(home,".pm2");
    try{const rows=JSON.parse(fs.readFileSync(path.join(pmhome,"dump.pm2"),"utf8"));console.log(JSON.stringify({pm2Saved:Array.isArray(rows)?rows.map(x=>savedPm2(x,fs.existsSync)):[]}));}catch(_){console.log("PM2 saved inventory unavailable");}
    return;
  }
  if(mode==="plan"){
    for(const t of list){try{console.log(t.domain+"/"+t.label,JSON.stringify(serviceState(t)));}catch(_){console.log(t.label,"inspection failed");}}
    console.log("Background Items: manually turn off "+policy.background.join(", ")+" in System Settings > General > Login Items & Extensions.");
    return;
  }
  if(!["apply","restore"].includes(mode))throw Error("Usage: mac-services.js plan|apply [label ...] | restore <receipt> | inspect | retire-codex");
  let receipt, records;
  if(mode==="apply"){
    records=list.map(t=>{try{return {...t,before:serviceState(t)}}catch(_){return {...t,before:{skip:"inspection failed"}}}});
    fs.mkdirSync(stateDir,{recursive:true,mode:0o700});
    receipt=path.join(stateDir,"services-"+Date.now()+".json");
    fs.writeFileSync(receipt,JSON.stringify({uid,records},null,2),{flag:"wx",mode:0o600});
    console.log("Rollback receipt: "+receipt);
  }else{
    receipt=process.argv[3];
    if(!receipt)throw Error("Provide the receipt printed by apply.");
    const saved=JSON.parse(fs.readFileSync(receipt,"utf8"));
    if(saved.uid!==uid||!Array.isArray(saved.records))throw Error("Receipt does not belong to current user.");
    records=saved.records.map(r=>{
      const t=list.find(t=>t.label===r.label&&t.domain===r.domain&&t.file===r.file);
      if(!t||!r.before||(!r.before.skip&&(typeof r.before.loaded!=="boolean"||![true,false,null].includes(r.before.disabled))))throw Error("Invalid receipt entry");
      return {...t,before:r.before};
    });
  }
  const eligible=records.filter(r=>!r.before.skip);
  if(eligible.some(r=>r.domain==="system")){
    console.log("Administrator authorization for Docker/Zoom system services:");
    if(!run("/usr/bin/sudo",["-v"],{stdio:"inherit",timeout:120000}).ok)throw Error("Administrator authorization failed; no changes applied.");
  }
  let failed=0;
  for(const t of records){
    if(t.before.skip){console.log("SKIP",t.label,JSON.stringify(t.before));continue;}
    try{if(mode==="apply")disable(t,t.before);else restore(t,t.before);console.log("OK",t.label,mode);}
    catch(e){failed++;console.log("FAILED",t.label,e.message);}
  }
  if(failed)process.exitCode=1;
  console.log("Background Items still require their own Settings toggles. Google shared updater, VPN, Cloudflare, PM2 and Codex agents unchanged.");
}
module.exports={targets,disabledValue,safeDescription,selectTargets,verifyDisabled,plistShape,runtimeSummary,savedPm2,mihomoPaths};
if(require.main===module){try{main()}catch(e){console.error(e.message);process.exitCode=1}}
