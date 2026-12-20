const assert=require("node:assert/strict");
const {parseEventReceipt,projectDataPipes}=require("../modules/data-pipes-status/index.js");
const at=1700000000000;
const collect={version:1,job:"telegram-collector",observedAt:at-1000,status:"reconciled",written:7,failed:0};
const publish={version:1,job:"knowledge",observedAt:at-2000,status:"partial",created:2,unchanged:3,failed:1,failureCodes:["R2_PUT_OUTCOME_UNKNOWN"]};
const wake={name:"data-pipes-wake",status:"online",wakeReceipt:{nextAt:at+100000,collect:"accepted",publish:"accepted"}};
const raw=x=>JSON.stringify(x);
const section=(collection=collect,publication=publish,process=wake,fresh=true)=>projectDataPipes({collection,publication},[process],fresh,at);
let rows=section().rows;
assert.equal(rows.length,3);assert.equal(rows[0].label,"On this Mac");assert.equal(rows[0].value,"Last OK");assert.equal(rows[0].tone,"normal");assert.equal(rows[0].jobStatus,"7 messages saved");
assert.equal(rows[1].value,"Partial");assert.equal(rows[1].tone,"warning");assert.equal(rows[1].jobStatus,"2 uploaded");assert.ok(rows[1].detail.includes("R2_PUT_OUTCOME_UNKNOWN"));
assert.equal(rows[2].value,"Requests accepted");assert.equal(rows[2].tone,"normal");
assert.equal(section(null,null).rows[0].value,"Run result unavailable");
assert.equal(section({...collect,observedAt:at-900001}).rows[0].value,"Stale result");
assert.equal(section({...collect,observedAt:at+90001}).rows[0].value,"Invalid run time");
assert.equal(section({...collect,status:"disabled"}).rows[0].value,"Disabled");
assert.equal(section({...collect,status:"unknown"}).rows[0].value,"Unconfirmed");
assert.equal(section(collect,publish,{...wake,status:"stopped"}).rows[2].value,"Offline");
assert.equal(section(collect,publish,{...wake,status:"stopped"}).rows[0].value,"Last OK");
assert.equal(section(collect,publish,wake,false).rows[2].value,"PM2 status unavailable");
assert.equal(section(collect,publish,{...wake,wakeReceipt:null}).rows[2].value,"Schedule result unavailable");
assert.equal(section(collect,publish,{...wake,wakeReceipt:{...wake.wakeReceipt,collect:"unconfirmed"}}).rows[2].value,"Wake unconfirmed");
assert.equal(section(collect,publish,{...wake,wakeReceipt:{...wake.wakeReceipt,nextAt:at-90001}}).rows[2].value,"Next tick overdue");
assert.equal(section(collect,publish,{...wake,wakeReceipt:{...wake.wakeReceipt,nextAt:at+390001}}).rows[2].value,"Schedule result unavailable");
assert.deepEqual(parseEventReceipt(raw({...collect,private:"secret",written:7}),"telegram-collector"),collect);
assert.equal(parseEventReceipt(raw(collect),"knowledge"),null);
assert.equal(parseEventReceipt(raw({...collect,written:-1}),"telegram-collector"),null);
assert.equal(parseEventReceipt(raw({...collect,status:"reconciled",failed:1}),"telegram-collector"),null);
assert.equal(parseEventReceipt(raw({...collect,observedAt:0,status:"bogus"}),"telegram-collector"),null);
assert.equal(parseEventReceipt("x".repeat(4097),"knowledge"),null);
console.log("Data Pipes terminal result + admission checks PASS");

const {readVarcOverview,parseVarcOverview,projectRuntime}=require("../modules/data-pipes-status/index.js");
const calls=[];
const overview=readVarcOverview({home:"/fixture",env:{},load:()=>({execFileSync:(bin,args,options)=>{calls.push(args);assert.equal(bin,"varc");assert.equal(options.timeout,1500);return JSON.stringify(args[0]==="status"?{state:"running-unverified",composePort:"open",profileMatches:true}:{sources:3,checkpointed:2,initializing:1,newSources:0,blocked:0,sourceSettings:[{alias:"self",active:true,chatId:123},{active:true,folders:["Games"],chatId:456},{active:true,folders:["Games"],chatId:789},{active:false,folders:["Games"]}]});}})},parseVarcOverview);
assert.deepEqual(calls,[["status","--json"],["telegram-collector","status"]]);
assert.equal(projectRuntime(overview).rows[0].value,"Running");
assert.deepEqual(overview.collector,{sources:3,checkpointed:2,initializing:1,newSources:0,blocked:0});assert.doesNotMatch(JSON.stringify(overview),/chatId|Games|self/);
const grouped=projectDataPipes({collection:collect,publication:publish},[wake],true,at,overview);
assert.equal(grouped.note,"History not ready · 1 source");
assert.equal(parseVarcOverview({collector:{sources:1,checkpointed:2}}).collector,null);

const {renderPanel}=require("../modules/menu-ui.js");
const mixed={...wake,wakeReceipt:{...wake.wakeReceipt,collect:"accepted",publish:"unconfirmed"}};
for(const [state,detail] of [["initializing","History not ready · 1 source"],["newSources","History not ready · 1 source"],["blocked","History status unreadable · 1 source"]]){
 const collector={sources:26,checkpointed:25,initializing:0,newSources:0,blocked:0,[state]:1,groups:[{label:"Self",sources:1},{label:"GoTo GameDev",sources:25}]};
 const {rows,note}=projectDataPipes({collection:null,publication:null,issues:{collection:"no_receipt",publication:"store_unavailable"}},[mixed],true,at,{collector});
 assert.equal(rows[0].jobStatus,"No recorded run");assert.equal(note,detail);
 assert.equal(rows[1].jobStatus,"Run history unavailable");assert.equal(rows[1].compactDetail,"Remote total not checked");
 assert.match(rows[2].jobStatus,/^Next /);assert.match(rows[2].compactDetail,/^Publication request unconfirmed · Check Runtime if it repeats$/);
 const html=renderPanel({title:"Services",layout:"services",sections:[{title:"Data Pipes",note,rows}]});
 assert.match(html,/Run history unavailable/);assert.match(html,/Publication request unconfirmed · Check Runtime if it repeats/);
 assert.doesNotMatch(html,/Records · last sync|Messages · last sync|>Check</);
}
assert.equal(section({...collect,written:0}).rows[0].jobStatus,"0 messages saved");
assert.equal(section(collect,{...publish,status:"reconciled",records:0,created:0,updated:0,failed:0}).rows[1].jobStatus,"No new uploads");
const {parseOperationIssues}=require("../modules/data-pipes-status/index.js");
assert.deepEqual(parseOperationIssues({collection:"reader_missing",publication:"/private/raw",other:"no_receipt"}),{collection:"reader_missing"});

{
const assert=require("node:assert/strict");
const {projectDataPipes}=require("../modules/data-pipes-status/index.js");
const {renderPanel}=require("../modules/menu-ui.js");
const at=1700000000000;
const wake={name:"data-pipes-wake",status:"online",wakeReceipt:{nextAt:at+60000,collect:"accepted",publish:"accepted"}};
const collect={job:"telegram-collector",observedAt:at-1000,status:"partial",written:31,failed:0};
const publish={job:"knowledge",observedAt:at-2000,status:"reconciled",records:3484,created:0,updated:0,failed:0};
const collector={sources:26,checkpointed:25,initializing:1,newSources:0,blocked:0,groups:[{label:"Fixture folder",sources:26}]};
function rows(c=collect,p=publish,w=wake,history=collector){
 return projectDataPipes({collection:c,publication:p},w?[w]:[],true,at,{collector:history}).rows;
}
function html(r,note){return renderPanel({title:"Services",layout:"services",sections:[{title:"Data Pipes",note,rows:r}]});}
const section=projectDataPipes({collection:collect,publication:publish},[wake],true,at,{collector});
const result=rows();
assert.deepEqual(result.map(r=>r.label),["On this Mac","Remote · R2","Schedule"]);
assert.equal(section.note,"History not ready · 1 source");
assert.equal(section.headingStatus,"");
assert.equal(result[0].jobStatus,"31 messages saved");
assert.match(result[0].compactDetail,/^Last collection .* · Page limit reached$/);
assert.equal(result[1].jobStatus,"No new uploads");
assert.match(result[2].jobStatus,/^Next /);
const {projectSections}=require("../modules/service-sections.js");
const scoped=projectSections([wake],true,{"data-pipes":()=>section}).find(s=>s.id==="data-pipes");
assert.equal(scoped.note,section.note);assert.equal(scoped.headingStatus,"");
const visible=html(scoped.rows,scoped.note);
assert.doesNotMatch(visible,/25 \/ 26|0 \/ 0|Fixture folder|initializing|job-stat"><dt>Sources/);
assert.match(visible,/History not ready · 1 source/);
assert.match(visible,/31 messages saved/);
assert.equal(projectDataPipes({collection:collect,publication:publish},[wake],true,at,{collector:{...collector,checkpointed:26,initializing:0}}).note,undefined);
const failed=rows({...collect,failed:1});
assert.match(failed[0].compactDetail,/1 source failed/);
assert.doesNotMatch(failed[0].compactDetail,/Page limit reached/);
assert.match(rows({...collect,failed:undefined})[0].compactDetail,/Incomplete pass/);
assert.equal(rows({...collect,observedAt:at-900001})[0].jobStatus,"31 messages saved");
assert.match(rows({...collect,observedAt:at-900001})[0].compactDetail,/^Older result /);
assert.equal(rows({...collect,status:"unknown"})[0].jobStatus,"Run result unconfirmed");
assert.equal(rows(collect,{...publish,created:2,updated:1})[1].jobStatus,"2 uploaded · 1 updated");
assert.equal(rows(collect,{...publish,status:"partial"})[1].jobStatus,"Incomplete publication");
assert.equal(rows(null,null)[0].jobStatus,"Run result unavailable");
const mixed=rows(collect,publish,{...wake,wakeReceipt:{...wake.wakeReceipt,collect:"unconfirmed"}});
assert.match(mixed[2].jobStatus,/^Next /);
assert.match(mixed[2].compactDetail,/^Collection request unconfirmed · Check Runtime if it repeats$/);
const neither=rows(collect,publish,{...wake,wakeReceipt:{...wake.wakeReceipt,collect:"unconfirmed",publish:"unconfirmed"}});
assert.match(neither[2].compactDetail,/^Both requests unconfirmed/);
assert.equal(rows(collect,publish,null)[2].value,"Not registered");
console.log("Outcome-first Data Pipes fixtures PASS");

}

{
 const sampleLocal={job:"telegram-collector",status:"partial",observedAt:at-1000,written:31,failed:0};
 const sampleR2={job:"knowledge",status:"reconciled",observedAt:at-2000,records:3484,created:0,updated:0,unchanged:3484,failed:0,routes:[{source:"private-route"}]};
 const project=(remote=sampleR2)=>projectDataPipes({collection:sampleLocal,publication:remote},[wake],true,at);
 const [local,remote]=project().rows;
 assert.equal(local.label,"On this Mac");
 assert.equal(local.jobStatus,"31 messages saved");
 assert.match(local.detail,/Knowledge keeps messages as JSON/);
 assert.equal(remote.label,"Remote · R2");
 assert.equal(remote.jobStatus,"No new uploads");
 assert.match(remote.compactDetail,/^Last sync .* · Remote total not checked$/);
 assert.match(remote.detail,/3,484 local records checked/);
 assert.match(remote.detail,/Only configured routes/);
 assert.doesNotMatch(JSON.stringify(project()),/private-route/);
 assert.equal(project({...sampleR2,created:2,updated:0}).rows[1].jobStatus,"2 uploaded");
 const partial=project({...sampleR2,status:"partial",failed:1,created:2}).rows[1];
 assert.equal(partial.jobStatus,"2 uploaded");
 assert.match(partial.compactDetail,/1 route failed/);
 assert.doesNotMatch(partial.compactDetail,/record failed/);
 assert.equal(project({...sampleR2,status:"partial",failed:1}).rows[1].jobStatus,"Incomplete publication");
 assert.equal(project({...sampleR2,status:"unknown"}).rows[1].jobStatus,"Run result unconfirmed");
 assert.equal(project(null).rows[1].jobStatus,"Run result unavailable");
 assert.match(project(null).rows[1].compactDetail,/Remote total not checked/);
 const visible=renderPanel({title:"Services",layout:"services",sections:[{title:"Data Pipes",rows:project().rows}]});
 assert.match(visible,/<span class="name">On this Mac<\/span>/);
 assert.match(visible,/<span class="name">Remote · R2<\/span>/);
 assert.match(visible,/<div class="detail" title="[^"]+">Last sync [^<]+ · Remote total not checked<\/div>/);
 assert.doesNotMatch(visible,/>[^<]*(?:3,484|private-route)[^<]*</);
 console.log("Explicit local and R2 status fixtures PASS");
}

{
 const now=1700000000000;
 const receipt={version:1,job:"knowledge",status:"reconciled",observedAt:now-1000,records:3484,created:3,updated:1,localTotal:0,confirmedTotal:8,remoteTotal:0,remoteCheckedAt:now-2000,remoteFreshUntil:now+1000};
 const view=v=>projectDataPipes({publication:parseEventReceipt(JSON.stringify(v),"knowledge")},[],false,now).rows;
 let [local,r2]=view(receipt);
 assert.equal(local.jobStatus,"0 local records");
 assert.equal(r2.jobStatus,"0 records in R2");
 assert.match(r2.compactDetail,/R2 checked .*3 uploaded · 1 updated/);
 assert.doesNotMatch(r2.compactDetail,/not checked/);
 [,r2]=view({...receipt,remoteFreshUntil:now});
 assert.match(r2.compactDetail,/Stale R2 check/);
 assert.equal(r2.tone,"warning");
 [,r2]=view({...receipt,remoteFreshUntil:undefined});
 assert.equal(r2.jobStatus,"8 previously confirmed");
 assert.match(r2.compactDetail,/Remote total not checked/);
 [,r2]=view({...receipt,remoteCheckedAt:now,remoteFreshUntil:now+1000});
 assert.equal(r2.jobStatus,"8 previously confirmed");
 [,r2]=view({...receipt,confirmedTotal:undefined,remoteFreshUntil:undefined});
 assert.doesNotMatch(r2.jobStatus,/3,484|R2/);
}


{
 const {runInNewContext}=require("node:vm");
 const isolated=runInNewContext("("+parseEventReceipt.toString()+")");
 const at=1700000000000;
 const receipt=isolated(JSON.stringify({version:1,job:"knowledge",status:"reconciled",observedAt:at,
  localTotal:4216,confirmedTotal:3490,remoteTotal:3484,remoteCheckedAt:at-1000,remoteFreshUntil:at+21000000}),"knowledge");
 assert.equal(receipt.localTotal,4216);
 assert.equal(receipt.confirmedTotal,3490);
 assert.equal(receipt.remoteTotal,3484);
 assert.equal(receipt.remoteCheckedAt,at-1000);
}

{
 const now=1700000000000;
 const parse=Function("return ("+parseEventReceipt.toString()+")")();
 const receipt={version:1,job:"knowledge",status:"reconciled",observedAt:now-1000,created:0,updated:0,failed:0,remoteTotal:7,remoteCheckedAt:now-4000,remoteFreshUntil:now-2000,failureCodes:["R2_INVENTORY_ACCESS_DENIED","R2_INVENTORY_FUTURE","R2_PUT_OUTCOME_UNKNOWN"]};
 const pub=parse(JSON.stringify(receipt),"knowledge");
 assert.deepEqual(pub.failureCodes,["R2_INVENTORY_ACCESS_DENIED"]);
 const row=projectDataPipes({publication:pub},[],false,now).rows[1];
 assert.equal(row.jobStatus,"7 records in R2");
 assert.match(row.compactDetail,/Stale R2 check/);
 assert.match(row.compactDetail,/No new uploads/);
 assert.match(row.compactDetail,/R2 inventory: permission denied/);
 assert.doesNotMatch(row.detail,/FUTURE|R2_PUT_OUTCOME_UNKNOWN/);
 const partial=parse(JSON.stringify({...receipt,status:"partial",failed:1}),"knowledge");
 assert.deepEqual(partial.failureCodes,["R2_INVENTORY_ACCESS_DENIED","R2_PUT_OUTCOME_UNKNOWN"]);
}
