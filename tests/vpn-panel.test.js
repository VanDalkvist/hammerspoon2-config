const test=require("node:test");
const assert=require("node:assert/strict");
const {start:nativeStart}=require("../modules/vpn-panel/index.js");
const start=(hs,opts={})=>nativeStart(hs,{loadIcon:path=>({path,template:true}),...opts});

function fixture({installed=true,protocol="5",generation="gen-demo"}={}){
  const views=[],tasks=[],timers=[],ticks=[],clipboard=[],opened=[];
  const prefs=new Map();
  let plist={Label:"io.github.metacubex.mihomo",ProgramArguments:["/opt/homebrew/bin/mihomo","-d","/synthetic/Mihomo config"]},copyOK=true,openOK=true,configExists=true;
  const item={setTooltip(){},setIcon(icon){this.icon=icon;},setClickCallback(fn){this.click=fn;}};
  const hs={
    fs:{homeDirectory:()=>"/synthetic",exists:p=>p.endsWith(".yaml")||p.endsWith(".yml")?configExists:installed,read:p=>p.endsWith("/current")?generation+"\n":p.endsWith("/protocol")?protocol+"\n":"<html>fixture</html>"},
    menubar:{create:()=>item},
    plist:{fromFile:p=>{assert.equal(p,"/Library/LaunchDaemons/io.github.metacubex.mihomo.plist");return plist;}},
    userdefaults:{get:key=>prefs.get(key)??null,set:(key,value)=>prefs.set(key,value)},
    pasteboard:{writeString:s=>{if(copyOK)clipboard.push(s);return copyOK;}},
    urlevent:{openURL:s=>{if(openOK)opened.push(s);return openOK;}},
    mouse:{getCurrentScreen:()=>({frame:{x:0,y:0,w:800,h:800}}),absolutePosition:()=>({x:400,y:0})},
    ui:{
      webview(){const v={results:[],handlers:{},onMessage(name,fn){this.handlers[name]=fn;if(name==="vpnRequest")this.message=fn;},evalJSResult(script){this.results.push(script);},loadHTML(){},destroy(){}};views.push(v);return v;},
      window(){return {titled(){return this;},windowTitle(){return this;},closable(){return this;},miniaturizable(){return this;},allowResize(){return this;},level(){return this;},webview(){},onHide(fn){this.hide=fn;return this;},show(){return this;},destroy(){}};}
    },
    timer:{doAfter(seconds,fn){const t={seconds,fn,stop(){}};timers.push(t);return t;},doEvery(seconds,fn){const t={seconds,fn,stop(){}};ticks.push(t);return t;}},
    task:{create(bin,args,exit,_,stream){const t={bin,args,exit,stream,start(){},closeInput(){},kill9(){this.killed=true;}};tasks.push(t);return t;}}
  };
  return {hs,item,views,tasks,timers,ticks,prefs,clipboard,opened,setGeneration:v=>{generation=v;},setPlist:p=>{plist=p;},setCopyOK:v=>{copyOK=v;},setOpenOK:v=>{openOK=v;},setConfigExists:v=>{configExists=v;}};
}
const msg=(id,command={op:"read"})=>JSON.stringify({id,command});
test("no assets means no active menu item",()=>{
  const f=fixture({installed:false});
  assert.equal(start(f.hs),false);
  assert.equal(f.item.click,undefined);
});
test("fixed task argv, single flight, result only to original window",()=>{
  const f=fixture();start(f.hs);f.item.click();
  const v=f.views[0];assert.equal(v.message(msg(1)),"accepted");
  assert.equal(v.message(msg(2)),"busy");
  assert.equal(f.tasks.length,1);assert.equal(f.tasks[0].bin,"/bin/sh");
  assert.ok(f.tasks[0].args[3].endsWith("/gen-demo/vpn-helper.mjs"));
  assert.deepEqual(JSON.parse(f.tasks[0].args[4]),{op:"read"});
  f.item.click();f.item.click();
  const next=f.views[1];assert.equal(next.message(msg(1)),"busy");
  f.tasks[0].stream("stdout",'{"ok":true,"state":{"mode":"rule"}}');f.tasks[0].exit(0);
  assert.equal(v.results.length,0);assert.equal(next.results.length,0);
  assert.equal(JSON.parse(f.tasks[1].args[4]).op,"health");
  assert.equal(next.message(msg(2)),"accepted");
  f.tasks[2].stream("stdout",'{"ok":true,"state":{"mode":"direct"}}');f.tasks[2].exit(0);
  assert.ok(next.results[0].includes("__vpnDeliver(2,"));
});
test("timeout reports uncertainty and retains task ownership until actual exit",()=>{
  const f=fixture();start(f.hs);f.item.click();const v=f.views[0];
  assert.equal(v.message(msg(1,{op:"select",name:"A"})),"accepted");
  f.timers.find(t=>t.seconds===35).fn();assert.ok(v.results.some(result=>/unconfirmed/.test(result)));assert.equal(f.tasks[0].killed,true);
  assert.equal(v.message(msg(2)),"busy");
  const deliveries=v.results.filter(result=>result.includes("__vpnDeliver")).length;
  f.tasks[0].exit(1);assert.equal(v.results.filter(result=>result.includes("__vpnDeliver")).length,deliveries);
  assert.equal(v.message(msg(3)),"accepted");
});
test("unsupported operation never spawns a task",()=>{
  const f=fixture();start(f.hs);f.item.click();
  assert.equal(f.views[0].message(msg(1,{op:"restart"})),"unavailable");
  assert.equal(f.tasks.length,0);
});

test("retired gate actions cannot spawn a native helper",()=>{
  const f=fixture();start(f.hs);f.item.click();
  for(const command of [{op:"selectAi",name:"Demo"},{op:"power",enabled:false},{op:"aiPower",enabled:true}])
    assert.equal(f.views[0].message(msg(1,command)),"unavailable");
  assert.equal(f.tasks.length,0);
});
test("native host pins generation until reload; incompatible protocol cannot run any helper",()=>{
  const f=fixture();start(f.hs);f.setGeneration("gen-new");f.item.click();
  assert.equal(f.views[0].message(msg(1)),"accepted");
  assert.ok(f.tasks[0].args[3].endsWith("/gen-demo/vpn-helper.mjs"));
  f.tasks[0].exit(0);
  assert.ok(f.tasks[1].args[3].endsWith("/gen-demo/vpn-helper.mjs"));
  const old=fixture({protocol:"1"});assert.ok(start(old.hs));assert.equal(old.item.title,"↻");assert.equal(old.tasks.length,0);assert.equal(old.ticks.length,0);
});

test("settings copies fixed lifecycle commands and opens only the installed config in default app",()=>{
  const f=fixture();start(f.hs);f.item.click();const v=f.views[0];const settings=v.handlers.vpnSettings;
  assert.equal(typeof settings,"function");
  const act=op=>settings(JSON.stringify({op}));
  assert.equal(act("copyStart"),"copied");
  assert.equal(act("copyStop"),"copied");
  assert.deepEqual(f.clipboard,["sudo launchctl bootstrap system /Library/LaunchDaemons/io.github.metacubex.mihomo.plist","sudo launchctl bootout system/io.github.metacubex.mihomo"]);
  assert.equal(act("openConfig"),"opened");
  assert.deepEqual(f.opened,["file:///synthetic/Mihomo%20config/config.yaml"]);
  f.setPlist({Label:"io.github.metacubex.mihomo",ProgramArguments:["mihomo","-d","/synthetic/Mihomo config","-f","/synthetic/explicit.yml"]});
  assert.equal(act("openConfig"),"opened");
  assert.equal(f.opened.at(-1),"file:///synthetic/explicit.yml");
  f.setCopyOK(false);assert.equal(act("copyStop"),"unavailable");
  f.setOpenOK(false);assert.equal(act("openConfig"),"unavailable");
  f.setOpenOK(true);f.setConfigExists(false);assert.equal(act("openConfig"),"missing");
  f.setConfigExists(true);f.setPlist({Label:"io.github.metacubex.mihomo",ProgramArguments:["mihomo","-d","/synthetic","-f","relative.yaml"]});
  assert.equal(act("openConfig"),"unavailable");
  assert.equal(settings(JSON.stringify({op:"openConfig",path:"/etc/passwd"})),"unavailable");
  assert.equal(act("restart"),"unavailable");
  assert.equal(v.message(msg(5,{op:"copyStart"})),"unavailable");
  assert.equal(f.tasks.length,0,"settings must never run launchctl or spawn a helper");
  assert.equal(f.opened.length,2);
  f.item.click();f.item.click();assert.equal(act("copyStart"),"unavailable","closed session has no authority");
});

test("favorites persist across windows, are bounded, and do not spawn helper tasks",()=>{
  const f=fixture();start(f.hs);f.item.click();
  const handler=f.views[0].handlers.vpnFavorites;
  const act=(fn,input)=>JSON.parse(fn(JSON.stringify(input)));
  assert.deepEqual(act(handler,{op:"read"}),{ok:true,names:[]});
  assert.deepEqual(act(handler,{op:"toggle",name:"🇫🇮 A"}),{ok:true,names:["🇫🇮 A"]});
  assert.deepEqual(act(handler,{op:"toggle",name:"B"}),{ok:true,names:["🇫🇮 A","B"]});
  f.item.click();f.item.click();
  const next=f.views[1].handlers.vpnFavorites;
  assert.deepEqual(act(next,{op:"read"}),{ok:true,names:["🇫🇮 A","B"]});
  assert.deepEqual(act(next,{op:"toggle",name:"🇫🇮 A"}),{ok:true,names:["B"]});
  assert.deepEqual(act(handler,{op:"toggle",name:"C"}),{ok:false});
  assert.deepEqual(act(next,{op:"toggle",name:"C",key:"other"}),{ok:false});
  assert.deepEqual(act(next,{op:"toggle",name:"\n"}),{ok:false});
  assert.equal(f.tasks.length,0);
});
test("native menu samples even with no window, invalidates during selection, and resamples without blocking selection",()=>{
  const f=fixture();start(f.hs);
  assert.equal(f.item.title,"—");assert.equal(f.ticks[0].seconds,30);
  f.timers.find(t=>t.seconds===0.1).fn();
  assert.deepEqual(JSON.parse(f.tasks[0].args[4]),{op:"health"});
  const sample=(name,delay)=>({ok:true,state:{mode:"rule",tunEnabled:true,activeProxy:name,providers:[]},health:{selected:name,delay,node:"ok",direct:"ok"}});
  f.tasks[0].stream("stdout",JSON.stringify(sample("🇫🇮 A",123)));f.tasks[0].exit(0);
  assert.equal(f.item.title,"🇫🇮 123 ms");
  f.item.click();const v=f.views[0];
  const receipt=JSON.parse(v.handlers.vpnHealth(JSON.stringify({op:"read"})));assert.equal(receipt.health.delay,123);
  f.ticks[0].fn();assert.equal(JSON.parse(f.tasks[1].args[4]).op,"health");
  assert.equal(v.message(msg(1,{op:"select",name:"🇩🇪 B"})),"accepted");
  assert.equal(f.item.title,"—");
  f.tasks[1].stream("stdout",JSON.stringify(sample("🇫🇮 A",111)));f.tasks[1].exit(0);assert.equal(f.item.title,"—");
  f.tasks[2].stream("stdout",JSON.stringify({ok:true,state:{activeProxy:"🇩🇪 B"}}));f.tasks[2].exit(0);
  assert.equal(JSON.parse(f.tasks[3].args[4]).op,"health");
  f.tasks[3].stream("stdout",JSON.stringify(sample("🇩🇪 B",88)));f.tasks[3].exit(0);
  assert.equal(f.item.title,"🇩🇪 88 ms");
  assert.ok(v.results.some(s=>s.includes("__vpnHealth")&&s.includes("88")));
});

test("expired or invalid sample cannot claim fresh menu latency; stop prevents future polling",()=>{
  const {createMonitor}=require("../modules/vpn-panel/monitor.js");
  const f=fixture();let now=1000;
  const monitor=createMonitor({hs:f.hs,item:f.item,generation:()=>({helper:"/synthetic/helper"}),busy:()=>false,publish:()=>{},now:()=>now});
  f.timers.find(t=>t.seconds===0.1).fn();
  f.tasks[0].stream("stdout",JSON.stringify({ok:true,state:{mode:"rule",tunEnabled:true,activeProxy:"🇫🇮 A"},health:{selected:"🇫🇮 A",delay:100,node:"ok",direct:"failed"}}));f.tasks[0].exit(0);
  assert.equal(f.item.title,"🇫🇮 100 ms");
  now+=75001;assert.equal(JSON.parse(monitor.handle(JSON.stringify({op:"read"}))).health,null);assert.equal(f.item.title,"—");
  monitor.refresh();f.tasks[1].stream("stdout",JSON.stringify({ok:true,state:{mode:"rule",tunEnabled:true,activeProxy:"other"},health:{selected:"🇫🇮 A",delay:100,node:"ok",direct:"ok"}}));f.tasks[1].exit(0);assert.equal(f.item.title,"—");
  monitor.stop();monitor.refresh();assert.equal(f.tasks.length,2);
});

test("monitor invalidates prior healthy menu title when mode changes or system clock goes backwards",()=>{
  const {createMonitor}=require("../modules/vpn-panel/monitor.js");
  const f=fixture();let now=5000;
  const monitor=createMonitor({hs:f.hs,item:f.item,generation:()=>({helper:"/synthetic/helper"}),busy:()=>false,publish:()=>{},now:()=>now});
  const sample={ok:true,state:{mode:"rule",tunEnabled:true,activeProxy:"🇫🇮 A"},health:{selected:"🇫🇮 A",delay:99,node:"ok",direct:"ok"}};
  monitor.refresh();f.tasks[0].stream("stdout",JSON.stringify(sample));f.tasks[0].exit(0);
  assert.equal(f.item.title,"🇫🇮 99 ms");
  monitor.reconcile({ok:true,state:{...sample.state,mode:"direct"}});assert.equal(f.item.title,"—");
  monitor.refresh();f.tasks[1].stream("stdout",JSON.stringify(sample));f.tasks[1].exit(0);
  assert.equal(f.item.title,"🇫🇮 99 ms");
  now=4000;assert.equal(JSON.parse(monitor.handle(JSON.stringify({op:"read"}))).health,null);assert.equal(f.item.title,"—");
  monitor.stop();
});

test("refresh invalidates old health even if the selected node is unchanged; probe failure retains current sampled health",()=>{
  const f=fixture();start(f.hs);f.item.click();const v=f.views[0];
  const sample={ok:true,state:{mode:"rule",tunEnabled:true,activeProxy:"🇫🇮 A"},health:{selected:"🇫🇮 A",delay:99,node:"ok",direct:"ok"}};
  f.timers.find(t=>t.seconds===0.1).fn();f.tasks[0].stream("stdout",JSON.stringify(sample));f.tasks[0].exit(0);
  assert.equal(f.item.title,"🇫🇮 99 ms");
  assert.equal(v.message(msg(1,{op:"probe"})),"accepted");
  f.tasks[1].stream("stdout",JSON.stringify({ok:false,scope:"probe",state:sample.state,code:"api"}));f.tasks[1].exit(0);
  assert.equal(f.item.title,"🇫🇮 99 ms");assert.equal(JSON.parse(f.tasks[2].args[4]).op,"health");
  assert.equal(v.message(msg(2,{op:"refreshSubscriptions",id:null})),"accepted");assert.equal(f.item.title,"—");
  f.tasks[2].stream("stdout",JSON.stringify(sample));f.tasks[2].exit(0);assert.equal(f.item.title,"—");
  f.tasks[3].stream("stdout",JSON.stringify({ok:true,state:sample.state,outcomes:[{id:"one",status:"updated"}]}));f.tasks[3].exit(0);
  assert.equal(JSON.parse(f.tasks[4].args[4]).op,"health");
  f.tasks[4].stream("stdout",JSON.stringify({...sample,health:{...sample.health,delay:81}}));f.tasks[4].exit(0);
  assert.equal(f.item.title,"🇫🇮 81 ms");
});

test("subscription preference survives destroying and reopening the native WebView",()=>{
  const f=fixture();start(f.hs);f.item.click();
  const first=f.views[0],call=(view,body)=>JSON.parse(view.handlers.vpnProviderChoice(JSON.stringify(body)));
  assert.deepEqual(call(first,{op:"read"}),{ok:true,id:""});
  assert.deepEqual(call(first,{op:"set",id:"vless-space"}),{ok:true,id:"vless-space"});
  f.item.click();f.item.click();
  assert.deepEqual(call(f.views[1],{op:"read"}),{ok:true,id:"vless-space"});
  assert.deepEqual(call(first,{op:"set",id:""}),{ok:false});
  assert.deepEqual(call(f.views[1],{op:"read"}),{ok:true,id:"vless-space"});
  assert.equal(f.tasks.length,0);
});

test("subscription preference validates fixed key, confirms write and survives host restart",()=>{
  const {createProviderChoiceHandler}=require("../modules/vpn-panel/favorites.js");
  const f=fixture(),handler=createProviderChoiceHandler(f.hs.userdefaults);
  const call=body=>JSON.parse(handler(JSON.stringify(body)));
  assert.deepEqual(call({op:"set",id:"one"}),{ok:true,id:"one"});
  for(const body of [{op:"set",id:"\n"},{op:"set",id:"one",key:"other"},{op:"read",key:"other"},{op:"set",id:null}])assert.deepEqual(call(body),{ok:false});
  assert.deepEqual([...f.prefs],[["vanya.vpn.providerChoice","one"]]);
  start(f.hs);f.item.click();
  assert.deepEqual(JSON.parse(f.views[0].handlers.vpnProviderChoice('{"op":"read"}')),{ok:true,id:"one"});
  assert.deepEqual(call({op:"set",id:""}),{ok:true,id:""});
  const failed=createProviderChoiceHandler({get:()=>"old",set(){}});
  assert.deepEqual(JSON.parse(failed('{"op":"set","id":"new"}')),{ok:false});
});

test("one native menu item shows independent DIRECT globe from the same receipt, even while closed",()=>{
  const f=fixture(),loaded=[];
  start(f.hs,{loadIcon:path=>{loaded.push(path);return {path,template:true};}});
  const expect=status=>{assert.ok(f.item.icon.path.endsWith("/gen-demo/internet-"+status+".png"));assert.equal(f.item.icon.template,false);};
  expect("unknown");assert.equal(loaded.length,3);assert.equal(f.tasks.length,0);
  const sample=(direct,node="ok")=>({ok:true,state:{mode:"rule",tunEnabled:true,activeProxy:"🇫🇮 A",providers:[]},health:{selected:"🇫🇮 A",delay:node==="ok"?99:null,node,direct}});
  const finish=(i,result)=>{f.tasks[i].stream("stdout",JSON.stringify(result));f.tasks[i].exit(0);};
  f.timers.find(t=>t.seconds===0.1).fn();finish(0,sample("failed"));expect("failed");assert.equal(f.item.title,"🇫🇮 99 ms");
  f.item.click();const view=f.views[0];f.ticks[0].fn();finish(1,sample("ok","failed"));expect("ok");assert.equal(f.item.title,"🇫🇮 —");
  const receipt=JSON.parse(view.handlers.vpnHealth('{"op":"read"}'));assert.equal(receipt.health.direct,"ok");assert.ok(view.results.some(s=>s.includes('"direct":"ok"')));
  f.item.click();f.ticks[0].fn();finish(2,{ok:false,code:"offline"});expect("unknown");
  assert.equal(f.tasks.length,3);assert.equal(loaded.length,3);assert.equal(f.ticks.length,1);
});
test("DIRECT globe clears on expiry and mutation invalidation without a second timer",()=>{
  const {createMonitor}=require("../modules/vpn-panel/monitor.js");
  const f=fixture(),icons={ok:{status:"ok"},failed:{status:"failed"},unknown:{status:"unknown"}};let now=1000;
  const monitor=createMonitor({hs:f.hs,item:f.item,icons,generation:()=>({helper:"fixture"}),busy:()=>false,publish:()=>{},now:()=>now});
  monitor.refresh();f.tasks[0].stream("stdout",JSON.stringify({ok:true,state:{mode:"rule",tunEnabled:true,activeProxy:"A"},health:{selected:"A",delay:8,node:"ok",direct:"ok"}}));f.tasks[0].exit(0);
  assert.equal(f.item.icon,icons.ok);now+=75001;monitor.handle('{"op":"read"}');assert.equal(f.item.icon,icons.unknown);
  monitor.invalidate();assert.equal(f.item.icon,icons.unknown);assert.equal(f.ticks.length,1);monitor.stop();
});

test("favorites filter persists on native window reopen and is independent of provider and names",()=>{
  const f=fixture();start(f.hs);f.item.click();
  const call=(view,body)=>JSON.parse(view.handlers.vpnFavorites(JSON.stringify(body)));
  const a=f.views[0];assert.deepEqual(call(a,{op:"readMode"}),{ok:true,only:false});
  assert.deepEqual(call(a,{op:"setMode",only:true}),{ok:true,only:true});
  assert.deepEqual(call(a,{op:"toggle",name:"A"}),{ok:true,names:["A"]});
  f.item.click();f.item.click();const b=f.views[1];
  assert.deepEqual(call(b,{op:"readMode"}),{ok:true,only:true});
  assert.deepEqual(call(b,{op:"read"}),{ok:true,names:["A"]});
  assert.deepEqual(call(a,{op:"setMode",only:false}),{ok:false});
  for(const body of [{op:"setMode",only:"false"},{op:"setMode",only:true,key:"other"},{op:"readMode",key:"other"}])assert.deepEqual(call(b,body),{ok:false});
  assert.deepEqual(call(b,{op:"setMode",only:false}),{ok:true,only:false});
  f.item.click();f.item.click();assert.deepEqual(call(f.views[2],{op:"readMode"}),{ok:true,only:false});
  assert.deepEqual([...f.prefs],[["vanya.vpn.favoritesOnly",false],["vanya.vpn.favorites",["A"]]]);
  assert.equal(f.tasks.length,0);
  const {createFavoritesHandler}=require("../modules/vpn-panel/favorites.js");
  const failed=createFavoritesHandler({get:()=>false,set(){}});
  assert.deepEqual(JSON.parse(failed('{"op":"setMode","only":true}')),{ok:false});
});
