const assert=require("node:assert/strict");
const start=require("../modules/pm2-status.js");
const rows=["pm2-logrotate","telegram-mcp","gbrain-serve"].map(name=>({name,pm2_env:{status:"online",restart_time:1,env:{PRIVATE:"fixture"}},monit:{cpu:0,memory:1048576}}));
const commands=[],ticks=[],timeouts=[],jobs=[],item={setTooltip(){},setIcon(icon){this.icon=icon},setMenu(rows){this.rows=rows}};
const hs={menubar:{create:()=>item},timer:{doAfter:(n,fn)=>{assert.equal(n,8);timeouts.push(fn);return {stop(){}}},doEvery:(n,fn)=>{assert.equal(n,30);ticks.push(fn)}},task:{create(bin,args,finish,unused,stream){
    commands.push(args[1]);const job={finish,stream,killed:false};jobs.push(job);
    return {start(){},closeInput(){},kill9(){job.killed=true}};
}}};
const answer=(job,data)=>{job.stream("stdout",JSON.stringify(data));job.finish(0)};
const Image={fromSymbol:name=>({name})};
function readableRows(){for(const r of item.rows.filter(r=>r.title!=="-"&&r.title!=="Refresh services")){assert.ok(r.disabled!==true);assert.equal(r.fn,undefined);assert.equal(r.menu,undefined);}}
let panelModel,updates=0;const panel={bind(target,menu,model){assert.equal(target,item);panelModel=model;return false;},update(target){assert.equal(target,item);updates++;}};
start(hs,Image,panel,(data,fresh)=>fresh?[{title:"Fixture extension",rows:[]}]:[]);assert.equal(commands.length,1);assert.equal(item.title,"—");assert.equal(item.icon.name,"questionmark.circle");readableRows();assert.equal(item.rows.at(-1).disabled,true);
answer(jobs[0],rows);assert.equal(item.title,"3/3");assert.equal(item.icon.name,"server.rack");assert.equal(item.icon.template,true);assert.equal(item.titleColor,null);readableRows();assert.equal(item.rows.at(-1).disabled,false);
assert.equal(updates,1);assert.equal(panelModel().summary.length,0);assert.ok(panelModel().footer.includes("PM2 3/3 online · 3 MB · 0.0% CPU"));assert.equal(panelModel().sections[0].title,"Fixture extension");assert.equal(panelModel().sections.length,1);assert.equal(panelModel().layout,"services");
for(const row of rows)assert.ok(item.rows.some(r=>r.title.includes(row.name)&&r.title.includes("1 MB")&&r.title.includes("0%")&&r.title.includes("↻ 1")&&!r.menu));
assert.ok(commands[0].includes("getMonitorData"));assert.ok(!commands[0].includes("pm2 jlist"));
ticks[0]();ticks[0]();assert.equal(jobs.length,2);
answer(jobs[1],[rows[0],{...rows[1],pm2_env:{status:"stopped"}},rows[2]]);assert.equal(item.title,"2/3");assert.equal(item.icon.name,"exclamationmark.triangle");assert.ok(item.rows[1].title.startsWith("! stopped  telegram-mcp"));assert.equal(panelModel().state.tone,"warning");assert.equal(panelModel().sections.length,1);
ticks[0]();timeouts[2]();assert.equal(item.title,"—");assert.equal(jobs[2].killed,true);assert.ok(item.rows.some(r=>r.title.includes("stale")));readableRows();assert.equal(panelModel().state.label,"Stale");
answer(jobs[2],rows);assert.equal(item.title,"—");
ticks[0]();answer(jobs[3],[]);assert.equal(item.title,"0/0");assert.equal(item.icon.name,"minus.circle");assert.ok(item.rows.some(r=>r.title==="No registered services"));readableRows();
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
assert.ok(!result.output.includes("PRIVATE"));assert.equal(JSON.parse(result.output).length,3);
assert.ok(result.calls.every(([bin])=>["/usr/bin/which","/bin/ps"].includes(bin)));
result=helper({hook:true});assert.equal(result.exit,0);assert.equal(result.endpoint,"/fixture/custom/rpc.sock");
for(const hookArgs of [["/bin/sh","-c","/pkg/bin/pm2 resurrect"],["/pkg/bin/pm2","start","/another.config.cjs"],undefined,[]]){
    const observed=helper({hook:true,hookArgs});assert.equal(observed.exit,0);assert.equal(observed.endpoint,"/fixture/custom/rpc.sock");assert.equal(observed.method,"getMonitorData");
}
assert.equal(helper({hook:true,env:{PM2_HOME:"/different"}}).exit,43);
assert.equal(helper({version:"8.0.0"}).exit,45);assert.equal(helper({socket:false}).exit,42);assert.equal(helper({uid:502}).exit,43);assert.equal(helper({error:true}).exit,44);
console.log("PM2 live menu checks PASS");

let run=0,menuFn;const fallbackPanel={bind(target,menu){menuFn=menu;return false;},update(){}};start(hs,Image,fallbackPanel,()=>[{rows:[{action:{kind:"run",label:"Run import",run(){run++;}}},{action:{kind:"run",label:"Run enrich",reason:"Already running"}}]}]);const manualRows=menuFn().filter(r=>r.title.startsWith("▶"));assert.equal(manualRows.length,2);assert.equal(manualRows[1].disabled,true);manualRows[0].fn();assert.equal(run,1);

const idleProcess={name:"local-backup",pm2_env:{status:"stopped",restart_time:0,cronConfigured:true,exit_code:0},monit:{cpu:0,memory:0}};
let readyModel;
const idlePanel={bind(target,menu,model){readyModel=model;return false;},update(){}};
start(hs,Image,idlePanel,(data,fresh)=>[{rows:[],expectedIdle:fresh&&data.some(p=>p.name==="local-backup"&&p.cronConfigured&&p.exitCode===0)?["local-backup"]:[]}]);
answer(jobs.at(-1),[...rows,idleProcess]);
assert.equal(item.title,"3/4");assert.equal(item.icon.name,"server.rack");
assert.equal(readyModel().state.label,"No alerts");assert.ok(readyModel().footer.includes("PM2 3/4 online"));
assert.ok(item.rows.some(r=>r.title.startsWith("✓ idle  local-backup")));
ticks.at(-1)();answer(jobs.at(-1),[...rows,{...idleProcess,pm2_env:{...idleProcess.pm2_env,exit_code:1}}]);
assert.equal(item.icon.name,"exclamationmark.triangle");assert.equal(readyModel().state.label,"Attention");
console.log("Finite job idle presentation PASS");

const diagnostic=helper({data:[{name:"local-backup",pm2_env:{status:"stopped",exit_code:0,cron_restart:"0 3 * * *",pm_out_log_path:"/fixture/.pm2/logs/local-backup-out.log",pm_err_log_path:"/fixture/.pm2/logs/local-backup-error.log",env:{SECRET:"private"}},monit:{cpu:0,memory:0}},{...rows[0],pm2_env:{...rows[0].pm2_env,pm_out_log_path:"/private/other.log"}}]});
assert.equal(diagnostic.exit,0);const observed=JSON.parse(diagnostic.output);assert.deepEqual(observed[0].pm2_env.reportLogs,{home:"/fixture/.pm2",stdout:"/fixture/.pm2/logs/local-backup-out.log",stderr:"/fixture/.pm2/logs/local-backup-error.log"});assert.equal(observed[1].pm2_env.reportLogs,undefined);assert.ok(!diagnostic.output.includes("SECRET"));assert.ok(!diagnostic.output.includes("/private/other.log"));

let blockedModel;const blockedPanel={bind(target,menu,model){blockedModel=model;return false;},update(){}};
start(hs,Image,blockedPanel,()=>[{title:"Backup",headingStatus:"1/1",rows:[{label:"GitHub → GitLab",tone:"critical",value:"Blocked"}]}]);answer(jobs.at(-1),rows);
assert.equal(blockedModel().state.label,"Attention");assert.equal(item.icon.name,"exclamationmark.triangle");assert.equal(blockedModel().sections[0].headingStatus,undefined);
