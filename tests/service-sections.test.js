const assert=require("node:assert/strict"),{groups,projectSections}=require("../modules/service-sections.js");
const services=groups.flatMap(g=>g.services.map(([name])=>({name,status:"online",memory:1048576,cpu:0,restarts:0})));
let calls=0;const action={kind:"run",label:"Run",run:()=>"accepted"};
const p=projectSections(services,true,{ferma:(rows,fresh)=>{calls++;assert.equal(rows.length,3);assert.equal(fresh,true);return {rows:[{label:"Enrich",ratio:.25,action}]};}});
assert.deepEqual(p.map(s=>s.title),["Ferma","Telegram","Data Pipes","Brain","Backup","Local Backup","Maintenance"]);
assert.deepEqual(p.map(s=>s.headingStatus),["3/3","2/2","1/1","1/1","1/1","1/1","1/1"]);
assert.equal(calls,1);assert.equal(p[0].rows[0].action,action);assert.equal(p[0].rows[0].ratio,.25);
assert.equal(p[1].rows[0].value,"Process online");assert.equal(p[1].rows[1].label,"Headless");assert.equal(p[2].rows[0].detail,"Collection / publication result unknown");
const extra=projectSections([...services,{name:"extra",status:"stopped"}],true);assert.equal(extra.at(-1).title,"Other");assert.equal(extra.at(-1).rows[0].label,"extra");
assert.equal(projectSections([],true)[0].headingStatus,"0/3");
assert.equal(projectSections(services,false)[0].headingStatus,"—");assert.equal(projectSections(services,false)[1].rows[0].value,"Unknown");
assert.throws(()=>projectSections(services,true,{},[...groups,{id:"duplicate",title:"Duplicate",services:[["ferma-import","Import"]]}]),/Duplicate service membership/);
const future=projectSections([...services,{name:"new-job",status:"online",memory:0}],true,{},[...groups,{id:"future",title:"Future",services:[["new-job","New job"]]}]);assert.equal(future.at(-1).title,"Future");
console.log("PM2 section membership and extensibility PASS");

const {serviceState}=require("../modules/service-sections.js");
const live=[{name:"varc-backup",status:"online"}];
const blocked=[{rows:[{label:"Backup",value:"Blocked",tone:"critical"}]}];
assert.equal(serviceState(live,true,true,blocked).state.label,"Attention");
assert.equal(serviceState(live,true,true,[{rows:[{tone:"unknown"}]}]).state.label,"Status unknown");
assert.equal(serviceState(live,false,true,blocked).state.label,"Stale");
assert.equal(serviceState(live,true,true,[{rows:[{tone:"normal",action:{attention:true}}]}]).state.label,"Attention");
assert.equal(serviceState(live,true,true,[{rows:[{tone:"normal",action:{reason:"Already running"}}]}]).state.label,"No alerts");
assert.equal(serviceState([{name:"local-backup",status:"stopped"}],true,true,[{expectedIdle:["local-backup"],rows:[{tone:"normal"}]}]).state.label,"No alerts");
assert.equal(serviceState(live,true,true,blocked).icon,"exclamationmark.triangle");

assert.equal(p[1].rows[0].value,"Process online");assert.equal(p[1].rows[0].detail,"Availability unverified");

const wakeAt=1700000000000;const wake=(receipt)=>projectSections([{name:"data-pipes-wake",status:"online",wakeReceipt:receipt}],true,{},groups,wakeAt).find(s=>s.id==="data-pipes").rows[0];
assert.equal(wake(undefined).value,"Wake unknown");assert.equal(wake(undefined).tone,"unknown");
const accepted=wake({nextAt:wakeAt+100000,collect:"accepted",publish:"accepted"});assert.equal(accepted.value,"Requests accepted");assert.equal(accepted.tone,"unknown");assert.ok(accepted.detail.includes("Collection / publication result unknown"));
const rejected=wake({nextAt:wakeAt+100000,collect:"unconfirmed",publish:"accepted"});assert.equal(rejected.value,"Wake unconfirmed");assert.equal(rejected.tone,"warning");assert.ok(rejected.detail.includes("Collect unconfirmed"));
assert.equal(wake({nextAt:wakeAt-90001,collect:"accepted",publish:"accepted"}).value,"Wake stale");
assert.equal(wake({nextAt:wakeAt+9000000,collect:"accepted",publish:"accepted"}).value,"Wake unknown");
