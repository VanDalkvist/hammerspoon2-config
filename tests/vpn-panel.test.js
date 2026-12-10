const test=require("node:test");
const assert=require("node:assert/strict");
const {start}=require("../modules/vpn-panel/index.js");

function fixture({installed=true}={}){
  const views=[],tasks=[],timers=[];
  const item={setTooltip(){},setClickCallback(fn){this.click=fn;}};
  const hs={
    fs:{homeDirectory:()=>"/synthetic",exists:()=>installed,read:p=>p.endsWith("/current")?"gen-demo\n":"<html>fixture</html>"},
    menubar:{create:()=>item},
    mouse:{getCurrentScreen:()=>({frame:{x:0,y:0,w:800,h:800}}),absolutePosition:()=>({x:400,y:0})},
    ui:{
      webview(){const v={results:[],onMessage(_,fn){this.message=fn;},evalJSResult(script){this.results.push(script);},loadHTML(){},destroy(){}};views.push(v);return v;},
      window(){return {titled(){return this;},windowTitle(){return this;},closable(){return this;},miniaturizable(){return this;},allowResize(){return this;},level(){return this;},webview(){},onHide(fn){this.hide=fn;return this;},show(){return this;},destroy(){}};}
    },
    timer:{doAfter(_,fn){const t={fn,stop(){}};timers.push(t);return t;}},
    task:{create(bin,args,exit,_,stream){const t={bin,args,exit,stream,start(){},closeInput(){},kill9(){this.killed=true;}};tasks.push(t);return t;}}
  };
  return {hs,item,views,tasks,timers};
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
  assert.equal(next.message(msg(2)),"accepted");
  f.tasks[1].stream("stdout",'{"ok":true,"state":{"mode":"direct"}}');f.tasks[1].exit(0);
  assert.ok(next.results[0].includes("__vpnDeliver(2,"));
});
test("timeout reports uncertainty and retains task ownership until actual exit",()=>{
  const f=fixture();start(f.hs);f.item.click();const v=f.views[0];
  assert.equal(v.message(msg(1,{op:"power",enabled:false})),"accepted");
  f.timers[0].fn();assert.match(v.results[0],/unconfirmed/);assert.equal(f.tasks[0].killed,true);
  assert.equal(v.message(msg(2)),"busy");
  f.tasks[0].exit(1);assert.equal(v.results.length,1);
  assert.equal(v.message(msg(3)),"accepted");
});
test("unsupported operation never spawns a task",()=>{
  const f=fixture();start(f.hs);f.item.click();
  assert.equal(f.views[0].message(msg(1,{op:"restart"})),"unavailable");
  assert.equal(f.tasks.length,0);
});

test("explicit AI selector command is forwarded without a generic endpoint",()=>{
  const f=fixture();start(f.hs);f.item.click();
  const command={op:"selectAi",name:"Demo"};
  assert.equal(f.views[0].message(msg(1,command)),"accepted");
  assert.deepEqual(JSON.parse(f.tasks[0].args[4]),command);
});
