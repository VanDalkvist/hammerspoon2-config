const assert=require("node:assert/strict");
const start=require("../modules/pm2-status.js");
const rows=["pm2-logrotate","telegram-mcp","gbrain-serve"].map(name=>({name,pm2_env:{status:"online",restart_time:1,env:{PRIVATE:"fixture"}},monit:{cpu:0,memory:1048576}}));
const commands=[],ticks=[],timeouts=[],jobs=[],item={setTooltip(tooltip){this.tooltip=tooltip},setIcon(icon){this.icon=icon},setMenu(rows){this.rows=rows}};
const hs={menubar:{create:()=>item},timer:{doAfter:(n,fn)=>{assert.equal(n,8);timeouts.push(fn);return {stop(){}}},doEvery:(n,fn)=>{assert.equal(n,30);ticks.push(fn)}},task:{create(bin,args,finish,unused,stream){
    commands.push(args[1]);const job={finish,stream,killed:false};jobs.push(job);
    return {start(){},closeInput(){},kill9(){job.killed=true}};
}}};
const answer=(job,data,operationResults={collection:null,publication:null},code=0,fermaEnrichment={inventory:{total:40,remaining:30,partial:false},run:null})=>{job.stream("stdout",JSON.stringify({processes:code===0?data:null,operationResults,fermaEnrichment}));job.finish(code)};
const Image={fromSymbol:name=>({name})};
function readableRows(){for(const r of item.rows.filter(r=>r.title!=="-"&&r.title!=="Refresh services")){assert.ok(r.disabled!==true);assert.equal(r.fn,undefined);assert.equal(r.menu,undefined);}}
let panelModel,updates=0;const panel={bind(target,menu,model){assert.equal(target,item);panelModel=model;return false;},update(target){assert.equal(target,item);updates++;}};
start(hs,Image,panel,(data,fresh)=>fresh?[{title:"Fixture extension",rows:[]}]:[]);assert.equal(commands.length,1);assert.equal(item.title,"—");assert.equal(item.icon.name,"questionmark.circle");readableRows();assert.equal(item.rows.at(-1).disabled,true);
answer(jobs[0],rows);assert.equal(item.title,"3/3");assert.equal(item.icon.name,"server.rack");assert.equal(item.icon.template,true);assert.equal(item.titleColor,null);readableRows();assert.equal(item.rows.at(-1).disabled,false);
assert.equal(updates,1);assert.equal(panelModel().summary.length,0);assert.equal(panelModel().headerMemory,"3 MB");assert.ok(panelModel().footer.includes("PM2 3/3 ready · 0.0% CPU"));assert.ok(!panelModel().footer.includes("3 MB"));assert.equal(panelModel().sections[0].title,"Fixture extension");assert.equal(panelModel().sections.length,1);assert.equal(panelModel().layout,"services");
for(const row of rows)assert.ok(item.rows.some(r=>r.title.includes(row.name)&&r.title.includes("1 MB")&&r.title.includes("0%")&&r.title.includes("↻ 1")&&!r.menu));
assert.ok(commands[0].includes("getMonitorData"));assert.ok(!commands[0].includes("pm2 jlist"));
ticks[0]();ticks[0]();assert.equal(jobs.length,2);
answer(jobs[1],[rows[0],{...rows[1],pm2_env:{status:"stopped"}},rows[2]]);assert.equal(item.title,"2/3");assert.equal(item.icon.name,"exclamationmark.triangle");assert.ok(item.rows[1].title.startsWith("! stopped  telegram-mcp"));assert.equal(panelModel().state.tone,"warning");assert.equal(panelModel().sections.length,1);
ticks[0]();timeouts[2]();assert.equal(item.title,"—");assert.equal(jobs[2].killed,true);assert.ok(item.rows.some(r=>r.title.includes("stale")));readableRows();assert.equal(panelModel().state.label,"Stale");assert.equal(panelModel().headerMemory,"—");
answer(jobs[2],rows);assert.equal(item.title,"—");
ticks[0]();answer(jobs[3],[]);assert.equal(panelModel().headerMemory,"0 MB");assert.equal(item.title,"0/0");assert.equal(item.icon.name,"minus.circle");assert.ok(item.rows.some(r=>r.title==="No registered services"));readableRows();
ticks[0]();jobs[4].finish(45);assert.equal(item.title,"—");assert.equal(item.icon.name,"questionmark.circle");
const fallback={...hs,menubar:{create:()=>item}};start(fallback,{fromSymbol:()=>null});answer(jobs[5],rows);assert.equal(item.title,"PM2 3/3");assert.equal(item.icon,null);
function helper({version="7.0.4",socket=true,error=false,uid=501,hook=false,hookArgs=["/pkg/bin/pm2","start","/fixture/Projects/harness-settings/configs/ecosystem.config.cjs"],env={},data=rows}={}){
    let exit,output,method,endpoint,imports=[],calls=[];
    const home="/fixture",pmhome=hook?"/fixture/custom":"/fixture/.pm2";
    const path={join:(...p)=>p.join("/"),dirname:p=>p.slice(0,p.lastIndexOf("/")),basename:p=>p.split("/").pop(),isAbsolute:p=>p.startsWith("/")};
    const fs={existsSync:p=>p.endsWith(".plist")?hook:true,statSync:()=>({isSocket:()=>socket}),realpathSync:()=>"/pkg/bin/pm2",readFileSync:p=>p.endsWith("pm2.pid")?"123":JSON.stringify({name:"pm2",version})};
    const proc={env,getuid:()=>501,exit:c=>{exit=c},stdout:{write:(s,cb)=>{output=s;cb()}}};
    const req={events:{},once(n,fn){this.events[n]=fn},connect(p){endpoint=p;this.events.connect()}};
    const load=n=>{imports.push(n);if(n==="node:fs")return fs;if(n==="node:os")return {homedir:()=>home,userInfo:()=>({username:"fixture"})};if(n==="node:path")return path;
        if(n==="node:child_process")return {execFileSync:(bin,args)=>{calls.push([bin,args]);if(bin==="/usr/bin/plutil")return JSON.stringify({Label:"com.PM2",ProgramArguments:hookArgs,EnvironmentVariables:{PM2_HOME:pmhome}});return bin==="/usr/bin/which"?"/pkg/bin/pm2":uid+" PM2 v7.0.4: God Daemon"}};
        if(n.endsWith("/pm2-axon"))return {socket:()=>req};
        if(n.endsWith("/pm2-axon-rpc"))return {Client:function(){this.call=(m,args,cb)=>{method=m;cb(error?Error("down"):null,data)}}};throw Error(n);
    };
    start.queryPM2(proc,load,()=>{});
    return {exit,output,method,endpoint,imports,calls};
}
let result=helper();assert.equal(result.exit,0);assert.equal(result.method,"getMonitorData");assert.equal(result.endpoint,"/fixture/.pm2/rpc.sock");
assert.ok(!result.output.includes("PRIVATE"));assert.equal(JSON.parse(result.output).processes.length,3);
assert.ok(result.calls.every(([bin])=>["/usr/bin/which","/bin/ps","varc"].includes(bin)));
result=helper({hook:true});assert.equal(result.exit,0);assert.equal(result.endpoint,"/fixture/custom/rpc.sock");
for(const hookArgs of [["/bin/sh","-c","/pkg/bin/pm2 resurrect"],["/pkg/bin/pm2","start","/another.config.cjs"],undefined,[]]){
    const observed=helper({hook:true,hookArgs});assert.equal(observed.exit,0);assert.equal(observed.endpoint,"/fixture/custom/rpc.sock");assert.equal(observed.method,"getMonitorData");
}
assert.equal(helper({hook:true,env:{PM2_HOME:"/different"}}).exit,43);
assert.equal(helper({version:"8.0.0"}).exit,45);assert.equal(helper({socket:false}).exit,42);assert.equal(helper({uid:502}).exit,43);assert.equal(helper({error:true}).exit,44);
console.log("PM2 live menu checks PASS");

let run=0,menuFn;const fallbackPanel={bind(target,menu){menuFn=menu;return false;},update(){}};start(hs,Image,fallbackPanel,()=>[{rows:[{action:{kind:"run",label:"Run import",run(){run++;}}},{action:{kind:"run",label:"Run enrich",reason:"Already running"}}]}]);const manualRows=menuFn().filter(r=>r.title.startsWith("▶"));assert.equal(manualRows.length,2);assert.equal(manualRows[1].disabled,true);manualRows[0].fn();assert.equal(run,1);

const idleProcess={name:"local-backup",pm2_env:{status:"stopped",restart_time:0,cronConfigured:true,exit_code:0},monit:{cpu:0,memory:0}};
const {projectLocalBackup:projectFixtureLocalBackup}=require("../modules/local-backup-status/index.js");
const at=1700000000000;
const healthyReceipt={status:"complete",startedAt:at-2000,finishedAt:at-1000,complete:1,total:1};
let idleObservation={receipt:healthyReceipt,lock:false},appRows=[];
const thirteenOnline=[...rows,...Array.from({length:10},(_,i)=>({...rows[0],name:"fixture-"+i}))];
let readyModel;
const idlePanel={bind(target,menu,model){readyModel=model;return false;},update(){}};
start(hs,Image,idlePanel,(data,fresh)=>[projectFixtureLocalBackup(idleObservation,data,fresh,at),{rows:appRows}]);
answer(jobs.at(-1),[...thirteenOnline,idleProcess]);
assert.equal(item.title,"14/14");assert.equal(item.icon.name,"server.rack");
assert.equal(readyModel().state.label,"No alerts");assert.ok(readyModel().footer.includes("PM2 14/14 ready"));
assert.match(item.tooltip,/14\/14 ready/);assert.match(item.rows[0].title,/14\/14 ready/);
assert.ok(item.rows.some(r=>r.title.startsWith("✓ idle  local-backup")));
appRows=[{tone:"warning",value:"Review"}];
ticks.at(-1)();answer(jobs.at(-1),[...thirteenOnline,idleProcess]);
assert.equal(item.title,"14/14");assert.equal(item.icon.name,"exclamationmark.triangle");assert.equal(readyModel().state.label,"Attention");
appRows=[];
for(const [observation,worker] of [
 [{receipt:healthyReceipt,lock:false},{...idleProcess,pm2_env:{...idleProcess.pm2_env,exit_code:1}}],
 [{receipt:healthyReceipt,lock:false},{...idleProcess,pm2_env:{...idleProcess.pm2_env,status:"errored"}}],
 [{receipt:{...healthyReceipt,status:"partial"},lock:false},idleProcess],
 [{receipt:{...healthyReceipt,finishedAt:at-37*3600000},lock:false},idleProcess],
 [{receipt:healthyReceipt,lock:null},idleProcess],
 [{receipt:null,lock:false},idleProcess]
]){
 idleObservation=observation;ticks.at(-1)();answer(jobs.at(-1),[...thirteenOnline,worker]);
 assert.equal(item.title,"13/14");assert.match(readyModel().footer,/13\/14 ready/);
 assert.equal(readyModel().state.label,"Attention");assert.equal(item.icon.name,"exclamationmark.triangle");
 assert.ok(!item.rows.some(r=>r.title.startsWith("✓ idle  local-backup")));
}
idleObservation={receipt:healthyReceipt,lock:false};
ticks.at(-1)();answer(jobs.at(-1),thirteenOnline);
assert.equal(item.title,"13/13");assert.equal(readyModel().state.label,"Attention");
ticks.at(-1)();timeouts.at(-1)();
assert.equal(item.title,"—");assert.equal(readyModel().state.label,"Stale");assert.ok(!readyModel().footer.includes(" ready"));
console.log("Finite job idle presentation PASS");

const diagnostic=helper({data:[{name:"local-backup",pm2_env:{status:"stopped",exit_code:0,cron_restart:"0 3 * * *",pm_out_log_path:"/fixture/.pm2/logs/local-backup-out.log",pm_err_log_path:"/fixture/.pm2/logs/local-backup-error.log",env:{SECRET:"private"}},monit:{cpu:0,memory:0}},{...rows[0],pm2_env:{...rows[0].pm2_env,pm_out_log_path:"/private/other.log"}}]});
assert.equal(diagnostic.exit,0);const observed=JSON.parse(diagnostic.output).processes;assert.deepEqual(observed[0].pm2_env.reportLogs,{home:"/fixture/.pm2",stdout:"/fixture/.pm2/logs/local-backup-out.log",stderr:"/fixture/.pm2/logs/local-backup-error.log"});assert.equal(observed[1].pm2_env.reportLogs,undefined);assert.ok(!diagnostic.output.includes("SECRET"));assert.ok(!diagnostic.output.includes("/private/other.log"));

let blockedModel;const blockedPanel={bind(target,menu,model){blockedModel=model;return false;},update(){}};
start(hs,Image,blockedPanel,()=>[{title:"Backup",headingStatus:"1/1",rows:[{label:"GitHub → GitLab",tone:"critical",value:"Blocked"}]}]);answer(jobs.at(-1),rows);
assert.equal(blockedModel().state.label,"Attention");assert.equal(item.icon.name,"exclamationmark.triangle");assert.equal(blockedModel().sections[0].headingStatus,undefined);

 // Product composition: receipts, scheduler availability and idle finite jobs in one snapshot.
const {groups:genericGroups,projectSections}=require("../modules/service-sections.js");
const {projectJobs,parseJobCatalog,fermaGroup}=require("../modules/ferma-jobs.js");
const observedJobs=parseJobCatalog(JSON.stringify({import:{command:"import",cadence:"hourly",period:"30d",manualStart:true},enrich:{command:"enrich",cadence:"manual",manualStart:true},publish:{command:"snapshot",cadence:"hourly",period:"30d",manualStart:true}}));
const groups=[fermaGroup(observedJobs),...genericGroups];
const {projectBackup}=require("../modules/backup-job.js");
const {projectLocalBackup}=require("../modules/local-backup-status/index.js");
const {createJobActions}=require("../modules/job-actions.js");
const {projectDataPipes}=require("../modules/data-pipes-status/index.js");
const fixtureAt=1700000000000;
const job=(id,status,counts,reason=null)=>({version:1,job:id,status,counts,reason,updatedAt:fixtureAt,finishedAt:fixtureAt-1000,nextAt:id==="enrich"?null:fixtureAt+60000,intervalMinutes:id==="enrich"?null:60,manualToken:"1234567890abcdef"});
const fermaReceipts={import:job("import","complete",{completed:8,expected:8,commits:40}),enrich:job("enrich","waiting",{ready:10,pending:30}),publish:job("publish","complete",{},"snapshot_published")};
let backupState="blocked",publisherReady=false,productModel;
const project=(data,fresh,refresh,sampledAt,operationResults,fermaEnrichment)=>{
 const actions=createJobActions({},()=>{},{resolveFermaJob:id=>observedJobs.find(j=>j.id===id),...(publisherReady?{publisher:{},createVarcSeed:()=>{}}:{})});
 return projectSections(data,fresh,{
  ferma:(p,k)=>projectJobs(observedJobs,id=>JSON.stringify(fermaReceipts[id]),p,k,fixtureAt,actions.action,null,fermaEnrichment),
  "data-pipes":(p,k)=>projectDataPipes(operationResults,p,k,fixtureAt),
  backup:(p,k)=>projectBackup(kind=>kind==="schedule"?JSON.stringify({...job("varc-backup",backupState,{verified:8},backupState==="blocked"?"credentials_missing":null),startedAt:fixtureAt-2000}):null,p,k,fixtureAt,actions.action),
  "local-backup":(p,k)=>projectLocalBackup({receipt:{status:"complete",startedAt:fixtureAt-10000,finishedAt:fixtureAt-1000,complete:1,total:1},lock:false},p,k,fixtureAt)
 },groups);
};
const productPanel={bind(target,menu,model){productModel=model;return false;},update(){}};
const allProcesses=groups.flatMap(g=>g.services.map(([name])=>name==="local-backup"?idleProcess:{name,pm2_env:{status:"online",restart_time:0,...(name==="data-pipes-wake"?{wakeReceipt:{nextAt:fixtureAt+100000,collect:"accepted",publish:"accepted"}}:{})},monit:{cpu:0,memory:1048576}}));
start(hs,Image,productPanel,project);answer(jobs.at(-1),allProcesses);
let view=productModel();
assert.equal(view.state.label,"Attention");assert.equal(view.sections.flatMap(s=>s.rows).length,12);
assert.ok(view.footer.includes("PM2 10/10 ready"));
assert.equal(view.sections.find(s=>s.id==="backup").rows[0].value,"Blocked");
assert.ok(view.sections.find(s=>s.id==="backup").rows[0].compactDetail.includes("credentials missing"));
assert.equal(view.sections.find(s=>s.id==="ferma").rows.find(r=>r.jobId==="enrich").action.reason,"vArc Publisher unavailable");
assert.equal(view.sections.find(s=>s.id==="data-pipes").rows[0].value,"Run result unavailable");assert.equal(view.sections.find(s=>s.id==="data-pipes").rows[2].value,"Requests accepted");
assert.equal(view.sections.find(s=>s.id==="local-backup").rows[0].value,"Local copy");
backupState="complete";ticks.at(-1)();answer(jobs.at(-1),allProcesses);assert.equal(productModel().state.label,"Attention");
publisherReady=true;ticks.at(-1)();answer(jobs.at(-1),allProcesses);assert.equal(productModel().state.label,"Status unknown");assert.equal(item.icon.name,"questionmark.circle");
const collection={version:1,job:"telegram-collector",observedAt:fixtureAt-1000,status:"reconciled",written:7,failed:0},publication={version:1,job:"knowledge",observedAt:fixtureAt-1000,status:"reconciled",created:2,failed:0};
ticks.at(-1)();answer(jobs.at(-1),allProcesses,{collection,publication});assert.equal(productModel().state.label,"No alerts");assert.equal(item.icon.name,"server.rack");
assert.equal(productModel().sections.find(s=>s.id==="data-pipes").rows[0].jobStatus,"7 messages saved");
ticks.at(-1)();answer(jobs.at(-1),allProcesses.filter(p=>p.name!=="data-pipes-wake"),{collection,publication});assert.equal(productModel().sections.find(s=>s.id==="data-pipes").rows[0].value,"Last OK");assert.equal(productModel().sections.find(s=>s.id==="data-pipes").rows[2].value,"Not registered");
ticks.at(-1)();answer(jobs.at(-1),[],{collection,publication},42);assert.equal(productModel().state.label,"Stale");assert.equal(productModel().sections.find(s=>s.id==="data-pipes").rows[0].value,"Last OK");
console.log("PM2 product composition PASS");

const {readWakeReceipt}=require("../modules/pm2-status.js");
const wakePath="/fixture/.pm2/logs/data-pipes-wake-out.log";
const sample=JSON.stringify({event:"data-pipes-wake",nextAt:"2026-12-15T00:05:00.000Z",receipts:[{type:"telegram.collect.requested",id:"private-id",status:"accepted"},{type:"knowledge.publish.requested",id:"private-id2",status:"unconfirmed"}],private:"sensitive"})+"\n";
function wakeRead(raw=sample,filename=wakePath,overrides={}){
 let opened=0,closed=0,readSize=0;const fs={constants:{O_RDONLY:0,O_NOFOLLOW:1,O_NONBLOCK:2},openSync(){opened++;return 1},fstatSync(){return {size:raw.length,uid:501,isFile:()=>true}},readSync(fd,buf,offset,length,position){readSize=length;buf.text=raw.slice(position,position+length);return length;},closeSync(){closed++},...overrides};
 const path={join:(...a)=>a.join("/"),dirname:p=>p.slice(0,p.lastIndexOf("/")),basename:p=>p.split("/").pop()};
 const receipt=readWakeReceipt({fs,path,uid:501,pmhome:"/fixture/.pm2",filename,allocate:()=>({toString(){return this.text}})});return {receipt,opened,closed,readSize};
}
assert.deepEqual(wakeRead().receipt,{nextAt:Date.parse("2026-12-15T00:05:00.000Z"),collect:"accepted",publish:"unconfirmed"});assert.equal(wakeRead().closed,1);assert.equal(wakeRead(sample,"/private/other.log").opened,0);assert.equal(wakeRead(sample,"/fixture/.pm2/logs/other.log").opened,0);assert.equal(wakeRead(sample.slice(0,-1)).receipt,null);assert.equal(wakeRead(sample+"bad\n").receipt,null);assert.equal(wakeRead("x".repeat(20000)+"\n"+sample).readSize,16384);assert.equal(wakeRead(sample,wakePath,{fstatSync:()=>({size:sample.length,uid:502,isFile:()=>true})}).receipt,null);assert.equal(wakeRead(sample,wakePath,{openSync(){throw Error("symlink")}}).receipt,null);

// Native run progress crosses the PM2 envelope independently of the scheduler.
const enrichInventory={total:11454,remaining:8135,partial:false};
const enrichRun={status:"running",startedAt:fixtureAt-1000,updatedAt:fixtureAt,verified:161,budget:500};
ticks.at(-1)();answer(jobs.at(-1),allProcesses,{collection,publication},0,{inventory:enrichInventory,run:enrichRun});
const enrichRow=productModel().sections.find(s=>s.id==="ferma").rows.find(r=>r.jobId==="enrich");assert.equal(enrichRow.value,"8,135 / 11,454 left");assert.equal(enrichRow.jobStatus,"Running");assert.equal(enrichRow.compactDetail,"161 / 500 verified");assert.equal(enrichRow.action.reason,"Already running");

{
 const path=require("node:path"), home="/fixture",base=path.join(home,".local","share","ferma"),releases=path.join(base,"releases");
 const prefix=path.join(releases,"a".repeat(40)),root=path.join(prefix,"node_modules","ferma"),manifest=path.join(root,"package.json");
 const entry=path.join(root,"package-runtime","modules","audit","index.mjs");
 const fixture={inventory:{total:42,remaining:12,partial:false},run:null};
 let manifestSeen,loaded,mode="valid";
 const load=id=>id==="node:path"?path:id==="node:fs"?{
  realpathSync(input){if(input===path.join(base,"active")){if(mode==="missing")throw Error("ENOENT");return mode==="unsafe"?path.join(home,"Projects","ferma"):prefix;}return input;},
  readFileSync(input){assert.equal(input,manifest);return '{"name":"ferma"}';}
 }:id==="node:module"?{createRequire(input){
  manifestSeen=input;assert.equal(input,manifest);
  const req=resolved=>{loaded=resolved;return {createEnrichmentStatus:()=>()=>fixture};};
  req.resolve=specifier=>{assert.equal(specifier,"ferma/audit");return mode==="outside"?path.join(home,"Projects","ferma","audit.js"):entry;};return req;
 }}:assert.fail("Unexpected module: "+id);
 assert.equal(start.readFermaEnrichment({load,home}),fixture);assert.equal(manifestSeen,manifest);assert.equal(loaded,entry);
 for(const invalid of ["missing","unsafe","outside"]){
  mode=invalid;manifestSeen=loaded=undefined;assert.equal(start.readFermaEnrichment({load,home}),null);assert.equal(loaded,undefined);
  if(invalid!=="outside")assert.equal(manifestSeen,undefined);
 }
}
