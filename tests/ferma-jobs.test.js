const assert=require("node:assert/strict");
const {parseJobCatalog,fermaGroup,parseStatus,parseEnrichmentStatus,projectJobs,projectEnrichment,createFermaJobSection,createLogCopy}=require("../modules/ferma-jobs.js");

const catalog={
 import:{command:"import",cadence:"hourly",period:"30d",manualStart:true},
 "import-90d":{command:"import",cadence:"hourly",period:"90d",manualStart:true},
 "import-180d":{command:"import",cadence:"hourly",period:"180d",manualStart:true},
 enrich:{command:"enrich",cadence:"manual",manualStart:true},
 publish:{command:"snapshot",cadence:"hourly",period:"30d",manualStart:true},
 "publish-90d":{command:"snapshot",cadence:"hourly",period:"90d",manualStart:true},
 "publish-180d":{command:"snapshot",cadence:"hourly",period:"180d",manualStart:true},
};
const jobs=parseJobCatalog(JSON.stringify(catalog));
const view=(...args)=>projectJobs(jobs,...args);
const find=(section,id)=>section.rows.find(row=>row.jobId===id);

const at=1700000000000;
const state=(job,status,counts={},rest={})=>JSON.stringify({version:1,job,status,counts,updatedAt:at,nextAt:at+60000,intervalMinutes:15,...rest});
const all=jobs.map(({id})=>({name:"ferma-"+id,status:"online"}));
const map={import:state("import","running",{completed:150,expected:200,commits:250}),publish:state("publish","running",{},{phase:"r2_publish"})};
const inventory={total:11454,remaining:8135,partial:false};
const run={status:"running",startedAt:at-1000,updatedAt:at,verified:161,budget:500};
const manual=(id,reason)=>({id,reason});
const section=view(id=>map[id],all,true,at,manual,null,{inventory,run});
assert.equal(find(section,"import").ratio,.75);assert.ok(find(section,"import").value.includes("150/200"));assert.ok(find(section,"publish").detail.includes("r2 publish"));
const active=find(section,"enrich");assert.equal(active.value,"8,135 / 11,454 left");assert.equal(active.ratio,3319/11454);assert.equal(active.jobStatus,"Running");assert.equal(active.jobMetric,"8,135 / 11,454");assert.equal(active.compactDetail,"161 / 500 verified");assert.equal(active.action.reason,"Already running");assert.ok(active.runIdentity);assert.equal(active.copyAction,undefined);
const idle=find(view(()=>null,[],false,at,manual,null,{inventory,run:{...run,status:"progress"}}),"enrich");assert.equal(idle.value,active.value);assert.equal(idle.jobStatus,"Ready");assert.equal(idle.compactDetail,"");assert.equal(idle.action.reason,null);
assert.equal(projectEnrichment({inventory,run:{...run,status:"paused"}},manual,at).jobStatus,"Paused");
assert.equal(projectEnrichment({inventory:{...inventory,partial:true}},manual,at).tone,"warning");
assert.equal(projectEnrichment({inventory:{total:0,remaining:0,partial:false}},manual,at).ratio,1);
const closedWithSkips=projectEnrichment({inventory:{total:14033,remaining:0,partial:false},run:{...run,status:"complete",verified:0}},manual,at);
assert.equal(closedWithSkips.value,"0 / 14,033 left");
assert.match(closedWithSkips.detail,/^14,033 processed · latest observed corpus/);
assert.equal(closedWithSkips.ratio,1);
assert.equal(projectEnrichment(null,manual,at).value,"— / — left");
assert.equal(parseEnrichmentStatus({inventory:{total:1,remaining:2,partial:false},run:{...run,verified:501}}).inventory,null);
assert.equal(parseEnrichmentStatus({run:{...run,verified:501}}).run,null);
assert.equal(view(id=>map[id],all,false,at).rows[0].value,"PM2 unknown");
assert.equal(view(id=>map[id],[],true,at).rows[0].value,"Not installed");
assert.equal(view(id=>map[id],all,true,at+200000).rows[0].value,"Status stale");
assert.equal(parseStatus("broken",jobs[0]),null);
assert.equal(parseStatus(state("import","running",{commits:-1},{phase:"<script>"}),jobs[0]).phase,null);
const read=[];const panel=createFermaJobSection({homeDirectory:()=>"/fixture",read:p=>{read.push(p);return p.endsWith("/processes.json")?JSON.stringify(catalog):null}});
const current=panel.readJobs();panel.project(current,all,true);
assert.equal(read.length,7);assert.equal(read.filter(p=>p.endsWith("/import-90d.json")).length,1);
map.import=state("import","waiting",{},{manualToken:"1234567890abcdef"});
assert.equal(view(id=>map[id],all,true,at,manual).rows[0].action.reason,null);
assert.equal(view(id=>map[id],all,false,at,manual).rows[0].action.reason,"PM2 status unavailable");
map.publish=state("publish","failed",{},{hold:true,reason:"missing_or_mismatched_receipt"});assert.equal(find(view(id=>map[id],all,true,at),"publish").value,"On hold");
let copied=null;const lines=[{version:1,job:"import",event:"job_started",at},{version:1,job:"import",event:"job_finished",at:at+1,exitCode:2}].map(JSON.stringify).join("\n")+"\n";
const actionCopy=createLogCopy({homeDirectory:()=>"/fixture",read:p=>{assert(p.endsWith("import.last.jsonl"));return lines;}},{writeString:s=>{copied=s;return true;}},"import");
assert.equal(actionCopy.run(),"Copied 2 JSON events");assert.equal(copied,lines);
assert.equal(createLogCopy({homeDirectory:()=>"/fixture",read:()=>lines.slice(0,-1)},{writeString:()=>assert.fail()},"import").run(),"Log incomplete · try again");
console.log("Ferma compact enrichment + scheduler rows PASS");

assert.equal(fermaGroup(jobs).services.length,7);
assert.equal(fermaGroup(jobs).services.some(([name])=>name==="ferma-publish-180d"),true);
map["import-90d"]=state("import-90d","running",{completed:42,expected:221,commits:410},{scheduledPeriod:"90d",period:"90d"});
map["import-180d"]=state("import-180d","running",{completed:7,expected:221,commits:38},{scheduledPeriod:"180d",period:"180d"});
map["publish-90d"]=state("publish-90d","complete",{},{scheduledPeriod:"90d",period:"90d",finishedAt:at-120000});
map["publish-180d"]=state("publish-180d","deferred",{},{scheduledPeriod:"180d",period:"180d",reason:"activity_source_incomplete"});
const independently=view(id=>map[id],all,true,at,manual,id=>({id,kind:"copy"}));
assert.deepEqual(independently.rows.map(r=>r.label),["Import 30d","Import 90d","Import 180d","Publish 30d","Publish 90d","Publish 180d","Enrichment"]);
assert.equal(find(independently,"import-90d").jobMetric,"42 / 221");
assert.equal(find(independently,"import-180d").jobMetric,"7 / 221");
assert.equal(find(independently,"publish-90d").metricSuffix,"published");
assert.equal(find(independently,"publish-180d").jobStatus,"Deferred");
assert.equal(find(independently,"publish-180d").action.id,"publish-180d");
assert.equal(find(independently,"publish-180d").action.reason,"Update scheduler");
assert.equal(find(independently,"import-90d").action.id,"import-90d");
map["publish-180d"]=state("publish-180d","waiting",{},{scheduledPeriod:"180d",manualToken:"1234567890abcdef"});
const ready=view(id=>map[id],all,true,at,manual);
assert.equal(find(ready,"publish-180d").action.reason,null);
const denied=parseJobCatalog(JSON.stringify({...catalog,"publish-180d":{...catalog["publish-180d"],manualStart:false}}));
assert.equal(find(projectJobs(denied,id=>map[id],all,true,at,manual),"publish-180d").action,undefined);
assert.equal(find(independently,"import-90d").copyAction.id,"import-90d");
assert.equal(find(view(id=>map[id],all.filter(x=>x.name!=="ferma-import-180d"),true,at),"import-180d").value,"Not installed");
assert.equal(find(view(id=>map[id],all,false,at),"import-180d").value,"PM2 unknown");
assert.equal(find(view(id=>map[id],all,true,at+200000),"import-180d").value,"Status stale");
const wrong=state("import-90d","running",{},{scheduledPeriod:"90d",period:"30d"});
assert.equal(parseStatus(wrong,jobs.find(j=>j.id==="import-90d")),null);
assert.equal(parseStatus(state("import-90d","running"),jobs.find(j=>j.id==="import-90d")),null);
assert.equal(parseJobCatalog(JSON.stringify({"../escape":catalog.import})),null);
const future=parseJobCatalog(JSON.stringify({...catalog,"import-special":{...catalog["import-90d"],period:"45d"}}));
assert.equal(fermaGroup(future).services.some(([name])=>name==="ferma-import-special"),true);
assert.equal(find(projectJobs(future,()=>null,[],true,at,manual),"import-special").value,"Not installed");
assert.equal(projectJobs(null,()=>assert.fail("no catalog, no I/O"),[],true,at).rows[0].value,"Job catalog unavailable");

assert.equal(parseStatus(state("import","complete",{commits:12},{period:"90d"}),jobs[0]),null);
assert.equal(parseStatus(state("import","complete",{commits:12}),jobs[0]).counts.commits,12);
const noPath=createLogCopy({homeDirectory:()=>"/fixture",read:()=>assert.fail("invalid log path")},{writeString:()=>assert.fail()},"../other");
assert.equal(noPath.run,undefined);

// A future configured period cannot adopt an old unscoped receipt under a reused id.
const retargeted=parseJobCatalog(JSON.stringify({import:{command:"import",cadence:"hourly",period:"90d"}}));
assert.equal(find(projectJobs(retargeted,()=>state("import","running",{commits:12}),all,true,at,manual),"import").value,"Status unavailable");

{
 const scheduledCatalog={...catalog,enrich:{...catalog.enrich,cadence:"twice_daily"}};
 const scheduled=parseJobCatalog(JSON.stringify(scheduledCatalog));
 assert.equal(scheduled.find(j=>j.command==="enrich").label,"Enrichment");
 assert.equal(parseJobCatalog(JSON.stringify({...scheduledCatalog,enrich:{...scheduledCatalog.enrich,period:"30d"}})),null);
 const receipt=state("enrich","waiting",{},{intervalMinutes:720});
 const show=(jobReceipt=receipt,procs=all,fresh=true)=>projectJobs(scheduled,id=>id==="enrich"?jobReceipt:null,procs,fresh,at,manual,null,{inventory,run});
 const displayed=show(), enrichment=find(displayed,"enrich");
 assert.equal(displayed.rows.length,all.length);
 assert.equal(enrichment.jobStatus,"Running");
 assert.equal(enrichment.action.reason,"Already running");
 assert.match(enrichment.compactDetail,/^161 \/ 500 verified · Next /);
 assert.equal(enrichment.compactPeriod,undefined);
 assert.ok(enrichment.detail.includes("Next slot"));
 const {renderPanel}=require("../modules/menu-ui.js");
 const html=renderPanel({title:"Services",layout:"services",sections:[{title:"Ferma",rows:displayed.rows}]});
 assert.match(html,/161 \/ 500 verified · Next /);
 for(const bad of [null,state("enrich","waiting"),state("other","waiting",{},{intervalMinutes:720}),state("enrich","waiting",{},{intervalMinutes:720,nextAt:at-1}),state("enrich","waiting",{},{intervalMinutes:720,period:"30d"})]){
  assert.equal(find(show(bad),"enrich").compactDetail,"161 / 500 verified");
 }
 assert.equal(find(show(receipt,all,false),"enrich").compactDetail,"161 / 500 verified");
 assert.equal(find(show(receipt,all.filter(p=>p.name!=="ferma-enrich")),"enrich").compactDetail,"161 / 500 verified");
}

{
 const legacy=jobs.find(j=>j.command==="enrich");
 const noSchedule=state("enrich","waiting",{},{nextAt:null,intervalMinutes:null});
 assert.equal(parseStatus(noSchedule,legacy),null,"the receipt parser accepts timed rows only");
 const section=projectJobs([legacy],()=>assert.fail("old Enrich manifest never reads a scheduler receipt"),all,true,at,manual,null,{inventory,run});
 const row=find(section,"enrich");
 assert.equal(row.jobStatus,"Running");
 assert.equal(row.action.reason,"Already running");
 assert.equal(row.compactDetail,"161 / 500 verified");
}
