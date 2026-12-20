const {createPanel}=require("./menu-ui.js");
const {createLayout,localPreferences}=require("./tools-manager/layout.js");
const {startManager}=require("./tools-manager/index.js");
const vpn=require("./vpn-panel/index.js");
const LABELS=Object.freeze({manager:"Настройки",vpn:"VPN",pm2:"PM2",brave:"Brave",ssd:"SSD",ram:"RAM"});
// Display order left to right. Native creation runs in reverse.
const CATALOG=Object.freeze(Object.keys(LABELS));
function startPM2(hs,panel,item){
  const start=require("./pm2-status.js");
  let update=()=>{};
  let publisher,createVarcSeed;
  try{
      ({createVarcSeed}=require("./varc-seeds.generated.js"));
      const home=hs.fs.homeDirectory();
      const executable=home+"/Projects/varc-self-zero/bin/varc";
      publisher=require("./varc-publisher.js").createPublisher({hs,executable,environment:{HOME:home,PATH:home+"/.local/bin:"+home+"/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",VARC_EVENTS:"0"}});
  }catch(_){console.error("[vArc Publisher] setup unavailable; rebuild SDK Seeds");}
  let fermaJobs=null;
  const controls=require("./job-actions.js").createJobActions(hs,()=>update(),{
   publisher,createVarcSeed,resolveFermaJob:id=>fermaJobs?.find(job=>job.id===id)
  });
  const {createFermaJobSection,fermaGroup}=require("./ferma-jobs.js");
  const ferma=createFermaJobSection(hs.fs,controls.action,hs.pasteboard);
  const backup=require("./backup-job.js").createBackupSection(hs.fs,controls.action,hs.pasteboard);
  const localBackup=require("./local-backup-status/index.js").createLocalBackupSection(hs.fs);
  const {projectDataPipes,projectRuntime}=require("./data-pipes-status/index.js");
  const reportControls=require("./local-backup-report/index.js").createBackupReportAction(hs,()=>update());
  const {groups,projectSections}=require("./service-sections.js");
  const projectors={
      backup:(data,fresh)=>controls.decorate(backup(data,fresh)),
      "local-backup":localBackup
  };
  start(hs,undefined,panel,(data,fresh,refresh,sampledAt,operationResults,fermaEnrichment,varcOverview)=>{
    update=refresh;
    const jobs=fermaJobs=ferma.readJobs();
    return [projectRuntime(varcOverview),...projectSections(data,fresh,{
     ...projectors,
     ferma:(members,known)=>controls.decorate(ferma.project(jobs,members,known,fermaEnrichment)),
     "data-pipes":(members,known)=>projectDataPipes(operationResults,members,known,Date.now(),varcOverview),
     "local-backup":(members,known)=>reportControls.decorate(localBackup(members,known),members,known,sampledAt)
    },[fermaGroup(jobs),...groups])];
  },item);
}
function start(hs){
  const config=hs.fs.homeDirectory()+"/.config/Hammerspoon2/";
  const disabled=name=>typeof hs.fs.exists==="function"?hs.fs.exists(config+name+".disabled"):!!hs.fs.attributes(config+name+".disabled");
  const report=(code,id)=>console.error("[Tools Manager] "+code+(id?" "+id:""));
  for(const name of ["clipboard-history","browser-url","self-capture"]){
    try{
      if(disabled(name)){console.log("[Desktop utilities] "+name+" DISABLED");continue;}
      const tool=require("./"+name+".js");
      (name==="self-capture"?tool.start:tool)(hs);
      console.log("[Desktop utilities] "+name+" LOADED");
    }catch(error){console.error("[Desktop utilities] "+name+" FAILED: "+String(error));}
  }
  const memory=!disabled("memory-monitor"),pm2=!disabled("pm2-status");
  let assets=null;
  try{assets=vpn.resolveAssets(hs);}catch{report("vpn_assets_unavailable");}
  const active=CATALOG.filter(id=>id==="manager"|| (id==="vpn"?!!assets:id==="pm2"?pm2:memory));
  const {items,order}=createLayout({catalog:CATALOG,active,store:hs.userdefaults,createItem:()=>hs.menubar.create(false),report});
  const panel=createPanel(hs);
  const remove=ids=>{for(const id of ids){const item=items.get(id);items.delete(id);if(item)try{item.destroy();}catch{report("item_cleanup_failed",id);}}};
  const launch=(name,ids,fn)=>{
    if(!ids.every(id=>items.has(id))){remove(ids);return false;}
    try{fn();console.log("[Desktop utilities] "+name+" LOADED");return true;}
    catch(error){remove(ids);console.error("[Desktop utilities] "+name+" FAILED: "+String(error));return false;}
  };
  if(memory)launch("memory-monitor",["ram","ssd","brave"],()=>require("./memory-monitor.js")(hs,undefined,panel,{ram:items.get("ram"),ssd:items.get("ssd"),brave:items.get("brave")}));
  if(pm2)launch("pm2-status",["pm2"],()=>startPM2(hs,panel,items.get("pm2")));
  let vpnHost=null;
  if(assets)launch("vpn",["vpn"],()=>{vpnHost=vpn.start(hs,{item:items.get("vpn"),assets});if(!vpnHost)throw Error("VPN unavailable");});
  const bootOrder=order.filter(id=>items.has(id));
  let manager=null;
  if(items.has("manager")){
    try{manager=startManager(hs,{item:items.get("manager"),preferences:localPreferences({catalog:CATALOG,active:bootOrder,store:hs.userdefaults}),bootOrder,labels:LABELS,report});}
    catch{remove(["manager"]);report("manager_unavailable");}
  }
  const previousShutdown=hs.onShutdown;
  hs.onShutdown=reason=>{try{manager?.stop();}finally{try{vpnHost?.stop();}finally{if(typeof previousShutdown==="function")previousShutdown(reason);}}};
  return {bootOrder:order.filter(id=>items.has(id))};
}
module.exports={start};
