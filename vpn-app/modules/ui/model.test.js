import test from "node:test";
import assert from "node:assert/strict";
import {initialModel,transition,selectedProvider,commandKey} from "./model.js";
const snapshot={activeProxy:null,providers:[{id:"empty",nodes:[]},{id:"one",nodes:[{name:"A"}]}]};
const start=(m,command)=>transition(m,{type:"start",command});
const settle=(m,command,result)=>transition(m,{type:"settled",command,result});
test("request identity, single flight and stale versus measurement-only failure",()=>{
  const read={op:"read"},probe={op:"probe"},off={op:"aiPower",enabled:false},on={op:"aiPower",enabled:true};
  let m=start(initialModel,read);
  assert.equal(start(m,off),m);
  assert.equal(settle(m,off,{ok:true,state:snapshot}),m);
  m=settle(m,read,{ok:true,state:snapshot});
  assert.equal(selectedProvider(m),"one");
  m=transition(m,{type:"provider",id:"empty"});assert.equal(selectedProvider(m),"empty");
  m=settle(start(m,probe),probe,{ok:false,scope:"probe",state:snapshot,code:"api"});
  assert.equal(m.error,null);assert.equal(m.probeError,"api");assert.equal(selectedProvider(m),"empty");
  m=start(m,off);assert.notEqual(commandKey(m.pending),commandKey(on));
  m=settle(m,off,{ok:false,code:"unconfirmed"});assert.equal(m.error,"unconfirmed");assert.equal(m.snapshot,snapshot);
  m=settle(start(m,read),read,{ok:true,state:snapshot});assert.equal(m.error,null);assert.equal(m.probeError,null);assert.equal(m.pending,null);
  assert.equal(selectedProvider(m),"empty");
});
test("vanished explicit subscription returns to automatic choice",()=>{
  const read={op:"read"};
  const m=settle(start({...initialModel,providerChoice:"gone"},read),read,{ok:true,state:snapshot});
  assert.equal(m.providerChoice,null);assert.equal(selectedProvider(m),"one");
});
