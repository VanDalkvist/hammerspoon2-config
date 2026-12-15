const assert=require("node:assert/strict");
const {parseStatus,projectJobs,createFermaJobSection,createLogCopy}=require("../modules/ferma-jobs.js");
const at=1700000000000;
const state=(job,status,counts={},rest={})=>JSON.stringify({version:1,job,status,counts,updatedAt:at,nextAt:job==="enrich"?null:at+60000,intervalMinutes:job==="enrich"?null:15,...rest});
const all=["import","enrich","publish"].map(id=>({name:"ferma-"+id,status:"online"}));
const map={import:state("import","running",{completed:150,expected:200,commits:250}),enrich:state("enrich","running",{verified:100,pending:800,ready:200}),publish:state("publish","running",{},{phase:"r2_publish"})};
let section=projectJobs(id=>map[id],all,true,at);assert.equal(section.rows[0].ratio,.75);assert.ok(section.rows[0].value.includes("150/200"));assert.equal(section.rows[1].ratio,.2);assert.ok(section.rows[1].detail.includes("100 verified"));assert.ok(section.rows[1].detail.includes("pending at start"));assert.equal(section.rows[2].ratio,null);assert.ok(section.rows[2].detail.includes("r2 publish"));
map.enrich=state("enrich","running",{verified:100,pending:800,ready:200,batchNumber:2,batchSelected:50,batchDone:25,batchVerified:24});section=projectJobs(id=>map[id],all,true,at);assert.equal(section.rows[1].ratio,.2);assert.equal(section.rows[1].value,"Running");assert.ok(section.rows[1].compactDetail.includes("Batch 2 · 25/50"));assert.ok(section.rows[1].detail.includes("24 verified"));
map.enrich=state("enrich","paused",{pending:700,ready:300},{reason:"codex_usage_limit_reached",cooldownUntil:at+600000});
section=projectJobs(id=>map[id],all,true,at);assert.equal(section.rows[1].tone,"warning");assert.ok(section.rows[1].detail.includes("Cooldown until"));assert.equal(section.rows[1].ratio,.3);
map.publish=state("publish","failed",{},{hold:true,reason:"missing_or_mismatched_receipt"});section=projectJobs(id=>map[id],all,true,at);assert.equal(section.rows[2].value,"On hold");assert.ok(section.rows[2].detail.includes("Reconcile"));
assert.equal(projectJobs(id=>map[id],all,false,at).rows[0].value,"PM2 unknown");assert.equal(projectJobs(id=>map[id],[],true,at).rows[0].value,"Not installed");assert.equal(projectJobs(id=>map[id],all,true,at+200000).rows[0].value,"Status stale");
assert.equal(parseStatus("broken","import"),null);assert.equal(parseStatus(state("enrich","running"),"import"),null);assert.equal(parseStatus(state("import","running",{commits:-1},{phase:"<script>"}),"import").phase,null);
const read=[];createFermaJobSection({homeDirectory:()=>"/fixture",read:p=>{read.push(p);return null}})(all,true);assert.equal(read.length,3);
console.log("Ferma job view projection PASS");

map.import=state("import","waiting",{},{manualToken:"1234567890abcdef"});const manual=(id,reason)=>({id,reason});let buttons=projectJobs(id=>map[id],all,true,at,manual);assert.equal(buttons.rows[0].action.reason,null);assert.equal(buttons.rows[1].action.reason,"Quota cooldown");map.enrich=state("enrich","paused",{},{manualToken:"1234567890abcdef",cooldownUntil:at+600000});buttons=projectJobs(id=>map[id],all,true,at,manual);assert.equal(buttons.rows[1].action.reason,"Quota cooldown");assert.equal(projectJobs(id=>map[id],all,false,at,manual).rows[0].action.reason,"PM2 status unavailable");assert.equal(projectJobs(()=>null,[],false,at,manual).rows[1].action.reason,null);

map.enrich=state("enrich","running",{budget:500,runVerified:13,runSelected:25,batchNumber:2,batchSelected:50,batchDone:1,batchVerified:1});
section=projectJobs(id=>map[id],all,true,at);assert.equal(section.rows[1].value,"Running");assert.equal(section.rows[1].ratio,null);assert.ok(section.rows[1].compactDetail.includes("Run 13/500"));
let copied=null;const lines=[{version:1,job:"enrich",event:"job_started",at:at},{version:1,job:"enrich",event:"job_finished",at:at+1,exitCode:2}].map(JSON.stringify).join("\n")+"\n";
const actionCopy=createLogCopy({homeDirectory:()=>"/fixture",read:p=>{assert(p.endsWith("enrich.last.jsonl"));return lines;}},{writeString:s=>{copied=s;return true;}},"enrich");
assert.equal(actionCopy.run(),"Copied 2 JSON events");assert.equal(copied,lines);
assert.equal(createLogCopy({homeDirectory:()=>"/fixture",read:()=>lines.slice(0,-1)},{writeString:()=>assert.fail()},"enrich").run(),"Log incomplete · try again");

map.enrich=state("enrich","waiting",{},{manualToken:"1234567890abcdef"});const later=projectJobs(id=>map[id],all,true,at+86400000,manual).rows[1];assert.equal(later.value,"Manual ready");assert.ok(later.detail.includes("Manual only"));assert.equal(later.action.reason,null);assert.equal(parseStatus(state("enrich","waiting",{},{nextAt:at+1,intervalMinutes:15}),"enrich"),null);

assert.equal(later.tone,"normal");assert.equal(later.compactDetail,"Coverage unknown");
assert.ok(section.rows[1].compactDetail.includes("Run 13/500"));

const coverageRows=projectJobs(id=>state(id,id==="enrich"?"running":"waiting",id==="enrich"?{ready:200,pending:800,runVerified:13,budget:500,batchNumber:2,batchSelected:50,batchDone:25,batchVerified:24}:{},{startedAt:at-1000,manualToken:"1234567890abcdef"}),all,true,at).rows;
assert.equal(coverageRows[1].ratio,.2);assert.ok(coverageRows[1].compactDetail.includes("20% recorded"));assert.ok(coverageRows[1].compactDetail.includes("Run 13/500"));assert.ok(coverageRows[1].compactDetail.includes("Run started"));assert.ok(coverageRows[1].runIdentity);
const noInventory=projectJobs(id=>state(id,"running",{runVerified:13,budget:500}),all,true,at).rows[1];assert.equal(noInventory.ratio,null);assert.ok(noInventory.compactDetail.includes("Coverage unknown"));
