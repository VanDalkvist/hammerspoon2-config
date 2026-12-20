const assert=require("node:assert/strict"),{createJobActions}=require("../modules/job-actions.js"),{createPublisher}=require("../modules/varc-publisher.js");
(async()=>{
 let tasks=[],changes=0;
 const hs={task:{create(bin,args,finish,environment,output){const t={bin,args,finish,environment,output,start(){},closeInput(){},kill9(){}};tasks.push(t);return t;}},timer:{doAfter(){return {stop(){}}}}};
 const publisher=createPublisher({hs,executable:"/fixture/varc",environment:{PATH:"/fixture/bin"}});
 const {createVarcSeed}=await import("@vanya/arc-sdk/seeds");
 const catalog={
  import:{id:"import",command:"import",manualStart:true},
  enrich:{id:"enrich",command:"enrich",manualStart:true},
  "import-180d":{id:"import-180d",command:"import",manualStart:true},
  "publish-90d":{id:"publish-90d",command:"snapshot",manualStart:true},
  "publish-180d":{id:"publish-180d",command:"snapshot",manualStart:true}
 };
 const resolveFermaJob=id=>catalog[id];
 const controls=createJobActions(hs,()=>changes++,{publisher,createVarcSeed,resolveFermaJob});
 assert.equal(controls.action("import","Already running").run,undefined);
 assert.equal(controls.action("invalid",null),null);
 const action=controls.action("enrich",null);assert.equal(action.run(),"Requesting launch");assert.equal(action.run(),"Action unavailable");
 assert.equal(tasks[0].bin,"/usr/bin/uuidgen");const id="12345678-1234-4234-8234-123456789abc";
 tasks[0].output("stdout",id);tasks[0].finish(0);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(tasks[1].bin,"/fixture/varc");assert.deepEqual(tasks[1].args.slice(0,2),["publish","--input"]);
 assert.deepEqual(JSON.parse(tasks[1].args[2]),{specversion:"1.0",id,source:"urn:hammerspoon",type:"ferma.enrich.requested",data:{workers:1,batch:500,batches:1}});
 tasks[1].output("stdout",JSON.stringify({status:"accepted",id}));tasks[1].finish(0);await new Promise(resolve=>setImmediate(resolve));
 assert.ok(controls.decorate({rows:[{jobId:"enrich",detail:"waiting"}]}).rows[0].detail.includes("Launch requested"));
 assert.ok(changes>=2);
 const again=controls.action("import",null);again.run();assert.ok(tasks[2].args[1].includes("run-job.cjs"));tasks[2].output("stdout",'{"status":"unavailable","reason":"scheduler_update_required"}');tasks[2].finish(0);assert.ok(controls.decorate({rows:[{jobId:"import"}]}).rows[0].detail.includes("Update scheduler before launch"));
 assert.equal(createJobActions(hs,()=>{},{resolveFermaJob}).action("enrich",null).reason,"vArc Publisher unavailable");
 for(const [id,kind] of [["import-180d","import"],["publish-180d","snapshot"],["publish-90d","snapshot"]]){
  const start=controls.action(id,null,"verified-status",kind);
  assert(start.run);
  assert.equal(controls.action(id,null,null,kind==="import"?"snapshot":"import"),null);
  start.run();assert.equal(tasks.at(-1).args.at(-1),id);
  assert.equal(start.run(),"Action unavailable");
  tasks.at(-1).output("stdout",'{"status":"busy"}');tasks.at(-1).finish(0);
  assert(controls.decorate({rows:[{jobId:id,runIdentity:"verified-status"}]}).rows[0].detail.includes("Already running"));
 }
 catalog["publish-180d"].manualStart=false;
 assert.equal(controls.action("publish-180d",null),null);
 console.log("Manual action adapter PASS");
})().catch(error=>{console.error(error);process.exitCode=1;});

assert.equal(createJobActions({}).action("import-90d",null),null);
assert.equal(createJobActions({}).action("backup",null,null,"import"),null);
