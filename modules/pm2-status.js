const {summarizePM2}=require("./desktop-logic.js");
const {serviceState}=require("./service-sections.js");
const {parseOperationIssues,parseEventReceipt,parseVarcOverview,readVarcOverview}=require("./data-pipes-status/index.js");
const {parseEnrichmentStatus}=require("./ferma-jobs.js");

// Read only the existing wake clock's latest complete log record. Never export raw log or IDs.
function readWakeReceipt({fs,path,uid,pmhome,filename,allocate}){
    if(typeof filename!=="string"||path.dirname(filename)!==path.join(pmhome,"logs")||!/^data-pipes-wake-out(?:-\d+)?\.log$/.test(path.basename(filename)))return null;
    let fd;
    try{
        const {O_RDONLY,O_NOFOLLOW,O_NONBLOCK}=fs.constants;
        if(!Number.isInteger(O_NOFOLLOW)||!Number.isInteger(O_NONBLOCK))return null;
        fd=fs.openSync(filename,O_RDONLY|O_NOFOLLOW|O_NONBLOCK);
        const stat=fs.fstatSync(fd);
        if(!stat.isFile()||stat.uid!==uid||!Number.isSafeInteger(stat.size)||stat.size<=0)return null;
        const length=Math.min(stat.size,16384),position=stat.size-length,buffer=allocate(length);
        const bytes=fs.readSync(fd,buffer,0,length,position);
        if(bytes!==length)return null;
        const raw=buffer.toString("utf8",0,bytes);
        if(!raw.endsWith("\n"))return null;
        const lines=raw.trimEnd().split("\n");
        if(position>0&&lines.length<2)return null;
        const r=JSON.parse(lines.at(-1));
        if(r?.event!=="data-pipes-wake"||typeof r.nextAt!=="string"||!Array.isArray(r.receipts)||r.receipts.length!==2)return null;
        const nextAt=Date.parse(r.nextAt);
        if(!Number.isSafeInteger(nextAt)||nextAt<0||nextAt>8640000000000000)return null;
        const status=type=>{const matches=r.receipts.filter(v=>v?.type===type);return matches.length===1&&["accepted","unconfirmed"].includes(matches[0].status)?matches[0].status:null;};
        const collect=status("telegram.collect.requested"),publish=status("knowledge.publish.requested");
        return collect&&publish?{nextAt,collect,publish}:null;
    }catch(_){return null;}finally{if(fd!==undefined)try{fs.closeSync(fd);}catch(_){}}
}

// Owner workspace composition: use the native Ferma public API.
function readFermaEnrichment({load,home}){
 try{
  const path=load("node:path"),{createRequire}=load("node:module"),{realpathSync,readFileSync}=load("node:fs");
  const base=path.join(home,".local","share","ferma");
  const releases=realpathSync(path.join(base,"releases")),prefix=realpathSync(path.join(base,"active"));
  const revision=path.relative(releases,prefix);
  if(!/^[a-f0-9]{40}$/.test(revision)||prefix!==path.join(releases,revision))return null;
  const root=path.join(prefix,"node_modules","ferma"),manifest=path.join(root,"package.json");
  if(realpathSync(root)!==root||realpathSync(manifest)!==manifest||JSON.parse(readFileSync(manifest,"utf8")).name!=="ferma")return null;
  const managed=createRequire(manifest),entry=realpathSync(managed.resolve("ferma/audit"));
  const relative=path.relative(root,entry);
  if(!relative||path.isAbsolute(relative)||relative===".."||relative.startsWith(".."+path.sep))return null;
  const product=managed(entry);
  return product.createEnrichmentStatus()();
 }catch(_){return null;}
}
// Executed in a short-lived Node process, using the installed PM2 transport only.
// Never import PM2's CLI, Client constructor or daemon startup path.
function queryPM2(proc,load,delay,observeWake=readWakeReceipt,observeOps=()=>({collection:null,publication:null}),parseReceipt=parseEventReceipt,observeFerma=readFermaEnrichment,parseFerma=parseEnrichmentStatus,observeVarc=readVarcOverview,parseVarc=parseVarcOverview){
    let settled=false,operationResults={collection:null,publication:null},fermaEnrichment={inventory:null,run:null},varcOverview={runtime:null,collector:null};
    const finish=(code,rows)=>{
        if(settled)return;settled=true;
        proc.stdout.write(JSON.stringify({processes:code===0?rows:null,operationResults,fermaEnrichment,varcOverview}),()=>proc.exit(code));
    };
    delay(()=>finish(44),5000);
    try{
        const fs=load("node:fs"),os=load("node:os"),path=load("node:path"),cp=load("node:child_process");
        const read=(bin,args)=>cp.execFileSync(bin,args,{encoding:"utf8",timeout:1500,maxBuffer:262144}).trim();
        const home=os.homedir(),user=os.userInfo().username;
        operationResults=observeOps({home,env:proc.env},parseReceipt);
        fermaEnrichment=parseFerma(observeFerma({load,home}));
        varcOverview=observeVarc({load,home,env:proc.env},parseVarc);
        let pmhome=proc.env.PM2_HOME||path.join(home,".pm2");
        // Read the native daemon home independently of how launchd starts PM2.
        const plist=path.join(home,"Library/LaunchAgents","pm2."+user+".plist");
        if(fs.existsSync(plist)){
            const p=JSON.parse(read("/usr/bin/plutil",["-convert","json","-o","-",plist]));
            const h=p.EnvironmentVariables?.PM2_HOME;
            if(!["com.PM2","pm2."+user].includes(p.Label)||typeof h!=="string"||!path.isAbsolute(h)||(proc.env.PM2_HOME&&proc.env.PM2_HOME!==h))return finish(43);
            pmhome=h;
        }
        const bin=read("/usr/bin/which",["pm2"]);
        if(!path.isAbsolute(bin)||path.basename(bin)!=="pm2")return finish(43);
        const socket=path.join(pmhome,"rpc.sock"),pidfile=path.join(pmhome,"pm2.pid");
        if(!fs.existsSync(socket)||!fs.existsSync(pidfile)||!fs.statSync(socket).isSocket())return finish(42);
        const pid=fs.readFileSync(pidfile,"utf8").trim();
        if(!/^[1-9]\d*$/.test(pid)||!Number.isSafeInteger(Number(pid)))return finish(43);
        const identity=read("/bin/ps",["-p",pid,"-o","uid=","-o","command="]);
        const match=/^(\d+)\s+PM2\b.*God Daemon\b/.exec(identity);
        if(!match||Number(match[1])!==proc.getuid())return finish(43);
        const root=path.dirname(path.dirname(fs.realpathSync(bin)));
        if(!path.isAbsolute(root))return finish(43);
        const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
        if(pkg.name!=="pm2"||pkg.version!=="7.0.4")return finish(45);
        const axon=load(path.join(root,"modules/pm2-axon")),rpc=load(path.join(root,"modules/pm2-axon-rpc"));
        const req=axon.socket("req"),client=new rpc.Client(req);
        req.once("error",()=>finish(44));
        req.once("connect",()=>{
            client.call("getMonitorData",{},(error,rows)=>{
                if(error||!Array.isArray(rows)||rows.length>1000)return finish(44);
                try{
                    const number=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0?x:null;
                    const logPath=x=>typeof x==="string"&&path.isAbsolute(x)&&x.length<=1024?x:null;
                    const projected=rows.map(p=>{
                        if(typeof p?.name!=="string"||typeof p.pm2_env?.status!=="string")throw Error("invalid row");
                        return {name:p.name.replace(/[\r\n\t]/g," ").slice(0,100),pm2_env:{status:p.pm2_env.status.replace(/[^a-z_-]/gi,"").slice(0,24)||"unknown",restart_time:number(p.pm2_env.restart_time),cronConfigured:typeof p.pm2_env.cron_restart==="string"&&p.pm2_env.cron_restart.length>0&&p.pm2_env.cron_restart!=="0",exit_code:Number.isInteger(p.pm2_env.exit_code)?p.pm2_env.exit_code:null,...(p.name==="data-pipes-wake"&&p.pm2_env.status==="online"?{wakeReceipt:observeWake({fs,path,uid:proc.getuid(),pmhome,filename:p.pm2_env.pm_out_log_path,allocate:length=>Buffer.alloc(length)})}:{}),...(p.name==="local-backup"?{reportLogs:{home:logPath(pmhome),stdout:logPath(p.pm2_env.pm_out_log_path),stderr:logPath(p.pm2_env.pm_err_log_path)}}:{})},monit:{cpu:number(p.monit?.cpu),memory:number(p.monit?.memory)}};
                    });
                    finish(0,projected);
                }catch(_){finish(44);}
            });
        });
        req.connect(socket);
    }catch(_){finish(43);}
}
const shellQuote=s=>"'"+s.replace(/'/g,"'\\''")+"'";
function buildCommand(opsSource){
    // Module loading is confined to the existing native Node process.
    const setup="const unavailable=reason=>()=>({collection:null,publication:null,issues:{collection:reason,publication:reason}});let observeOps=unavailable(\"reader_missing\");"+
      (typeof opsSource==="string"&&opsSource.length>0?
       "try{const m={exports:{}};(function(module,exports,require){"+opsSource+"\n})(m,m.exports,require);if(typeof m.exports.readOperationResults!==\"function\")throw Error();observeOps=m.exports.readOperationResults;}catch(_){observeOps=unavailable(\"reader_unavailable\");};":"");
    return 'export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; exec node -e '+shellQuote(setup+"("+queryPM2.toString()+")(process,require,setTimeout,("+readWakeReceipt.toString()+"),observeOps,("+parseEventReceipt.toString()+"),("+readFermaEnrichment.toString()+"),("+parseEnrichmentStatus.toString()+"),("+readVarcOverview.toString()+"),("+parseVarcOverview.toString()+"))");
}

function decodePM2Sample(raw){
 const value=JSON.parse(raw);
 if(!value||typeof value!=="object"||Array.isArray(value)||!(value.processes===null||Array.isArray(value.processes))||!value.operationResults||typeof value.operationResults!=="object")throw Error("Invalid PM2 sample");
 return {processes:value.processes===null?null:summarizePM2(JSON.stringify(value.processes)),operationResults:{collection:parseEventReceipt(JSON.stringify(value.operationResults.collection),"telegram-collector"),publication:parseEventReceipt(JSON.stringify(value.operationResults.publication),"knowledge"),...(value.operationResults.issues?{issues:parseOperationIssues(value.operationResults.issues)}:{})},fermaEnrichment:parseEnrichmentStatus(value.fermaEnrichment),varcOverview:parseVarcOverview(value.varcOverview)};
}

module.exports=function startPM2(hs, Image=typeof HSImage!=="undefined"?HSImage:null, panel=null, sections=null, allocated=null){
    const item=allocated || hs.menubar.create(false);
    let opsSource;try{opsSource=require("./pm2-ops.generated.js");}catch(_){console.error("[PM2] Operation results bundle unavailable; run build:pm2");}
    const command=buildCommand(opsSource);
    let status="Loading",active=null,processes=null,fresh=false,sampledAt=null,nativeRows=[],operationResults={collection:null,publication:null},fermaEnrichment={inventory:null,run:null},varcOverview={runtime:null,collector:null};
    let panelBound=false;
    const icons=new Map();
    let appliedIcon;
    function symbol(name){
        if(icons.has(name))return icons.get(name);
        let image=null;
        try{image=Image?.fromSymbol(name)||null;if(image)image.template=true;}catch(_){image=null;}
        icons.set(name,image);
        return image;
    }
    function sectionModels(){return typeof sections==="function"?sections(processes||[],fresh,()=>panel?.update?.(item),sampledAt?.getTime()??null,operationResults,fermaEnrichment,varcOverview):[];}
    function render(){
        const {idle,icon:kind,state}=serviceState(processes||[],fresh,processes!==null,sectionModels());
        const online=fresh?processes.filter(p=>p.status==="online").length:null;
        const total=fresh?processes.length:null;
        const image=symbol(kind);
        if(appliedIcon!==image){item.setIcon(image);appliedIcon=image;}
        item.title=(image?"":"PM2 ")+(fresh?online+"/"+total:"—");
        item.titleColor=null;
        item.setTooltip("PM2 · "+state.label+" · "+status);
        const rows=[{title:fresh?"PM2  ·  "+online+"/"+total+" online":"PM2  ·  "+status}];
        if(processes!==null){
            if(!fresh)rows.push({title:"Last successful snapshot · stale"});
            if(processes.length===0)rows.push({title:"No registered services"});
            const ordered=[...processes].sort((a,b)=>Number(a.status==="online")-Number(b.status==="online")||a.name.localeCompare(b.name));
            for(const p of ordered){
                const cpu=p.cpu===null?"—":p.cpu+"%";
                const ram=p.memory===null?"—":Math.round(p.memory/1048576)+" MB";
                const state=p.status==="online"?"✓":idle.has(p.name)?"✓ idle":"! "+p.status;
                rows.push({title:state+"  "+p.name+"  ·  "+ram+"  ·  "+cpu+"  ·  ↻ "+(p.restarts??"—")});
            }
        }
        rows.push({title:"-"},{title:"Refresh services",disabled:!!active,fn:refresh});
        nativeRows=rows;
        if(!panelBound)item.setMenu(nativeMenu());
    }
    function nativeMenu(){
        const extra=sectionModels();
        const jobs=extra.flatMap(s=>(s.rows||[]).flatMap(r=>[r.action,r.copyAction].filter(a=>a?.kind==="run"||a?.kind==="copy")).map(a=>{
            const enabled=typeof a.run==="function";
            return {title:(a.kind==="copy"?"⧉ ":"▶ ")+a.label+(enabled?"":" · "+(a.reason||"Unavailable")),disabled:!enabled,...(enabled?{fn:()=>{a.run();}}:{})};
        }));
        return jobs.length?[...nativeRows,{title:"-"},...jobs]:nativeRows;
    }
    function panelModel(){
        const data=processes||[],known=processes!==null;
        const online=data.filter(p=>p.status==="online").length;
        const sum=key=>known&&data.every(p=>Number.isFinite(p[key]))?data.reduce((n,p)=>n+p[key],0):null;
        const ram=sum("memory"),cpu=sum("cpu");
        const sorted=[...data].sort((a,b)=>Number(a.status==="online")-Number(b.status==="online")||(b.memory??-1)-(a.memory??-1)||a.name.localeCompare(b.name));
        const max=Math.max(0,...data.map(p=>p.memory??0));
        const extra=sectionModels(),{state}=serviceState(data,fresh,known,extra);
        return {title:"PM2",headerMemory:fresh&&ram!==null?Math.round(ram/1048576)+" MB":"—",state,height:Math.min(720,180+(extra.length?extra.reduce((n,s)=>n+34+(s.rows||[]).length*60,0):Math.min(data.length,8)*45)),
            summary:[],
            layout:"services",sections:typeof sections==="function"?extra.map(s=>({...s,headingStatus:undefined})):[{title:"PM2 processes",note:known?(data.length>8?"Top 8; full list in right-click menu · ":"")+"Bars relative to largest reported footprint":"No snapshot available",
                rows:sorted.slice(0,8).map(p=>({label:p.name,value:p.memory===null?"—":Math.round(p.memory/1048576)+" MB",ratio:max>0&&p.memory!==null?p.memory/max:null,tone:!fresh?"unknown":p.status==="online"?"normal":"warning",detail:p.status+" · CPU "+(p.cpu===null?"—":p.cpu+"%")+" · Restarts "+(p.restarts??"—")}))}],
            footer:[fresh?"PM2 "+online+"/"+data.length+" online":"PM2 unknown",fresh&&cpu!==null?cpu.toFixed(1)+"% CPU":null,sampledAt?"Sample "+sampledAt.toLocaleTimeString():"No successful sample","Right-click: processes"].filter(Boolean).join(" · ")};
    }
    function refresh(){
        if(active)return;
        let output="",overflow=false,timer=null,task=null,settled=false;
        const finish=code=>{
            if(settled)return;settled=true;
            if(timer)timer.stop();
            active=null;
            try{
                if(overflow)throw Error("Too much output");
                if(code===0){
                    const sample=decodePM2Sample(output);if(sample.processes===null)throw Error("Invalid PM2 response");
                    processes=sample.processes;operationResults=sample.operationResults;fermaEnrichment=sample.fermaEnrichment;varcOverview=sample.varcOverview;fresh=true;sampledAt=new Date();
                    status="PM2 services · "+processes.filter(p=>p.status==="online").length+"/"+processes.length+" online";
                }else{
                    try{const sample=decodePM2Sample(output);operationResults=sample.operationResults;fermaEnrichment=sample.fermaEnrichment;varcOverview=sample.varcOverview;}catch(_){fermaEnrichment={inventory:null,run:null};varcOverview={runtime:null,collector:null};}
                    fresh=false;
                    status=code===42?"PM2 socket or PID unavailable":code===45?"Unsupported PM2 transport version":code===44?"PM2 RPC unavailable":"PM2 observation unavailable";
                }
            }catch(_){fresh=false;fermaEnrichment={inventory:null,run:null};varcOverview={runtime:null,collector:null};status="PM2 response unavailable";}
            output="";render();panel?.update?.(item);
        };
        try{
            task=hs.task.create("/bin/sh",["-c",command],finish,null,(stream,data)=>{
                if(settled||stream!=="stdout"||overflow)return;
                if(output.length+data.length>1000000){overflow=true;output="";return;}
                output+=data;
            });
            active=task;timer=hs.timer.doAfter(8,()=>{if(active===task){finish(44);try{task.kill9();}catch(_){}}});
            task.start();task.closeInput();render();
        }catch(_){finish(43);}
    }
    panelBound=panel?.bind?.(item,nativeMenu,panelModel)===true;
    render();refresh();hs.timer.doEvery(30,refresh);
    if(panelBound)hs.timer.doEvery(2,()=>panel.update(item));
    console.log("[PM2] READY");
};
module.exports.queryPM2=queryPM2;
module.exports.readWakeReceipt=readWakeReceipt;
module.exports.readFermaEnrichment=readFermaEnrichment;
module.exports.buildCommand=buildCommand;
module.exports.decodePM2Sample=decodePM2Sample;
