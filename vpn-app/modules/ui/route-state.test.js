import test from "node:test";
import assert from "node:assert/strict";
import {routePresentation} from "./route-state.js";
const state={mode:"rule",controlsReady:true,generalGate:{selected:"PROXY"},aiGate:{selected:"AI-NODES"},enabled:false,aiEnabled:false};
test("configured route with unavailable node stays selected and degraded",()=>{
  for(const op of ["power","aiPower"])assert.deepEqual(routePresentation(state,op),{selected:true,degraded:true});
});
test("explicit Direct and Reject are separate from degraded proxy and bypassed rules",()=>{
  const disabled={...state,generalGate:{selected:"DIRECT"},aiGate:{selected:"REJECT"}};
  for(const op of ["power","aiPower"]) {
    assert.deepEqual(routePresentation(disabled,op),{selected:false,degraded:false});
    assert.deepEqual(routePresentation({...disabled,mode:"global"},op),{selected:null,degraded:false});
  }
});
