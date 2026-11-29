const {summarizePM2}=require("./desktop-logic.js");

// Periodic observation is OS-only. Native PM2 queries are explicit user actions.
const probe='home="${PM2_HOME:-$HOME/.pm2}"; [ -S "$home/rpc.sock" ] && [ -r "$home/pm2.pid" ] || exit 42; pid=$(/bin/cat "$home/pm2.pid"); case "$pid" in ""|*[!0-9]*) exit 43;; esac; [ "$pid" -gt 0 ] 2>/dev/null || exit 43; uid=$(/usr/bin/id -u); identity=$(/bin/ps -p "$pid" -o uid= -o command=) || exit 43; printf "%s\\n" "$identity" | /usr/bin/awk -v u="$uid" \'$1 == u && $2 == "PM2" && /God Daemon/ {ok=1} END {exit !ok}\' || exit 43; /bin/ps -ax -o ppid=,uid= | /usr/bin/awk -v p="$pid" -v u="$uid" \'$1 == p && $2 == u {n++} END {print n+0}\'';
const detail=probe.split("; /bin/ps -ax")[0]+'; export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"; command -v pm2 >/dev/null 2>&1 || exit 41; exec pm2 jlist';

module.exports=function startPM2(hs){
    const item=hs.menubar.create(false);
    let count=null,status="Loading",active=null,processes=null;
    function render(){
        item.title=count===null?"PM2 ?":"PM2 "+count;
        item.setTooltip("PM2 · "+status);
        const rows=[{title:status,disabled:true}];
        if(processes!==null){
            rows.push({title:"Last explicit PM2 query",disabled:true});
            for(const p of processes){
                const cpu=p.cpu===null?"—":p.cpu+"%";
                const ram=p.memory===null?"—":Math.round(p.memory/1048576)+" MB";
                rows.push({title:p.name+" · "+p.status,menu:[{title:"CPU "+cpu+" · RAM "+ram,disabled:true},{title:"Restarts: "+(p.restarts??"—"),disabled:true}]});
            }
        }
        rows.push({title:"-"},{title:"Refresh observation",disabled:!!active,fn:()=>refresh(false)},{title:"Query PM2 details (may start daemon)",disabled:!!active||count===null,fn:()=>refresh(true)});
        item.setMenu(rows);
    }
    function refresh(explicit){
        if(active)return;
        let output="",overflow=false,timer=null,task=null;
        const finish=code=>{
            if(timer)timer.stop();
            active=null;
            try{
                if(overflow)throw Error("Too much output");
                if(code===42){status="PM2 socket or PID unavailable";count=null;processes=null;}
                else if(code!==0){status="PM2 observation unavailable";count=null;processes=null;}
                else if(explicit){processes=summarizePM2(output);}
                else {
                    if(!/^\d+$/.test(output.trim()))throw Error("Invalid process count");
                    count=Number(output.trim());status="Observed child processes · "+count+" (not readiness)";
                    // Detailed sample is deliberately labelled historical.
                }
            }catch(_){status="PM2 response unavailable";count=null;processes=null;}
            output="";render();
        };
        try{
            task=hs.task.create("/bin/sh",["-c",explicit?detail:probe],finish,null,(stream,data)=>{
                if(stream!=="stdout"||overflow)return;
                if(output.length+data.length>4000000){overflow=true;output="";return;}
                output+=data;
            });
            active=task;timer=hs.timer.doAfter(8,()=>{if(active===task)task.kill9();});
            task.start();task.closeInput();render();
        }catch(_){if(timer)timer.stop();active=null;status="PM2 observation unavailable";count=null;processes=null;render();}
    }
    render();refresh(false);hs.timer.doEvery(30,()=>refresh(false));
    console.log("[PM2] READY");
};
