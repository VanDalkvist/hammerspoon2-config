import test from "node:test";
import assert from "node:assert/strict";
import {sameOrder,moveOrder,moveBy,needsApply} from "./order.js";
const original=Object.freeze(["vpn","pm2","brave","ssd","ram"]);
test("drag moves across the full list and does not mutate the source",()=>{
  assert.deepEqual(moveOrder(original,"vpn","ram"),["pm2","brave","ssd","ram","vpn"]);
  assert.deepEqual(moveOrder(original,"ram","vpn"),["ram","vpn","pm2","brave","ssd"]);
  assert.deepEqual(original,["vpn","pm2","brave","ssd","ram"]);
});
test("invalid/cancelled drag leaves order unchanged",()=>{
  assert.equal(moveOrder(original,"vpn","vpn"),original);
  assert.equal(moveOrder(original,"missing","ram"),original);
  assert.equal(moveOrder(original,"vpn","missing"),original);
});
test("keyboard moves one place and clamps at list edges",()=>{
  assert.deepEqual(moveBy(original,"pm2",-1),["pm2","vpn","brave","ssd","ram"]);
  assert.deepEqual(moveBy(original,"pm2",1),["vpn","brave","pm2","ssd","ram"]);
  assert.equal(moveBy(original,"vpn",-1),original);
  assert.equal(moveBy(original,"ram",1),original);
  assert.equal(sameOrder(original,[...original]),true);
  assert.equal(sameOrder(original,moveBy(original,"pm2",1)),false);
});
test("saved and running order are independent after a failed reload",()=>{
  const changed=moveBy(original,"pm2",1);
  assert.equal(needsApply(changed,changed,original),true);
  assert.equal(needsApply(original,changed,original),true);
  assert.equal(needsApply(original,original,original),false);
});

test("gear can be dragged or keyboard moved like any tool",()=>{
  const order=["manager",...original];
  assert.deepEqual(moveOrder(order,"manager","ram"),[...original,"manager"]);
  assert.deepEqual(moveBy(order,"manager",1),["vpn","manager","pm2","brave","ssd","ram"]);
});
