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
