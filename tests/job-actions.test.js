const assert=require("node:assert/strict"),{createJobActions}=require("../modules/job-actions.js");
let tasks=[],changes=0;
const hs={task:{create(bin,args,finish,_,output){const t={args,finish,output,start(){},closeInput(){},kill9(){}};tasks.push(t);return t;}},timer:{doAfter(){return {stop(){}}}}};
const controls=createJobActions(hs,()=>changes++);
assert.equal(controls.action("import","Already running").run,undefined);
assert.equal(controls.action("invalid",null).run,undefined);
const action=controls.action("enrich",null);
assert.equal(action.kind,"run");assert.equal(action.run(),"Requesting launch");assert.equal(action.run(),"Action unavailable");
assert.equal(tasks.length,1);assert.equal(tasks[0].args.at(-1),"varc-publish");assert.ok(tasks[0].args[1].includes("ferma.enrich.requested"));assert.ok(tasks[0].args[1].includes("runtime publish --input"));assert.ok(!tasks[0].args[1].includes("run-job.cjs"));
assert.equal(controls.action("enrich",null).reason,"Requesting launch");
tasks[0].output("stdout",'{"status":"accepted"}');tasks[0].finish(0);
assert.ok(controls.decorate({rows:[{detail:"waiting"}]},["enrich"]).rows[0].detail.includes("Event published · execution unconfirmed"));
assert.ok(changes>=2);
console.log("Manual action adapter PASS");

const again=controls.action("import",null);again.run();assert.ok(tasks[1].args[1].includes("run-job.cjs"));tasks[1].output("stdout",'{"status":"unavailable","reason":"scheduler_update_required"}');tasks[1].finish(0);assert.ok(controls.decorate({rows:[{}]},["import"]).rows[0].detail.includes("Update scheduler before launch"));
