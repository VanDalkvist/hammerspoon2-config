// Native host composition. Only the installed, selected Approvals brick is trusted.
const source='VanDalkvist/varc-meat',suffix='/source/modules/approvals';
function installedRoot(rows,home){
 if(!Array.isArray(rows))throw Error('approval_inventory_invalid');
 const matches=rows.filter(r=>r?.name==='approvals');
 if(matches.length===0)return null;
 const [row]=matches,prefix=home+'/.config/vanya-arc/packages/';
 if(matches.length!==1||row.status!=='installed'||row.source!==source||row.module!=='approvals'||typeof row.root!=='string'||!row.root.startsWith(prefix)||!/^generation-[\w]+\/source\/modules\/approvals$/.test(row.root.slice(prefix.length)))throw Error('approval_installation_unavailable');
 return row.root;
}
function createTaskRunner(hs,environment){
 return (path,args)=>new Promise((resolve,reject)=>{
  let task,timer,output='',done=false;
  const finish=error=>{if(done)return;done=true;timer?.stop();if(error)reject(Error('approval_discovery_failed'));else resolve(output);};
  const abort=()=>{finish(true);try{task?.kill9()}catch{}};
  try{
   task=hs.task.create(path,args,code=>finish(code!==0),environment,(stream,chunk)=>{if(done||stream!=='stdout')return;if(output.length+chunk.length>131072){abort();return;}output+=chunk;});
   timer=hs.timer.doAfter(90,abort);task.start();task.closeInput();
  }catch{abort();}
 });
}
function start(hs,{run,load=path=>require(path),report=code=>console.log('[Approvals] '+code)}={}){
 const home=hs.fs.homeDirectory(),environment={HOME:home,PATH:home+'/.local/bin:'+home+'/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin',VARC_EVENTS:'0'};
 const invoke=run??createTaskRunner(hs,environment);let closed=false,ui;
 const diagnostic=code=>{try{report(code)}catch{}};
 const ready=(async()=>{
  try{
   const rows=JSON.parse(await invoke('/usr/bin/env',['varc','bricks','list']));
   const root=installedRoot(rows,home);if(closed)return 'closed';if(!root)return 'not_selected';
   const node=JSON.parse(await invoke('/usr/bin/env',['node','-e',"const r=require('node:module').createRequire(process.argv[1]+'/package.json');console.log(JSON.stringify({path:process.execPath,major:Number(process.versions.node.split('.')[0]),adapter:r.resolve('vanya-os/approvals/hammerspoon'),bridge:r.resolve('vanya-os/approvals/bridge')}))",root]));
   const nativeRoot=root.slice(0,-suffix.length)+'/node_modules/vanya-os/';
   const withinNative=p=>typeof p==='string'&&p.startsWith(nativeRoot)&&p.slice(nativeRoot.length).split('/').every(x=>x&&x!=='.'&&x!=='..');
   if(typeof node?.path!=='string'||!node.path.startsWith('/')||!Number.isSafeInteger(node.major)||node.major<24||!withinNative(node.adapter)||!withinNative(node.bridge)||node.adapter===node.bridge)throw Error('approval_node_unavailable');
   if(closed)return 'closed';
   const {createTaskBridge,createNotifications}=load(node.adapter);
   const granted=await hs.permissions.requestNotifications();if(closed)return 'closed';
   if(granted!==true){diagnostic('notification_permission_denied');return 'permission_denied';}
   const bridge=createTaskBridge({hs,node:node.path,script:node.bridge,root:home+'/.local/share/vanya-arc/approvals',owner:'VanDalkvist',environment});
   ui=createNotifications({hs,bridge,report:diagnostic});await ui.start();if(closed)return 'closed';
   diagnostic('notification_adapter_started');return 'started';
  }catch(error){if(closed)return 'closed';try{ui?.close()}catch{};diagnostic(['approval_inventory_invalid','approval_installation_unavailable','approval_node_unavailable'].includes(error?.message)?error.message:'approval_start_unconfirmed');return 'unavailable';}
 })();
 return {ready,close(){closed=true;ui?.close()}};
}
module.exports={start,installedRoot};
