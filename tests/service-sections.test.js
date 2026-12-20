const assert=require("node:assert/strict"),{groups:genericGroups,projectSections}=require("../modules/service-sections.js");
const {fermaGroup,parseJobCatalog}=require("../modules/ferma-jobs.js");
const jobs=parseJobCatalog(JSON.stringify({import:{command:"import",cadence:"hourly",period:"30d"},enrich:{command:"enrich",cadence:"manual"},publish:{command:"snapshot",cadence:"hourly",period:"30d"}}));
const groups=[fermaGroup(jobs),...genericGroups];
const sections=(processes,fresh,projectors={},defs=groups)=>projectSections(processes,fresh,projectors,defs);
const services=groups.flatMap(g=>g.services.map(([name])=>({name,status:"online",memory:1048576,cpu:0,restarts:0})));
let calls=0;const action={kind:"run",label:"Run",run:()=>"accepted"};
const p=sections(services,true,{ferma:(rows,fresh)=>{calls++;assert.equal(rows.length,3);assert.equal(fresh,true);return {rows:[{label:"Enrich",ratio:.25,action}]};}});
assert.deepEqual(p.map(s=>s.title),["Ferma","Telegram","Data Pipes","Brain","Backup","Local Backup","Maintenance"]);
assert.deepEqual(p.map(s=>s.headingStatus),["3/3","2/2","1/1","1/1","1/1","1/1","1/1"]);
assert.equal(calls,1);assert.equal(p[0].rows[0].action,action);assert.equal(p[0].rows[0].ratio,.25);
assert.equal(p[1].rows[0].value,"Online");assert.equal(p[1].rows[1].label,"Headless");assert.equal(p[2].rows[0].compactDetail,"");
const extra=sections([...services,{name:"extra",status:"stopped"}],true);assert.equal(extra.at(-1).title,"Other");assert.equal(extra.at(-1).rows[0].label,"extra");
assert.equal(sections([],true)[0].headingStatus,"0/3");
assert.equal(sections(services,false)[0].headingStatus,"—");assert.equal(sections(services,false)[1].rows[0].value,"Unknown");
assert.throws(()=>projectSections(services,true,{},[...groups,{id:"duplicate",title:"Duplicate",services:[["ferma-import","Import"]]}]),/Duplicate service membership/);
const future=sections([...services,{name:"new-job",status:"online",memory:0}],true,{},[...groups,{id:"future",title:"Future",services:[["new-job","New job"]]}]);assert.equal(future.at(-1).title,"Future");
console.log("PM2 section membership and extensibility PASS");

const {serviceState}=require("../modules/service-sections.js");
const live=[{name:"varc-backup",status:"online"}];
const blocked=[{rows:[{label:"Backup",value:"Blocked",tone:"critical"}]}];
const attention=serviceState(live,true,true,blocked);
assert.equal(attention.state.label,"Attention");assert.equal(attention.ready,1);assert.equal(attention.total,1);
assert.equal(serviceState(live,true,true,[{rows:[{tone:"unknown"}]}]).state.label,"Status unknown");
const stale=serviceState(live,false,true,blocked);
assert.equal(stale.state.label,"Stale");assert.equal(stale.ready,null);assert.equal(stale.total,null);
assert.equal(serviceState(live,true,true,[{rows:[{tone:"normal",action:{attention:true}}]}]).state.label,"Attention");
assert.equal(serviceState(live,true,true,[{rows:[{tone:"normal",action:{reason:"Already running"}}]}]).state.label,"No alerts");
assert.equal(serviceState([{name:"local-backup",status:"stopped"}],true,true,[{expectedIdle:["local-backup"],rows:[{tone:"normal"}]}]).state.label,"No alerts");
assert.equal(serviceState(live,true,true,blocked).icon,"exclamationmark.triangle");
const invalidIdle=serviceState([{name:"local-backup",status:"errored"}],true,true,[{expectedIdle:["local-backup"],rows:[]}]);
assert.equal(invalidIdle.ready,0);assert.equal(invalidIdle.total,1);assert.equal(invalidIdle.state.label,"Attention");assert.equal(invalidIdle.isIdle({name:"local-backup",status:"errored"}),false);

assert.equal(p[1].rows[0].value,"Online");assert.equal(p[1].rows[0].compactDetail,"");


const futureJobs=parseJobCatalog(JSON.stringify({import:{command:"import",cadence:"hourly",period:"30d"},"publish-extra":{command:"snapshot",cadence:"hourly",period:"45d",unattended:true}}));
const futureSections=sections([{name:"ferma-import",status:"online"},{name:"ferma-publish-extra",status:"online"}],true,{},[fermaGroup(futureJobs),...genericGroups]);
assert.equal(futureSections[0].headingStatus,"2/2");
assert.equal(futureSections[0].rows[1].label,"Publish 45d");
assert.equal(futureSections.some(section=>section.id==="other"),false);
