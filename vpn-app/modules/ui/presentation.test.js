import test from "node:test";
import assert from "node:assert/strict";
import {deriveList,deriveRoute,defaultProvider} from "./presentation.js";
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
  assert.deepEqual(deriveRoute({selected:true,canEnable:false,canDisable:true},false,false),{selected:true,canEnable:false,canDisable:true,nextAction:false});
  assert.equal(deriveRoute({selected:false,canEnable:false,canDisable:true},false,false).nextAction,null);
  assert.deepEqual(deriveRoute({selected:null,canEnable:false,canDisable:true},false,false),{selected:null,canEnable:false,canDisable:true,nextAction:null});
  assert.equal(deriveRoute({selected:true,canEnable:true,canDisable:true},false,true).nextAction,null);
  assert.deepEqual(deriveRoute({selected:true,canEnable:true,canDisable:true},true,false),{selected:null,canEnable:false,canDisable:false,nextAction:null});
  assert.deepEqual(deriveRoute(undefined,false,false),{selected:null,canEnable:false,canDisable:false,nextAction:null});
});
