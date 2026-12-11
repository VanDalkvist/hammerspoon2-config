import test from "node:test";
import assert from "node:assert/strict";
import {createCommandHandler,parseCommand} from "./index.mjs";
const signal=new AbortController().signal;
test("only fixed safe actions accepted; global routing and arbitrary endpoints rejected",async()=>{
  for(const command of [{op:"mode",mode:"direct"},{op:"select",name:"A",group:"GLOBAL"},{op:"power",enabled:"true"},{op:"read",path:"/configs"},{op:"select",name:"\n"}])
    assert.equal(parseCommand(command),null);
  const execute=createCommandHandler({});
  assert.deepEqual(await execute({op:"mode",mode:"global"},signal),{ok:false,code:"invalid"});
});
test("delegates exact inputs to injected service and returns confirmed state",async()=>{
  const calls=[],state={mode:"rule",activeProxy:"Unicode 🧪"};
  const execute=createCommandHandler({select:async(n,s)=>{calls.push([n,s]);return state;}});
  assert.deepEqual(await execute({op:"select",name:"Unicode 🧪"},signal),{ok:true,state});
  assert.deepEqual(calls,[["Unicode 🧪",signal]]);
});
test("conflict and error details are sanitized; no automatic retry",async()=>{
  let calls=0;
  const execute=createCommandHandler({select:async()=>{calls++;throw Object.assign(Error("synthetic secret"),{code:"conflict"});}});
  assert.deepEqual(await execute({op:"select",name:"A"},signal),{ok:false,code:"unconfirmed"});
  assert.equal(calls,1);
});
test("probe returns observed latency and fresh snapshot",async()=>{
  const execute=createCommandHandler({probe:async()=>({kind:"measured",state:{mode:"rule"},delays:{A:12,B:null}})});
  assert.deepEqual(await execute({op:"probe"},signal),{ok:true,state:{mode:"rule"},delays:{A:12,B:null}});
});

test("retired gate capabilities are rejected before reaching service",async()=>{
  let calls=0;
  const execute=createCommandHandler({selectAi:async()=>{calls++},power:async()=>{calls++},aiPower:async()=>{calls++}});
  for(const command of [{op:"selectAi",name:"Demo"},{op:"power",enabled:false},{op:"aiPower",enabled:true}]){
    assert.equal(parseCommand(command),null);assert.deepEqual(await execute(command,signal),{ok:false,code:"invalid"});
  }
  assert.equal(calls,0);
});

test("only measurement failure with fresh snapshot is scoped to probe; failed refresh is not",async()=>{
  const state={mode:"rule"},cause=Object.assign(Error("private fixture"),{code:"api"});
  const partial=createCommandHandler({probe:async()=>({kind:"measurement_failed",state,cause})});
  assert.deepEqual(await partial({op:"probe"},signal),{ok:false,scope:"probe",state,code:"api"});
  const failed=createCommandHandler({probe:async()=>{throw Object.assign(Error("private fixture"),{code:"offline"});}});
  assert.deepEqual(await failed({op:"probe"},signal),{ok:false,code:"offline"});
});

test("health is a payload-free read capability delegated to provider",async()=>{
  const state={mode:"rule"},health={selected:"A",delay:31,node:"ok",direct:"failed"};
  const execute=createCommandHandler({health:async s=>{assert.equal(s,signal);return {state,health};}});
  assert.deepEqual(await execute({op:"health"},signal),{ok:true,state,health});
  assert.equal(parseCommand({op:"health",url:"http://example.test"}),null);
});

test("subscription refresh is scoped, validates the id and returns partial readback",async()=>{
  const state={mode:"rule"},outcomes=[{id:"one",status:"updated"},{id:"two",status:"unconfirmed"}];
  const execute=createCommandHandler({refreshSubscriptions:async(id,s)=>{assert.equal(id,null);assert.equal(s,signal);return {state,outcomes};}});
  assert.deepEqual(await execute({op:"refreshSubscriptions",id:null},signal),{ok:false,scope:"refreshSubscriptions",state,outcomes,code:"unconfirmed"});
  assert.equal(parseCommand({op:"refreshSubscriptions",id:"a",url:"https://example.test"}),null);
  assert.equal(parseCommand({op:"refreshSubscriptions",id:"\n"}),null);
});
