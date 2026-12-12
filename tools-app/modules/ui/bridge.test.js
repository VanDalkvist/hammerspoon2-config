import test from "node:test";
import assert from "node:assert/strict";
import {createBridge} from "./bridge.js";
const order=["vpn","ram"],labels={vpn:"VPN",ram:"RAM"};
const host=respond=>({webkit:{messageHandlers:{toolsOrder:{postMessage:async raw=>JSON.stringify(await respond(JSON.parse(raw)))}}}});
test("read and apply use only the fixed native message contract",async()=>{
  const requests=[],controller=createBridge(host(req=>{requests.push(req);return req.op==="read"?{ok:true,order,bootOrder:order,labels,pending:false}:{ok:true,order:req.order,scheduled:true};}));
  assert.deepEqual((await controller.read()).order,order);
  assert.equal((await controller.apply(["ram","vpn"])).scheduled,true);
  assert.deepEqual(requests,[{op:"read"},{op:"apply",order:["ram","vpn"]}]);
});
test("bridge rejects incomplete read or unconfirmed order",async()=>{
  const a=createBridge(host(()=>({ok:true,order,bootOrder:["vpn"],labels,pending:false})));
  assert.equal((await a.read()).code,"invalid_response");
  const b=createBridge(host(()=>({ok:true,order,scheduled:true})));
  assert.equal((await b.apply(["ram","vpn"])).code,"invalid_response");
});
test("native storage error remains distinct from missing WebKit transport",async()=>{
  const a=createBridge(host(()=>({ok:false,code:"reload_unavailable",saved:true,order})));
  assert.equal((await a.apply(order)).saved,true);
  assert.equal((await a.apply(["ram","vpn"])).code,"invalid_response");
  const b=createBridge({});
  assert.equal((await b.read()).code,"bridge_unavailable");
});
