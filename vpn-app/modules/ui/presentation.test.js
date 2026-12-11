import test from "node:test";
import assert from "node:assert/strict";
import {deriveList,deriveRoute,defaultProvider,selectedFlag,deriveDailyList} from "./presentation.js";
const state={activeProxy:"A",controls:{select:true},providers:[{id:"one",name:"One",nodes:[{name:"A",delay:31}]},{id:"two",name:"Two",nodes:[{name:"B",delay:54}]}],aiSelection:{selected:"AI only",candidates:["A","AI only"]}};
test("independent AI candidates have no fabricated provider or latency",()=>{
  assert.equal(defaultProvider(state),"one");
  const ordinary=deriveList(state,"general","one","",{A:71});
  assert.deepEqual(ordinary.rows,[{name:"A",selected:true,eligible:true,delay:71}]);
  const ai=deriveList(state,"ai","two","",{A:71,"AI only":42});
  assert.equal(ai.count,2);
  assert.deepEqual(ai.rows,[{name:"A",selected:false,eligible:true,delay:null},{name:"AI only",selected:true,eligible:true,delay:null}]);
  assert.deepEqual(deriveList(state,"ai","one","ONLY").rows,[ai.rows[1]]);
  assert.equal(deriveList(state,"general","two","").rows[0].name,"B");
});
test("known partial routes admit only the intended action; unknown requires explicit command",()=>{
  assert.deepEqual(deriveRoute({selected:true,canEnable:false,canDisable:true},false,false),{selected:true,canEnable:false,canDisable:true,degraded:false,nextAction:false});
  assert.equal(deriveRoute({selected:false,canEnable:false,canDisable:true},false,false).nextAction,null);
  assert.deepEqual(deriveRoute({selected:null,canEnable:false,canDisable:true},false,false),{selected:null,canEnable:false,canDisable:true,degraded:false,nextAction:null});
  assert.equal(deriveRoute({selected:true,canEnable:true,canDisable:true},false,true).nextAction,null);
  assert.deepEqual(deriveRoute({selected:true,canEnable:true,canDisable:true},true,false),{selected:null,canEnable:false,canDisable:false,degraded:false,nextAction:null});
  assert.deepEqual(deriveRoute(undefined,false,false),{selected:null,canEnable:false,canDisable:false,degraded:false,nextAction:null});
});

test("automatic subscription chooses an eligible node before an empty provider",()=>{
  const mixed={...state,activeProxy:null,providers:[{id:"empty",nodes:[]},...state.providers]};
  assert.equal(defaultProvider(mixed),"one");
  assert.equal(defaultProvider({...mixed,activeProxy:"B"}),"two");
  assert.equal(defaultProvider({...mixed,providers:[mixed.providers[0]]}),"empty");
});
test("selected route without an eligible node remains disableable and is degraded",()=>{
  const bad={selected:true,canEnable:false,canDisable:true,reason:"node"};
  const route=deriveRoute(bad,false,false);
  assert.equal(route.degraded,true);
  assert.equal(route.nextAction,false);
  assert.equal(deriveRoute({...bad,selected:false},false,false).degraded,false);
  assert.equal(deriveRoute(bad,true,false).degraded,false);
});

test("selected country flag follows the authoritative node and independent scope",()=>{
  const sample={...state,activeProxy:"🇫🇮 Finland",providers:[{id:"one",nodes:[{name:"🇫🇮 Finland"}]}],aiSelection:{selected:"🇩🇪 Germany",candidates:["🇩🇪 Germany","AI only"]}};
  assert.equal(selectedFlag(sample,"general",false),"🇫🇮");
  assert.equal(selectedFlag(sample,"ai",false),"🇩🇪");
  assert.equal(selectedFlag(sample,"general",true),"");
  assert.equal(selectedFlag({...sample,activeProxy:"🇺🇸 unavailable"},"general",false),"");
  assert.equal(selectedFlag({...sample,aiSelection:{...sample.aiSelection,selected:"AI only"}},"ai",false),"");
  assert.equal(selectedFlag(null,"general",false),"");
});

test("daily list defaults to every provider, deduplicates selector names and keeps selected visible in favorites",()=>{
  const mixed={...state,activeProxy:"B",providers:[...state.providers,{id:"three",name:"Third",nodes:[{name:"A",delay:99},{name:"C",delay:60}]}]};
  assert.deepEqual(deriveDailyList(mixed,"",false,["C"]).rows.map(n=>n.name),["A","B","C"]);
  assert.deepEqual(deriveDailyList(mixed,"one",false,["C"]).rows.map(n=>n.name),["A"]);
  const favorites=deriveDailyList(mixed,"one",true,["C","gone"]);
  assert.deepEqual(favorites.rows.map(n=>[n.name,n.selected,n.favorite]),[["B",true,false],["C",false,true]]);
  assert.equal(deriveDailyList(mixed,"",true,[]).rows[0].name,"B");
});
