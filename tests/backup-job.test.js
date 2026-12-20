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
