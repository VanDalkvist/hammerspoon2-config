import test from "node:test";
import assert from "node:assert/strict";
import {routePresentation} from "./route-state.js";
const control={selected:true,canEnable:false,canDisable:true,reason:"node"};
const state={controls:{general:control,ai:control},enabled:false,aiEnabled:false};
test("configured route without eligible node stays selected and can be disabled",()=>{
  for(const op of ["power","aiPower"])assert.deepEqual(routePresentation(state,op),{...control,degraded:true});
});
test("independent routes and unavailable selection are projected from provider policy",()=>{
  const general={selected:false,canEnable:true,canDisable:true,reason:null};
  const ai={selected:null,canEnable:false,canDisable:false,reason:"gate"};
  const partial={...state,controls:{general,ai}};
  assert.deepEqual(routePresentation(partial,"power"),{...general,degraded:false});
  assert.deepEqual(routePresentation(partial,"aiPower"),{...ai,degraded:false});
  assert.equal(routePresentation(null,"power").selected,null);
});
