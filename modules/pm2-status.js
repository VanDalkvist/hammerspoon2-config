const {summarizePM2}=require("./desktop-logic.js");

// Executed in a short-lived Node process, using the installed PM2 transport only.
// Never import PM2's CLI, Client constructor or daemon startup path.
function queryPM2(proc,load,delay){
    let settled=false;
    const finish=(code,rows)=>{
        if(settled)return;settled=true;
        if(code!==0){proc.exit(code);return;}
        proc.stdout.write(JSON.stringify(rows),()=>proc.exit(0));
    };
    delay(()=>finish(44),5000);
    try{
        const fs=load("node:fs"),os=load("node:os"),path=load("node:path"),cp=load("node:child_process");
        const read=(bin,args)=>cp.execFileSync(bin,args,{encoding:"utf8",timeout:1500,maxBuffer:262144}).trim();
        const home=os.homedir(),user=os.userInfo().username;
        let pmhome=proc.env.PM2_HOME||path.join(home,".pm2"),bin=null;
        const plist=path.join(home,"Library/LaunchAgents","pm2."+user+".plist");
        if(fs.existsSync(plist)){
            const p=JSON.parse(read("/usr/bin/plutil",["-convert","json","-o","-",plist]));
            const a=p.ProgramArguments, h=p.EnvironmentVariables?.PM2_HOME;
            const m=Array.isArray(a)&&a.length===3&&a[0]==="/bin/sh"&&a[1]==="-c"&&/^(?:"(\/[^"\r\n]+)"|'(\/[^'\r\n]+)'|(\/[A-Za-z0-9_./@+-]+))\s+resurrect\s*$/.exec(a[2]);
            if(!["com.PM2","pm2."+user].includes(p.Label)||!m||typeof h!=="string"||!path.isAbsolute(h)||(proc.env.PM2_HOME&&proc.env.PM2_HOME!==h))return finish(43);
            bin=m[1]||m[2]||m[3];pmhome=h;
            if(path.basename(bin)!=="pm2")return finish(43);
        }else bin=read("/usr/bin/which",["pm2"]);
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
                    const projected=rows.map(p=>{
                        if(typeof p?.name!=="string"||typeof p.pm2_env?.status!=="string")throw Error("invalid row");
                        return {name:p.name.replace(/[\r\n\t]/g," ").slice(0,100),pm2_env:{status:p.pm2_env.status.replace(/[^a-z_-]/gi,"").slice(0,24)||"unknown",restart_time:number(p.pm2_env.restart_time)},monit:{cpu:number(p.monit?.cpu),memory:number(p.monit?.memory)}};
                    });
                    finish(0,projected);
                }catch(_){finish(44);}
            });
        });
        req.connect(socket);
    }catch(_){finish(43);}
}
const shellQuote=s=>"'"+s.replace(/'/g,"'\\''")+"'";
const command='export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; exec node -e '+shellQuote("("+queryPM2.toString()+")(process,require,setTimeout)");

module.exports=function startPM2(hs, Image=typeof HSImage!=="undefined"?HSImage:null){
    const item=hs.menubar.create(false);
    let status="Loading",active=null,processes=null,fresh=false;
    const icons=new Map();
    let appliedIcon;
    function symbol(name){
        if(icons.has(name))return icons.get(name);
        let image=null;
        try{image=Image?.fromSymbol(name)||null;if(image)image.template=true;}catch(_){image=null;}
        icons.set(name,image);
        return image;
    }
    function render(){
        const online=fresh?processes.filter(p=>p.status==="online").length:null;
        const total=fresh?processes.length:null;
        const kind=!fresh?"questionmark.circle":total===0?"minus.circle":online<total?"exclamationmark.triangle":"server.rack";
        const image=symbol(kind);
        if(appliedIcon!==image){item.setIcon(image);appliedIcon=image;}
        item.title=(image?"":"PM2 ")+(fresh?online+"/"+total:"—");
        item.titleColor=null;
        item.setTooltip("PM2 · "+status);
        const rows=[{title:fresh?"PM2  ·  "+online+"/"+total+" online":"PM2  ·  "+status,disabled:true}];
        if(processes!==null){
            if(!fresh)rows.push({title:"Last successful snapshot · stale",disabled:true});
            if(processes.length===0)rows.push({title:"No registered services",disabled:true});
            const ordered=[...processes].sort((a,b)=>Number(a.status==="online")-Number(b.status==="online")||a.name.localeCompare(b.name));
            for(const p of ordered){
                const cpu=p.cpu===null?"—":p.cpu+"%";
                const ram=p.memory===null?"—":Math.round(p.memory/1048576)+" MB";
                const state=p.status==="online"?"✓":"! "+p.status;
                rows.push({title:state+"  "+p.name+"  ·  "+ram+"  ·  "+cpu+"  ·  ↻ "+(p.restarts??"—"),disabled:true});
            }
        }
        rows.push({title:"-"},{title:"Refresh services",disabled:!!active,fn:refresh});
        item.setMenu(rows);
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
                    processes=summarizePM2(output);fresh=true;
                    status="PM2 services · "+processes.filter(p=>p.status==="online").length+"/"+processes.length+" online";
                }else{
                    fresh=false;
                    status=code===42?"PM2 socket or PID unavailable":code===45?"Unsupported PM2 transport version":code===44?"PM2 RPC unavailable":"PM2 observation unavailable";
                }
            }catch(_){fresh=false;status="PM2 response unavailable";}
            output="";render();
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
    render();refresh();hs.timer.doEvery(30,refresh);
    console.log("[PM2] READY");
};
module.exports.queryPM2=queryPM2;
