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
            const controls=require("./job-actions.js").createJobActions(hs,()=>update());
            const project=require("./ferma-jobs.js").createFermaJobSection(hs.fs,controls.action,hs.pasteboard);
            const backup=require("./backup-job.js").createBackupSection(hs.fs,controls.action);
            start(hs,undefined,panel,(data,fresh,refresh)=>{update=refresh;return [controls.decorate(project(data,fresh),["import","enrich","publish"]),controls.decorate(backup(data,fresh),["backup"])]});
        }
        else start(hs);
        console.log("[Desktop utilities] "+name+" LOADED");
    }catch(error){console.error("[Desktop utilities] "+name+" FAILED: "+String(error));}
}
