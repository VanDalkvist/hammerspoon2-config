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
