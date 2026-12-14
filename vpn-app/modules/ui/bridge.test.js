import test from "node:test";
import assert from "node:assert/strict";
import {createBridge} from "./bridge.js";

function fixture(ack="accepted") {
  let timer=0;
  const timers=new Map(),sent=[];
  const clock={setTimeout(fn){timers.set(++timer,fn);return timer;},clearTimeout(id){timers.delete(id);}};
  const host={webkit:{messageHandlers:{vpnRequest:{postMessage(raw){sent.push(JSON.parse(raw));return Promise.resolve(ack);}}}}};
  return {host,sent,timers,bridge:createBridge(host,clock)};
}
test("one request, mismatched id ignored, actual delivery resolves",async()=>{
  const f=fixture();
  const first=f.bridge.request({op:"read"});
  assert.equal((await f.bridge.request({op:"read"})).code,"busy");
  const {id}=f.sent[0];
  f.host.__vpnDeliver(id+1,{ok:true});
  assert.equal(f.timers.size,1);
  f.host.__vpnDeliver(id,{ok:true,state:{mode:"rule"}});
  assert.deepEqual(await first,{ok:true,state:{mode:"rule"}});
  assert.equal(f.timers.size,0);
});
test("mutation timeout is unconfirmed and delayed reply does not affect next request",async()=>{
  const f=fixture();
  const first=f.bridge.request({op:"power",enabled:false});
  const [fn]=f.timers.values();fn();
  assert.equal((await first).code,"unconfirmed");
  const next=f.bridge.request({op:"read"});
  f.host.__vpnDeliver(f.sent[0].id,{ok:true});
  f.host.__vpnDeliver(f.sent[1].id,{ok:true,state:{mode:"direct"}});
  assert.equal((await next).state.mode,"direct");
});
test("explicit host refusal releases lock",async()=>{
  const f=fixture("busy");
  assert.equal((await f.bridge.request({op:"read"})).code,"busy");
  assert.equal((await f.bridge.request({op:"read"})).code,"busy");
  assert.equal(f.timers.size,0);
});

test("native favorite and health ports stay independent of user selector request; older samples ignored",async()=>{
  const f=fixture();
  const native=[];
  f.host.webkit.messageHandlers.vpnFavorites={postMessage(raw){native.push(JSON.parse(raw));return Promise.resolve(JSON.stringify({ok:true,names:["A"]}));}};
  f.host.webkit.messageHandlers.vpnHealth={postMessage(){return Promise.resolve(JSON.stringify({seq:1,health:null}));}};
  const first=f.bridge.request({op:"read"});
  assert.deepEqual(await f.bridge.favorites("toggle","A"),{ok:true,names:["A"]});
  assert.deepEqual(native,[{op:"toggle",name:"A"}]);
  const seen=[];const unsubscribe=f.bridge.subscribeHealth(r=>seen.push(r.seq));
  f.host.__vpnHealth({seq:2,health:null});
  await f.bridge.refreshHealth();assert.deepEqual(seen,[2]);
  unsubscribe();f.host.__vpnHealth({seq:3,health:null});assert.deepEqual(seen,[2]);
  f.host.__vpnDeliver(f.sent[0].id,{ok:true});await first;
});

test("subscription preference has a fixed independent port and confirmed identity",async()=>{
  const f=fixture(),calls=[];
  let id="";
  f.host.webkit.messageHandlers.vpnProviderChoice={postMessage(raw){const body=JSON.parse(raw);calls.push(body);if(body.op==="set")id=body.id;return Promise.resolve(JSON.stringify({ok:true,id}));}};
  assert.deepEqual(await f.bridge.providerChoice("read"),{ok:true,id:""});
  assert.deepEqual(await f.bridge.providerChoice("set","one"),{ok:true,id:"one"});
  assert.deepEqual(await f.bridge.providerChoice("set",""),{ok:true,id:""});
  assert.deepEqual(calls,[{op:"read"},{op:"set",id:"one"},{op:"set",id:""}]);
  f.host.webkit.messageHandlers.vpnProviderChoice.postMessage=()=>Promise.resolve('{"ok":true,"id":"wrong"}');
  assert.deepEqual(await f.bridge.providerChoice("set","one"),{ok:false});
  assert.deepEqual(await f.bridge.providerChoice("arbitrary"),{ok:false});
});

test("favorites filter uses the native preference port and checks write readback",async()=>{
  const f=fixture(),calls=[];let only=false;
  f.host.webkit.messageHandlers.vpnFavorites={postMessage(raw){const body=JSON.parse(raw);calls.push(body);if(body.op==="setMode")only=body.only;return Promise.resolve(JSON.stringify({ok:true,only}));}};
  assert.deepEqual(await f.bridge.favoritesMode("read"),{ok:true,only:false});
  assert.deepEqual(await f.bridge.favoritesMode("set",true),{ok:true,only:true});
  assert.deepEqual(await f.bridge.favoritesMode("set",false),{ok:true,only:false});
  assert.deepEqual(calls,[{op:"readMode"},{op:"setMode",only:true},{op:"setMode",only:false}]);
  f.host.webkit.messageHandlers.vpnFavorites.postMessage=()=>Promise.resolve('{"ok":true,"only":false}');
  assert.deepEqual(await f.bridge.favoritesMode("set",true),{ok:false});
  assert.deepEqual(await f.bridge.favoritesMode("set","true"),{ok:false});
});
