const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../modules/desktop-utilities.js"),"utf8");
const {createLayout,localPreferences,ORDER_KEY}=require("../modules/tools-manager/layout.js");
function fixture({disabled=[],vpnAvailable=true,stored=["ram","vpn","brave","pm2","ssd"]}={}){
  const made=[],calls=[],prefs=new Map([[ORDER_KEY,stored]]);let next=0,managerOptions;
  const hs={fs:{homeDirectory:()=>"/fixture",exists:p=>disabled.some(n=>p.endsWith(n+".disabled"))},userdefaults:{get:k=>prefs.get(k),set:(k,v)=>prefs.set(k,v)},menubar:{create(){const item={serial:next++,destroy(){calls.push(["destroy",this.serial])}};made.push(item);return item;}},onShutdown:()=>calls.push(["prior"])};
  const stub={
    "./menu-ui.js":{createPanel:()=>({})},
    "./tools-manager/layout.js":{createLayout,localPreferences},
    "./tools-manager/index.js":{startManager:(h,opts)=>{managerOptions=opts;return {stop:()=>calls.push(["manager-stop"])}}},
    "./vpn-panel/index.js":{resolveAssets:()=>vpnAvailable?{html:"fixture"}:null,start:(h,{item})=>{calls.push(["vpn",item.serial]);return {stop:()=>calls.push(["vpn-stop"])}}},
    "./clipboard-history.js":()=>calls.push(["clipboard"]),
    "./browser-url.js":()=>calls.push(["browser"]),
    "./self-capture.js":{start:()=>calls.push(["self-capture"])},
    "./memory-monitor.js":(h,img,panel,items)=>calls.push(["memory",items.ram.serial,items.ssd.serial,items.brave.serial]),
    "./pm2-status.js":(h,img,panel,sections,item)=>calls.push(["pm2",item.serial]),
    "./job-actions.js":{createJobActions:()=>({action(){},decorate:x=>x})},
    "./ferma-jobs.js":{createFermaJobSection:()=>()=>[]},
    "./backup-job.js":{createBackupSection:()=>()=>[]},
    "./local-backup-status/index.js":{createLocalBackupSection:()=>()=>[]},
    "./data-pipes-status/index.js":{createDataPipesSection:()=>()=>[]},
    "./local-backup-report/index.js":{createBackupReportAction:()=>({decorate:x=>x})},
    "./service-sections.js":{projectSections:()=>[]}
  };
  const mod={exports:{}};
  new Function("require","module","exports","console",source)(id=>{if(!(id in stub))throw Error("fixture unavailable "+id);return stub[id]},mod,mod.exports,{log(){},error(){}});
  return {hs,made,calls,start:()=>mod.exports.start(hs),manager:()=>managerOptions};
}
test("composition injects the actual allocated native items across module boundaries",()=>{
  const f=fixture();assert.deepEqual(f.start().bootOrder,["ram","vpn","brave","pm2","ssd","manager"]);
  assert.equal(f.made.length,6);
  assert.deepEqual(f.calls.filter(c=>["memory","pm2","vpn"].includes(c[0])),[["memory",5,1,3],["pm2",2],["vpn",4]]);
  assert.deepEqual(f.manager().bootOrder,["ram","vpn","brave","pm2","ssd","manager"]);assert.equal(f.manager().item,f.made[0]);
  f.hs.onShutdown("reload");assert.deepEqual(f.calls.slice(-3),[["manager-stop"],["vpn-stop"],["prior"]]);
});
test("disabled memory and absent VPN create no blank or duplicate items",()=>{
  const f=fixture({disabled:["memory-monitor"],vpnAvailable:false});
  assert.deepEqual(f.start().bootOrder,["pm2","manager"]);assert.equal(f.made.length,2);
  assert.deepEqual(f.calls.filter(c=>["memory","pm2","vpn"].includes(c[0])),[["pm2",1]]);
});

test("manager uses its saved slot between two tools and the same native handle",()=>{
  const stored=["ram","vpn","manager","brave","pm2","ssd"],f=fixture({stored});
  assert.deepEqual(f.start().bootOrder,stored);
  assert.equal(f.made.length,6);
  assert.equal(f.manager().item,f.made[3]);
  assert.deepEqual(f.manager().bootOrder,stored);
  const next=["manager","ram","vpn","brave","pm2","ssd"];
  assert.deepEqual(f.manager().preferences.save(next),{ok:true,order:next});
  const reopened=fixture({stored:next});assert.deepEqual(reopened.start().bootOrder,next);
  assert.equal(reopened.manager().item,reopened.made[5]);
});
