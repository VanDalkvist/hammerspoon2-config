import test from "node:test";
import assert from "node:assert/strict";
import {initialModel,transition,selectedProvider,commandKey} from "./model.js";
const snapshot={activeProxy:"A",providers:[{id:"one",nodes:[{name:"A"}]},{id:"two",nodes:[{name:"B"}]}]};
const start=(m,command)=>transition(m,{type:"start",command});
const settle=(m,command,result)=>transition(m,{type:"settled",command,result});
const health=(m,receipt)=>transition(m,{type:"health",receipt});
test("default all, explicit provider, vanished provider and single-flight",()=>{
  const read={op:"read"},pick={op:"select",name:"B"};
  let m=start(initialModel,read);
  assert.equal(start(m,pick),m);assert.equal(settle(m,pick,{ok:true,state:snapshot}),m);
  m=settle(m,read,{ok:true,state:snapshot});assert.equal(selectedProvider(m),"");
  m=transition(m,{type:"provider",id:"two"});assert.equal(selectedProvider(m),"two");
  m=start(m,pick);assert.equal(commandKey(m.pending),"select:B");
  m=settle(m,pick,{ok:false,code:"unconfirmed"});assert.equal(m.error,"unconfirmed");assert.equal(m.snapshot,snapshot);
  m=settle(start(m,read),read,{ok:true,state:{...snapshot,providers:[snapshot.providers[0]]}});
  assert.equal(selectedProvider(m),"");assert.equal(m.error,null);
});
test("health observations cannot replace pending mutation or newer receipt; failure recovers from next snapshot",()=>{
  const read={op:"read"},pick={op:"select",name:"B"};
  let m=settle(start(initialModel,read),read,{ok:true,state:snapshot});
  m=start(m,pick);
  m=health(m,{seq:1,state:{...snapshot,activeProxy:"A"}});
  assert.equal(m.snapshot,snapshot);assert.equal(m.pending,pick);
  m=settle(m,pick,{ok:true,state:{...snapshot,activeProxy:"B"}});
  assert.equal(m.snapshot.activeProxy,"B");
  assert.equal(health(m,{seq:1,state:snapshot}),m);
  m=health(m,{seq:2,state:null,error:"offline"});assert.equal(m.error,"offline");
  m=health(m,{seq:3,state:snapshot,error:null});assert.equal(m.error,null);assert.equal(m.snapshot.activeProxy,"A");
});

test("background read restores observation without erasing selection or partial refresh outcome; manual probe survives polling",()=>{
  const pick={op:"select",name:"B"},probe={op:"probe"},refresh={op:"refreshSubscriptions",id:null};
  let m=settle(start(initialModel,pick),pick,{ok:false,code:"unconfirmed"});
  m=health(m,{seq:1,state:snapshot});
  assert.equal(m.error,null);assert.equal(m.outcomes.select.code,"unconfirmed");
  m=settle(start(m,probe),probe,{ok:true,state:snapshot,delays:{A:42}});
  m=health(m,{seq:2,state:snapshot});assert.equal(m.delays.A,42);
  m=start(m,refresh);assert.equal(m.delays,null);
  m=settle(m,refresh,{ok:false,scope:"refreshSubscriptions",state:snapshot,outcomes:[{id:"one",status:"updated"},{id:"two",status:"unconfirmed"}],code:"unconfirmed"});
  assert.equal(m.error,null);m=health(m,{seq:3,state:snapshot});
  assert.equal(m.outcomes.refreshSubscriptions.items.length,2);
  assert.equal(m.outcomes.select.code,"unconfirmed");
  m=transition(m,{type:"dismiss",op:"select"});assert.equal(m.outcomes.select,undefined);
});

test("retain numeric history if the selected node readback replaces it with null; clear on refresh",()=>{
  const read={op:"read"},pick={op:"select",name:"B"},refresh={op:"refreshSubscriptions",id:null};
  const first={...snapshot,providers:[{id:"one",nodes:[{name:"A",delay:31}]},{id:"two",nodes:[{name:"B",delay:54}]}]};
  let m=settle(start(initialModel,read),read,{ok:true,state:first});
  const after={...first,activeProxy:"B",providers:[first.providers[0],{id:"two",nodes:[{name:"B",delay:null}]}]};
  m=settle(start(m,pick),pick,{ok:true,state:after});
  m=health(m,{seq:1,state:after,health:{selected:"B",node:"failed",delay:null}});
  assert.equal(m.lastKnown.B,54);
  m=start(m,refresh);assert.deepEqual(m.lastKnown,{});assert.equal(m.receipt.health,null);
  m=settle(m,refresh,{ok:true,scope:"refreshSubscriptions",state:after,outcomes:[{id:"two",status:"updated"}]});
  assert.equal(Object.hasOwn(m.lastKnown,"B"),false);
});

test("new authoritative history supersedes manual failure and vanished nodes do not inherit stale override",()=>{
  const read={op:"read"},probe={op:"probe"};
  const first={...snapshot,providers:[{id:"one",nodes:[{name:"A",delay:null,measuredAt:1000}]},{id:"two",nodes:[{name:"B",delay:31,measuredAt:1000}]}]};
  let m=settle(start(initialModel,read),read,{ok:true,state:first});
  m=settle(start(m,probe),probe,{ok:true,state:first,delays:{A:null,B:42}});
  const newer={...first,providers:[{id:"one",nodes:[{name:"A",delay:75,measuredAt:2000}]},first.providers[1]]};
  m=health(m,{seq:1,state:newer});assert.equal(Object.hasOwn(m.delays,"A"),false);assert.equal(m.delays.B,42);
  m=health(m,{seq:2,state:{...newer,providers:[newer.providers[0]]}});
  m=health(m,{seq:3,state:newer});assert.equal(Object.hasOwn(m.delays,"B"),false);
});

test("saved subscription survives observations before inventory and temporary disappearance",()=>{
  let m=transition(initialModel,{type:"provider",id:"two"});
  assert.equal(selectedProvider(m),"");
  m=health(m,{seq:1,state:snapshot});assert.equal(selectedProvider(m),"two");
  m=health(m,{seq:2,state:{...snapshot,providers:[snapshot.providers[0]]}});
  assert.equal(selectedProvider(m),"");assert.equal(m.providerChoice,"two");
  m=health(m,{seq:3,state:snapshot});assert.equal(selectedProvider(m),"two");
  m=transition(m,{type:"provider",id:""});assert.equal(selectedProvider(m),"");
  m=health(m,{seq:4,state:snapshot});assert.equal(selectedProvider(m),"");
});
