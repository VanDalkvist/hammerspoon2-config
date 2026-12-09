const config=hs.fs.homeDirectory()+"/.config/Hammerspoon2/";
const panel=require("./menu-ui.js").createPanel(hs);
for(const name of ["memory-monitor","clipboard-history","pm2-status","browser-url"]){
    try{
        const flag=config+name+".disabled";
        const disabled=typeof hs.fs.exists==="function"?hs.fs.exists(flag):!!hs.fs.attributes(flag);
        if(disabled){console.log("[Desktop utilities] "+name+" DISABLED");continue;}
        const start=require("./"+name+".js");
        if(name==="memory-monitor")start(hs,undefined,panel);
        else if(name==="pm2-status"){
            let update=()=>{};
            let publisher,createVarcSeed;
            try{
                ({createVarcSeed}=require("./varc-seeds.generated.js"));
                const home=hs.fs.homeDirectory();
                const executable=home+"/Projects/varc-self-zero/bin/varc";
                publisher=require("./varc-publisher.js").createPublisher({hs,executable,environment:{HOME:home,PATH:home+"/.local/bin:"+home+"/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",VARC_EVENTS:"0"}});
            }catch(_){console.error("[vArc Publisher] setup unavailable; rebuild SDK Seeds");}
            const controls=require("./job-actions.js").createJobActions(hs,()=>update(),{publisher,createVarcSeed});
            const project=require("./ferma-jobs.js").createFermaJobSection(hs.fs,controls.action,hs.pasteboard);
            const backup=require("./backup-job.js").createBackupSection(hs.fs,controls.action);
            const localBackup=require("./local-backup-status/index.js").createLocalBackupSection(hs.fs);
            const {projectSections}=require("./service-sections.js");
            const projectors={
                ferma:(data,fresh)=>controls.decorate(project(data,fresh),["import","enrich","publish"]),
                backup:(data,fresh)=>controls.decorate(backup(data,fresh),["backup"]),
                "local-backup":localBackup
            };
            start(hs,undefined,panel,(data,fresh,refresh)=>{update=refresh;return projectSections(data,fresh,projectors);});
        }
        else start(hs);
        console.log("[Desktop utilities] "+name+" LOADED");
    }catch(error){console.error("[Desktop utilities] "+name+" FAILED: "+String(error));}
}
