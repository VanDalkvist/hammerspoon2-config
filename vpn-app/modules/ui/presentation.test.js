import test from "node:test";
import assert from "node:assert/strict";
import {deriveDailyList,deriveHealth,rowMeasurement,needsPinnedRow,subscriptionLabel,refreshScope} from "./presentation.js";
const state={mode:"rule",tunEnabled:true,activeProxy:"A",controls:{select:true},providers:[{id:"one",name:"One",nodes:[{name:"A",delay:31}]},{id:"two",name:"Two",nodes:[{name:"B",delay:54}]}]};
test("daily list defaults to every provider, deduplicates selector names and keeps selected visible in favorites",()=>{
  const mixed={...state,activeProxy:"B",providers:[...state.providers,{id:"three",name:"Third",nodes:[{name:"A",delay:99},{name:"C",delay:60}]}]};
  assert.deepEqual(deriveDailyList(mixed,"",false,["C"]).rows.map(n=>n.name),["A","B","C"]);
  assert.deepEqual(deriveDailyList(mixed,"one",false,["C"]).rows.map(n=>n.name),["A"]);
  const favorites=deriveDailyList(mixed,"one",true,["C","gone"]);
  assert.deepEqual(favorites.rows.map(n=>[n.name,n.selected,n.favorite]),[["B",true,false],["C",false,true]]);
  assert.equal(deriveDailyList(mixed,"",true,[]).rows[0].name,"B");
});

test("empty explicit provider, missing saved node and missing selector are honest",()=>{
  const mixed={...state,activeProxy:null,controls:{select:false},providers:[{id:"empty",nodes:[]},...state.providers]};
  assert.equal(deriveDailyList(mixed,"empty",false,[]).rows.length,0);
  assert.equal(deriveDailyList(mixed,"",true,["missing"]).rows.length,0);
  assert.ok(deriveDailyList(mixed,"",false,[]).rows.every(n=>!n.eligible));
});
test("fresh health is tied to confirmed node, age and rule/TUN state",()=>{
  const sample={...state,activeProxy:"🇫🇮 A",providers:[{id:"one",nodes:[{name:"🇫🇮 A"}]}]};
  const receipt={at:1000,health:{selected:"🇫🇮 A",delay:123,node:"ok",direct:"failed"}};
  assert.deepEqual(deriveHealth(sample,receipt,false,null,2000),{name:"🇫🇮 A",flag:"🇫🇮",direct:"failed",node:"ok",delay:123});
  assert.equal(deriveHealth(sample,receipt,false,null,77000).delay,null);
  assert.equal(deriveHealth(sample,receipt,false,null,77000).direct,"unknown");
  assert.equal(deriveHealth(sample,receipt,true,null,2000).flag,"");
  assert.equal(deriveHealth(sample,receipt,false,{op:"select"},2000).delay,null);
  assert.equal(deriveHealth({...sample,mode:"direct"},receipt,false,null,2000).delay,null);
  assert.equal(deriveHealth({...sample,tunEnabled:false},receipt,false,null,2000).delay,null);
  assert.equal(deriveHealth(sample,{...receipt,health:{...receipt.health,selected:"other"}},false,null,2000).node,"unknown");
  assert.equal(deriveHealth(null,null,false,null,2000).direct,"unknown");
});

test("selected node failure keeps its list latency without claiming live health",()=>{
  const row={name:"A",selected:true,delay:54},failed={node:"failed",delay:null};
  assert.deepEqual(rowMeasurement(row,failed,null,{}),{delay:54,source:"provider"});
  assert.deepEqual(rowMeasurement(row,failed,{A:91},{}),{delay:91,source:"manual"});
  assert.deepEqual(rowMeasurement({...row,delay:null},failed,null,{A:54}),{delay:54,source:"lastKnown"});
  assert.deepEqual(rowMeasurement({...row,selected:false,delay:null},failed,null,{A:54}),{delay:54,source:"lastKnown"});
  assert.deepEqual(rowMeasurement(row,failed,{A:null},{A:54}),{delay:null,source:"manual"});
  assert.deepEqual(rowMeasurement(row,{node:"ok",delay:125},null,{}),{delay:125,source:"live"});
});
test("pin only a fully clipped row and use counts and exact HTTP scope",()=>{
  assert.equal(needsPinnedRow(12,43,43,540),true);
  assert.equal(needsPinnedRow(539,570,43,540),false);
  assert.equal(needsPinnedRow(540,571,43,540),true);
  assert.equal(needsPinnedRow(0,0,0,0),false);
  assert.equal(subscriptionLabel("Все подписки",30),"Все подписки (30)");
  const mixed={providers:[{id:"one",refreshable:true},{id:"two"}]};
  assert.deepEqual(refreshScope(mixed,"one",false,false),{id:"one",available:true});
  assert.deepEqual(refreshScope(mixed,"two",false,false),{id:"two",available:false});
  assert.deepEqual(refreshScope(mixed,"two",true,false),{id:null,available:true});
});
