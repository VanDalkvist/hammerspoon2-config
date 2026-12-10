import test from "node:test";
import assert from "node:assert/strict";
import {createVpnController,parseCommand,projectGroup} from "./index.mjs";

function fixture({mode="rule",selected="A",failWrite=false,ignoreWrite=false,failGroup=false}={}) {
  const calls=[];
  const request=async (path,signal,method="GET",body)=>{
    calls.push({path,method,body});
    if (method==="PATCH") {if(!ignoreWrite)mode=body.mode;if(failWrite)throw Error("lost");return null;}
    if (method==="PUT") {if(!ignoreWrite)selected=body.name;if(failWrite)throw Error("lost");return null;}
    if(path==="/configs")return {mode,tun:{enable:true},secret:"synthetic"};
    if(failGroup)throw Error("missing");
    return {type:"Selector",now:selected,all:["A","B / 🧪","A"],secret:"synthetic"};
  };
  return {calls,...createVpnController({request,ruleGroup:"PROXY / test"})};
}
const signal=new AbortController().signal;
test("projection and direct mode avoid raw configuration and unnecessary group request",async()=>{
  const f=fixture({mode:"direct"});
  assert.deepEqual(await f.execute({op:"read"},signal),{ok:true,state:{mode:"direct",tunEnabled:true,group:null,groupUnavailable:false}});
  assert.equal(f.calls.length,1);
  assert.deepEqual(projectGroup({type:"Selector",now:"A",all:["A","A","B"]},"P").candidates,["A","B"]);
});
test("manual selection verifies readback and encodes group path",async()=>{
  const f=fixture();
  const r=await f.execute({op:"select",expectedMode:"rule",group:"PROXY / test",name:"B / 🧪"},signal);
  assert.equal(r.ok,true);assert.equal(r.state.group.selected,"B / 🧪");
  assert.deepEqual(f.calls.filter(c=>c.method==="PUT"),[{path:"/proxies/PROXY%20%2F%20test",method:"PUT",body:{name:"B / 🧪"}}]);
  assert.equal(JSON.stringify(r).includes("secret"),false);
});
test("stale group or mode and unsupported actions cannot write",async()=>{
  const f=fixture();
  for(const c of [{op:"select",expectedMode:"global",group:"GLOBAL",name:"A"},{op:"select",expectedMode:"rule",group:"PROXY / test",name:"missing"}])
    assert.equal((await f.execute(c,signal)).code,"stale");
  assert.equal(parseCommand({op:"restart"}),null);
  assert.equal(parseCommand({op:"read",path:"/configs"}),null);
  assert.ok(f.calls.every(c=>c.method==="GET"));
});
test("lost acknowledgement reconciles through readback; unconfirmed write is never repeated",async()=>{
  for(const ignoreWrite of [false,true]){
    const f=fixture({failWrite:true,ignoreWrite});
    const r=await f.execute({op:"mode",expectedMode:"rule",mode:"global"},signal);
    assert.equal(r.ok,!ignoreWrite);
    if(ignoreWrite)assert.equal(r.code,"unconfirmed");
    else assert.equal(r.state.group.name,"GLOBAL");
    assert.equal(f.calls.filter(c=>c.method==="PATCH").length,1);
  }
});
test("unavailable selector preserves routing mode controls",async()=>{
  const f=fixture({failGroup:true});
  const read=await f.execute({op:"read"},signal);
  assert.equal(read.state.groupUnavailable,true);
  const r=await f.execute({op:"mode",expectedMode:"rule",mode:"direct"},signal);
  assert.equal(r.state.mode,"direct");
});
test("same selection and mode are no-op",async()=>{
  const f=fixture();
  assert.equal((await f.execute({op:"select",expectedMode:"rule",group:"PROXY / test",name:"A"},signal)).ok,true);
  assert.equal((await f.execute({op:"mode",expectedMode:"rule",mode:"rule"},signal)).ok,true);
  assert.ok(f.calls.every(c=>c.method==="GET"));
});
