const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,installedRoot}=require('../modules/approvals.js');
const home='/Users/fixture',root=home+'/.config/vanya-arc/packages/generation-Ab123/source/modules/approvals';
const nativeRoot=home+'/.config/vanya-arc/packages/generation-Ab123/node_modules/vanya-os/modules/approvals';
const row={name:'approvals',status:'installed',source:'VanDalkvist/varc-meat',module:'approvals',root};
function fixture(rows=[row],granted=true,override={}){
 const calls=[],reports=[];let permission=0,loads=0,starts=0,closes=0;
 const hs={fs:{homeDirectory:()=>home},permissions:{requestNotifications:async()=>{permission++;return granted}}};
 const run=async (path,args)=>{calls.push([path,args]);return JSON.stringify(calls.length===1?rows:{path:'/opt/homebrew/bin/node',major:24,adapter:nativeRoot+'/hammerspoon.cjs',bridge:nativeRoot+'/bridge.mjs',...override})};
 const load=path=>{loads++;assert.equal(path,override.adapter??nativeRoot+'/hammerspoon.cjs');return {createTaskBridge:options=>{assert.equal(options.script,override.bridge??nativeRoot+'/bridge.mjs');assert.equal(options.root,home+'/.local/share/vanya-arc/approvals');assert.equal(options.node,'/opt/homebrew/bin/node');return {}},createNotifications:()=>({start:async()=>{starts++},close:()=>{closes++}})}};
 const launch=()=>start(hs,{run,load,report:x=>reports.push(x)});
 return {launch,calls,reports,counts:()=>({permission,loads,starts,closes})};
}
test('loads the selected sealed installation and starts native adapter after permission',async()=>{
 const f=fixture(),app=f.launch();assert.equal(await app.ready,'started');assert.deepEqual(f.calls[0],['/usr/bin/env',['varc','bricks','list']]);assert.equal(f.counts().starts,1);assert.deepEqual(f.reports,['notification_adapter_started']);app.close();assert.equal(f.counts().closes,1);
});
test('absent selection or unverified installation loads nothing and requests no permission',async()=>{
 for(const [rows,want] of [[[],'not_selected'],[[{...row,status:'unavailable'}],'unavailable'],[[{...row,root:'/tmp/evil'}],'unavailable'],[[row,row],'unavailable'],[[{...row,source:'other/project'}],'unavailable'],[[{...row,source:'VanDalkvist/vanya-os'}],'unavailable']]){const f=fixture(rows);assert.equal(await f.launch().ready,want);assert.deepEqual(f.counts(),{permission:0,loads:0,starts:0,closes:0});}
 assert.throws(()=>installedRoot({},home),/approval_inventory_invalid/);
});
test('denied permission or closed startup never starts an adapter',async()=>{
 const denied=fixture([row],false);assert.equal(await denied.launch().ready,'permission_denied');assert.equal(denied.counts().starts,0);
 const f=fixture(),app=f.launch();app.close();assert.equal(await app.ready,'closed');assert.equal(f.counts().starts,0);assert.equal(f.counts().permission,0);
});

test('native bridge resolution must remain inside the selected generation',async()=>{
 for(const override of [{adapter:'/tmp/hammerspoon.cjs'},{bridge:root+'/bridge.mjs'},{adapter:nativeRoot+'/../../escape.cjs'},{major:22}]){const f=fixture([row],true,override);assert.equal(await f.launch().ready,'unavailable');assert.deepEqual(f.counts(),{permission:0,loads:0,starts:0,closes:0});}
});
test('host loads public exports even if native package changes its internal layout',async()=>{
 const f=fixture([row],true,{adapter:home+'/.config/vanya-arc/packages/generation-Ab123/node_modules/vanya-os/ui/notify.cjs',bridge:home+'/.config/vanya-arc/packages/generation-Ab123/node_modules/vanya-os/bin/local.mjs'});const app=f.launch();assert.equal(await app.ready,'started');app.close();
});
