const assert=require("node:assert/strict");
const {projectBackup}=require("../modules/backup-job.js");
const now=1700000000000;
const base={version:1,job:"varc-backup",nextAt:now+3600000,updatedAt:now,startedAt:now-1000,status:"running",counts:{}};
const process=[{name:"varc-backup",status:"online"}];
const read=(s,w)=>kind=>JSON.stringify(kind==="schedule"?s:w);
let p=projectBackup(read(base,{startedAt:new Date(now).toISOString(),phase:"transfer_verify",counts:{examined:20,matched:12,pending:8}}),process,true,now);
assert.equal(p.rows[0].value,"Running");assert.ok(p.rows[0].detail.includes("8 pending"));assert.ok(p.rows[0].detail.includes("transfer verify"));
p=projectBackup(read({...base,status:"complete",counts:{verified:8,pending:0}},null),process,true,now);
assert.equal(p.rows[0].value,"Verified");assert.ok(p.rows[0].detail.includes("8 verified"));assert.equal(p.rows.length,1);assert.ok(p.rows[0].detail.includes("Next "));
assert.equal(projectBackup(read(base,null),[],true,now).rows[0].value,"Not installed");
assert.equal(projectBackup(read(base,null),process,false,now).rows[0].value,"PM2 unknown");
assert.equal(projectBackup(read(base,null),process,true,base.nextAt+91000).rows[0].value,"Status stale");
console.log("Backup presentation PASS");

const manual=(id,reason)=>({id,reason});assert.equal(projectBackup(read({...base,status:"complete",manualToken:"1234567890abcdef"},null),process,true,now,manual).rows[0].action.reason,null);assert.equal(projectBackup(read({...base,manualToken:"1234567890abcdef"},null),process,true,now,manual).rows[0].action.reason,"Already running");

const blocked=projectBackup(read({...base,status:"blocked",reason:"credentials_missing"},null),process,true,now).rows[0];assert.equal(blocked.tone,"critical");assert.ok(blocked.compactDetail.includes("credentials missing"));

const copied=[];
const pasteboard={writeString:text=>{copied.push(JSON.parse(text));return true;}};
const malicious={status:"blocked",reason:"discovery_gap",finishedAt:now,manualToken:"1234567890abcdef",token:"fixture-secret",counts:{pending:3,unsafe:"fixture-secret"}};
const worker={phase:"transfer_verify",startedAt:new Date(now-3000).toISOString(),token:"fixture-secret"};
const copy=projectBackup(read({...base,...malicious},worker),process,true,now,manual,pasteboard).rows[0].copyAction;
assert.equal(copy.kind,"copy");
assert.equal(copy.run(),"Copied backup log");
assert.deepEqual(copied,[{job:"varc-backup",status:"blocked",reason:"discovery_gap",startedAt:new Date(base.startedAt).toISOString(),finishedAt:new Date(now).toISOString(),nextAt:new Date(base.nextAt).toISOString(),counts:{pending:3}}]);
const active=projectBackup(read({...base,...malicious,reason:"fixture_secret"},{...worker,startedAt:new Date(now).toISOString()}),process,true,now,manual,pasteboard).rows[0].copyAction;
active.run();
assert.equal(copied[1].reason,undefined);
assert.equal(copied[1].phase,"transfer_verify");
assert.equal(projectBackup(read(null,null),process,true,now,manual,pasteboard).rows[0].copyAction.run,undefined);
assert.equal(projectBackup(read(base,null),process,true,now,manual,{writeString:()=>false}).rows[0].copyAction.run(),"Backup log unavailable");
console.log("Backup copy action reads sanitized status only PASS");

const discovery={...base,status:"blocked",reason:"discovery_gap",startedAt:now-120000,finishedAt:now-119500,manualToken:"1234567890abcdef",counts:{}};
const verified={runId:"b643709b-d82c-46c8-b9f9-df382dd252ba",status:"complete",reason:"verified",phase:"finished",startedAt:new Date(now-60000).toISOString(),finishedAt:new Date(now-30000).toISOString(),counts:{examined:11,verified:2,pending:0},token:"fixture-secret"};
function rowFor(pm2,native,processes=process,fresh=true,at=now){return projectBackup(read(pm2,native),processes,fresh,at,manual,pasteboard).rows[0];}
const recovered=rowFor(discovery,verified);
assert.equal(recovered.value,"Verified");assert.equal(recovered.tone,"normal");
assert.match(recovered.compactDetail,/Last .*Next /);assert.equal(recovered.jobMetric,"2");assert.equal(recovered.action.reason,null);
assert.equal(recovered.copyAction.run(),"Copied backup log");
assert.deepEqual(copied.at(-1),{job:"varc-backup",status:"complete",source:"local_worker",reason:"verified",phase:"finished",startedAt:verified.startedAt,finishedAt:verified.finishedAt,nextAt:new Date(discovery.nextAt).toISOString(),counts:verified.counts});

for(const receipt of [null,{...verified,startedAt:new Date(discovery.finishedAt).toISOString()},
 {...verified,finishedAt:new Date(now+1000).toISOString()},{...verified,runId:null},
 {...verified,counts:{examined:0,pending:0}},{...verified,counts:{examined:11,pending:2}},
 {...verified,status:"running",phase:"transfer_verify"},{...verified,status:"failed"},{...verified,status:"review"},
 {...verified,status:"blocked",reason:"transport_unavailable"}]){
 const kept=rowFor(discovery,receipt);
 assert.equal(kept.value,"Blocked");assert.equal(kept.tone,"critical");
 kept.copyAction.run();assert.equal(copied.at(-1).status,"blocked");assert.equal(copied.at(-1).source,undefined);
}
assert.equal(rowFor({...discovery,reason:"credentials_missing"},verified).value,"Blocked");
assert.equal(rowFor({...discovery,status:"running",startedAt:now-1000},verified).value,"Running");
assert.equal(rowFor(discovery,verified,process,false).value,"PM2 unknown");
assert.equal(rowFor(discovery,verified,[{name:"varc-backup",status:"stopped"}]).value,"Offline");
assert.equal(rowFor(discovery,verified,process,true,discovery.nextAt+91000).value,"Status stale");
assert.equal(rowFor({...discovery,status:"failed"},verified).value,"Failed");
console.log("Newer verified local backup overrides only a prior discovery-gap receipt PASS");
