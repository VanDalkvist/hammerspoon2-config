const assert=require("node:assert/strict");
const {projectBackup}=require("../modules/backup-job.js");
const now=1700000000000;
const base={version:1,job:"varc-backup",nextAt:now+3600000,updatedAt:now,startedAt:now-1000,status:"running",counts:{}};
const process=[{name:"varc-backup",status:"online"}];
const read=(s,w)=>kind=>JSON.stringify(kind==="schedule"?s:w);
let p=projectBackup(read(base,{startedAt:new Date(now).toISOString(),phase:"transfer_verify",counts:{examined:20,matched:12,pending:8}}),process,true,now);
assert.equal(p.rows[0].value,"Running");assert.ok(p.rows[0].detail.includes("8 pending"));assert.ok(p.rows[0].detail.includes("transfer verify"));
p=projectBackup(read({...base,status:"complete",counts:{verified:8,pending:0}},null),process,true,now);
assert.equal(p.rows[0].value,"Up to date");assert.ok(p.rows[0].detail.includes("8 confirmed after check"));assert.equal(p.rows.length,1);assert.ok(p.rows[0].detail.includes("Next "));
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
assert.equal(recovered.value,"Up to date");assert.equal(recovered.tone,"normal");
assert.match(recovered.compactDetail,/^Last run .+ · 2 mirrors confirmed$/);assert.match(recovered.detail,/Next /);assert.equal(recovered.jobMetric,"11");assert.equal(recovered.metricSuffix,"sources checked");assert.equal(recovered.action.reason,null);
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

const manualFailed={...verified,status:"failed",reason:"provider_or_state_failure",counts:{pending:0},diagnostic:{stage:"gitlab_group",code:"provider_http",httpStatus:404,url:"fixture-secret"}};
const actualFailure=rowFor(discovery,manualFailed);
assert.equal(actualFailure.value,"Failed");assert.equal(actualFailure.tone,"critical");assert.match(actualFailure.compactDetail,/GitLab group · HTTP 404/);
assert.equal(actualFailure.copyAction.run(),"Copied backup log");
assert.deepEqual(copied.at(-1),{job:"varc-backup",status:"failed",source:"local_worker",reason:"provider_or_state_failure",phase:"finished",diagnostic:{stage:"gitlab_group",code:"provider_http",httpStatus:404},startedAt:manualFailed.startedAt,finishedAt:manualFailed.finishedAt,nextAt:new Date(discovery.nextAt).toISOString(),counts:{pending:0}});
const partial=rowFor(discovery,{...manualFailed,status:"review",reason:"pending_repositories"});
assert.equal(partial.value,"Needs review");assert.equal(partial.tone,"warning");
const badDiag=rowFor(discovery,{...manualFailed,diagnostic:{stage:"fixture-secret",code:"provider_http",httpStatus:403}});
badDiag.copyAction.run();assert.equal(copied.at(-1).diagnostic,undefined);
assert.equal(rowFor({...discovery,finishedAt:now-5000},manualFailed).value,"Blocked");
console.log("Newer failed local receipt drives red state and sanitized copy PASS");

const malformed={...manualFailed,diagnostic:{stage:{toString:null},code:"provider_http",httpStatus:403}};
const badType=rowFor(discovery,malformed);
assert.equal(badType.value,"Failed");badType.copyAction.run();assert.equal(copied.at(-1).diagnostic,undefined);
assert.equal(rowFor(discovery,{...malformed,runId:{toString:null}}).value,"Blocked");


const staleNeedsReview={...base,status:"review",reason:"pending_repositories",startedAt:now-7200000,finishedAt:now-3600000,counts:{examined:20,matched:18,queued:2,verified:1,pending:1}};
const activePreflight={status:"running",phase:"preflight",startedAt:new Date(now-300).toISOString(),counts:{pending:1},
 progress:{stage:"checking",checked:2,total:20}};
const historical=rowFor(staleNeedsReview,activePreflight);
assert.equal(historical.value,"Needs review");
assert.match(historical.compactDetail,/^Last run .+ · 1 pending$/);
assert.doesNotMatch(historical.compactDetail,/Next|Checking/);
assert.match(historical.detail,/Next /);
historical.copyAction.run();assert.equal(copied.at(-1).counts.pending,1);
assert.equal(rowFor({...staleNeedsReview,finishedAt:undefined,counts:{}},null).compactDetail,"Last run · Pending count unavailable");

const checking=rowFor(base,activePreflight);
assert.equal(checking.value,"Running");
assert.equal(checking.compactDetail,"Checking GitHub · 2/20");
assert.equal(checking.jobMetric,undefined);
assert.doesNotMatch(checking.compactDetail,/pending|Last run/);
assert.equal(rowFor(base,{...activePreflight,progress:{stage:"checking",checked:21,total:20}}).compactDetail,"Checking GitHub");
assert.equal(rowFor(base,{...activePreflight,startedAt:new Date(now+10000).toISOString()}).compactDetail,"Awaiting worker details");
assert.equal(rowFor(base,{...activePreflight,startedAt:new Date(now-100000).toISOString()}).compactDetail,"Awaiting worker details");
assert.equal(rowFor(base,{...activePreflight,phase:"transfer_verify",status:"review",finishedAt:new Date(now).toISOString()}).compactDetail,"Awaiting worker details");
const transferring={...activePreflight,phase:"transfer_verify"};
assert.equal(rowFor(base,{...transferring,progress:{stage:"sending",queued:2}}).compactDetail,"Sending refs");
assert.equal(rowFor(base,{...transferring,progress:{stage:"verifying",checked:1,total:2}}).compactDetail,"Verifying GitLab · 1/2");
assert.equal(rowFor(base,{...transferring,progress:{stage:"retry_wait",queued:1}}).compactDetail,"Waiting to retry");
assert.equal(rowFor(base,{...transferring,progress:{stage:"fixture_secret"}}).compactDetail,"Transfer / verification");
console.log("Backup card distinguishes measured live work from the dated last review PASS");

const finished={...base,status:"complete",reason:"verified",startedAt:now-120000,finishedAt:now-1000};
const noOp=rowFor({...finished,counts:{examined:20,matched:20,queued:0,verified:0,pending:0}},null);
assert.equal(noOp.value,"Up to date");
assert.match(noOp.compactDetail,/^Last run .+ · No transfers needed$/);
assert.equal(noOp.jobMetric,"20");assert.equal(noOp.metricSuffix,"sources checked");
assert.match(noOp.detail,/Next /);
const confirmed=rowFor({...finished,counts:{examined:20,matched:19,queued:1,verified:1,pending:0}},null);
assert.equal(confirmed.value,"Up to date");
assert.match(confirmed.compactDetail,/^Last run .+ · 1 mirror confirmed$/);
assert.doesNotMatch(confirmed.compactDetail,/synced|copied|transferred/i);
assert.equal(confirmed.jobMetric,"20");
const unknownCounts=rowFor({...finished,counts:{}},null);
assert.doesNotMatch(unknownCounts.compactDetail,/No transfers needed|confirmed/);
assert.equal(unknownCounts.jobMetric,undefined);
console.log("Backup complete view scopes confirmation and only claims a no-op with an empty plan PASS");


const {renderPanel}=require("../modules/menu-ui.js");
const checkedBegin=rowFor(base,{...activePreflight,progress:{stage:"checking",checked:0,total:20}});
assert.equal(checking.ratio,0.1); assert.equal(checkedBegin.ratio,0);
const verification=rowFor(base,{...transferring,progress:{stage:"verifying",checked:1,total:2}});
assert.equal(verification.ratio,0.5);
for(const [pm2,w] of [
 [staleNeedsReview,activePreflight], [base,{...activePreflight,startedAt:new Date(now+10000).toISOString()}],
 [base,{...activePreflight,progress:{stage:"checking",checked:0,total:0}}],
 [base,{...activePreflight,progress:{stage:"checking",checked:21,total:20}}],
 [base,{...activePreflight,progress:{stage:"verifying",checked:1,total:2}}],
 [base,{...transferring,progress:{stage:"sending",queued:2}}],
 [base,{...transferring,progress:{stage:"retry_wait",queued:1}}],
 [finished,null],
])assert.equal(rowFor(pm2,w).ratio,undefined);
const section=projectBackup(read(base,activePreflight),process,true,now,manual,pasteboard);
assert.equal(section.note,undefined);
const html=renderPanel({title:"Services",layout:"services",sections:[section]});
assert.match(html,/role="progressbar"[^>]*aria-valuenow="10"/);
assert.doesNotMatch(html,/Verified refs · daily PM2 schedule/);
assert.match(historical.detail,/Last run .*Next /);
console.log("Backup card shows a measured-only progress bar and no boilerplate caption PASS");
