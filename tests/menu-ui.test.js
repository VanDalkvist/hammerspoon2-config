const assert=require("node:assert/strict");
const {renderPanel,panelFrame,createPanel}=require("../modules/menu-ui.js");
const sample={title:"<script>alert(1)</script>",state:{label:"Online",tone:"normal"},summary:[{label:"RAM",value:"36 MB"}],sections:[{title:"Services",rows:[{label:"A & B",value:"1 MB",ratio:2,tone:"critical",detail:"0%"}]}]};
const html=renderPanel(sample);
assert.ok(html.includes("&lt;script&gt;")&&!html.includes("<script>"));assert.ok(html.includes("A &amp; B"));assert.ok(html.includes("width:100%"));assert.ok(html.includes("prefers-color-scheme:dark"));assert.ok(html.includes("default-src 'none'"));
assert.equal(panelFrame({x:-800,y:25,w:800,h:600},{x:-5},420).x,-378);assert.equal(panelFrame({x:0,y:0,w:200,h:200},{x:1},400),null);
let windows=[],webs=[],native=0;
const makeItem=()=>({setClickCallback(fn){this.click=fn},popUpMenu(rows){native++;assert.equal(rows[0].title,"Native")}});
const hs={mouse:{getCurrentScreen:()=>({frame:{x:0,y:25,w:1200,h:700}}),absolutePosition:()=>({x:1000,y:10})},ui:{
 webview(){const w={loads:0,queue:[],onMessage(name,fn){this.handler=fn;return this},loadHTML(s){this.loads++;this.html=s;return this},evalJSResult(script,cb){this.queue.push({script,cb});return this},apply(ok=true){const job=this.queue.shift();assert.ok(job);if(!ok){job.cb(null,"fixture");return;}const root={innerHTML:""};const result=new Function("document",job.script)({getElementById:()=>root});this.html=root.innerHTML;job.cb(result,null)},destroy(){this.destroyed=true}};webs.push(w);return w},
 window(frame){const w={frame,destroyed:false,show(){this.shown=true;return this},destroy(){this.destroyed=true;if(this.web)this.web.destroy()},webview(wv){this.web=wv;return this},onHide(fn){this.hide=fn;return this}};for(const key of ["titled","windowTitle","closable","miniaturizable","allowResize","level"])w[key]=()=>w;windows.push(w);return w}
}};
const p=createPanel(hs),a=makeItem(),b=makeItem(),menu=()=>[{title:"Native"}];let count=1;
assert.equal(p.bind(a,menu,()=>({...sample,summary:[{label:"Count",value:String(count)}]})),true);assert.equal(p.bind(b,menu,()=>sample),true);assert.equal(windows.length,0);
a.click("left");const first=webs.at(-1);assert.equal(first.loads,1);assert.ok(first.html.includes(">1</div>"));
count=2;assert.equal(p.update(a),false);assert.equal(first.queue.length,0);assert.equal(first.handler("__ready"),"Ready");assert.equal(first.queue.length,1);
count=3;assert.equal(p.update(a),false);first.apply();assert.ok(first.html.includes(">2</div>"));assert.equal(first.queue.length,1);first.apply();assert.ok(first.html.includes(">3</div>"));assert.equal(first.loads,1);assert.equal(p.update(a),false);
b.click("left");assert.equal(first.destroyed,true);assert.equal(p.update(a),false);b.click("right");assert.equal(native,1);assert.equal(webs.at(-1).destroyed,true);
a.click("left");windows.at(-1).hide();assert.equal(webs.at(-1).destroyed,true);
const c=makeItem();p.bind(c,menu,()=>{throw Error("fixture")});c.click("left");assert.equal(native,2);assert.equal(createPanel({}).bind(c,menu,()=>sample),false);
let dispatched=0,value="1 MB";const d=makeItem();p.bind(d,menu,()=>({...sample,sections:[{title:"Apps",rows:[{label:"Fixture",value,action:{label:"Quit fixture",run(){dispatched++;return "Confirm"}}}]}]}));d.click("left");const w=webs.at(-1);
const key=html=>/data-action="(a\d+)"/.exec(html)?.[1];const initial=key(w.html);assert.ok(initial);assert.ok(w.html.includes("nonce-panel-actions"));w.handler("__ready");value="2 MB";assert.equal(p.update(d),true);const staged=key(w.queue[0].script.replace(/\\"/g,'"'));assert.ok(staged&&staged!==initial);
assert.equal(w.handler(initial),"Confirm");assert.equal(w.handler(initial),"Action unavailable");assert.equal(dispatched,1);
assert.equal(w.handler(staged),"Confirm");assert.equal(dispatched,2);
w.apply();assert.equal(w.handler(initial),"Action unavailable");assert.equal(w.handler(staged),"Action unavailable");assert.equal(w.queue.length,1);w.apply();const current=key(w.html);assert.ok(current!==initial&&current!==staged);assert.equal(w.loads,1);
value="3 MB";p.update(d);w.apply(false);assert.equal(w.handler("invalid"),"Action unavailable");assert.equal(p.update(d),true);w.apply();assert.ok(w.html.includes("3 MB"));
value="4 MB";p.update(d);d.click("left");w.apply();assert.equal(w.handler(current),"Action unavailable");assert.equal(p.update(d),false);
const blocked=makeItem();p.bind(blocked,menu,()=>({...sample,sections:[{title:"Apps",rows:[{label:"Protected",value:"1 MB",action:{label:"Quit Protected",reason:"Protected app"}}]}]}));blocked.click("left");assert.ok(webs.at(-1).html.includes('disabled aria-disabled="true"'));assert.ok(webs.at(-1).html.includes("Protected app"));blocked.click("left");
const original=hs.ui.webview;hs.ui.webview=()=>{const w=original();delete w.onMessage;return w};d.click("left");assert.ok(webs.at(-1).html.includes("WebView actions unavailable"));assert.ok(webs.at(-1).html.includes("static snapshot"));d.click("left");
console.log("Menu panels async checks PASS");

assert.ok(renderPanel({...sample,sections:[{title:"Jobs",rows:[{label:"Enrich",value:"Scheduled",actionKind:"run",actionLabel:"Run enrich",actionKey:"a1"}]}]}).includes('>▶</button>'));

assert.match(renderPanel(sample,true), /id="action-feedback" class="action-feedback" role="status" aria-atomic="true">/);
assert.match(renderPanel(sample,true), /\.action-feedback\{position:fixed;[^}]*inset:auto auto 10px 10px;max-width:min\(260px,calc\(100vw - 108px\)\);[^}]*pointer-events:none/);
assert.match(renderPanel(sample,true), /\.action-feedback:empty\{opacity:0\}/);assert.ok(renderPanel(sample,true).includes('WebView bridge unavailable · use right-click menu'));

assert.ok(renderPanel({...sample,sections:[{title:"Jobs",rows:[{label:"Enrich",value:"Running",actionKind:"run",actionLabel:"Run enrich",actionKey:"a1",copyActionKind:"copy",copyActionLabel:"Copy latest enrich log",copyActionKey:"a2"}]}]}).includes('aria-label="Copy latest enrich log"'));

const grouped=renderPanel({...sample,layout:"services",sections:[{title:"Ferma",headingStatus:"3/3",headingTone:"normal",rows:[{label:"Enrich",value:"Running",ratio:.3,actionKind:"run",actionLabel:"Run enrich",actionKey:"a1"}]}]});assert.ok(grouped.includes('class="services-layout"'));assert.ok(grouped.includes('class="section-count normal">3/3'));assert.ok(grouped.includes('aria-label="Run enrich"'));

const compact=renderPanel({title:"Services",layout:"services",summary:[],sections:[{title:"Jobs",rows:[{label:"Import",value:"Complete",detail:"Long diagnostic",compactDetail:"Short status"}]}]});assert.ok(compact.includes('title="Long diagnostic">Short status'));assert.ok(!compact.includes('<div class="summary">'));
const {createJobActions}=require("../modules/job-actions.js");const ctl=createJobActions({},()=>{},{resolveFermaJob:id=>id==="enrich"?{id,command:"enrich",manualStart:true}:{id,command:"import",manualStart:true}});assert.equal(ctl.action("enrich",null).attention,true);assert.equal(ctl.action("import","Already running").attention,undefined);

const compactBlocked=makeItem();p.bind(compactBlocked,menu,()=>({title:"Services",layout:"services",sections:[{title:"Ferma",rows:[{label:"Enrichment",value:"Manual",detail:"Manual only",compactDetail:"Manual",action:ctl.action("enrich",null)}]}]}));compactBlocked.click("left");assert.ok(webs.at(-1).html.includes(">Manual · vArc Publisher unavailable</div>"));assert.ok(webs.at(-1).html.includes('disabled aria-disabled="true"'));compactBlocked.click("left");

const requestTasks=[];const requestHost={task:{create(bin,args,finish,env,output){let t={finish,output,start(){},closeInput(){},kill9(){}};requestTasks.push(t);return t;}},timer:{doAfter(){return {stop(){}}}}};const requestCtl=createJobActions(requestHost,()=>{},{resolveFermaJob:id=>({id,command:"import",manualStart:true})});requestCtl.action("import",null,"run-1").run();requestTasks[0].output("stdout",'{"status":"accepted"}');requestTasks[0].finish(0);assert.ok(requestCtl.decorate({rows:[{jobId:"import-90d"},{jobId:"import",runIdentity:"run-1",detail:"last"}]}).rows[1].detail.includes("Run accepted"));assert.equal(requestCtl.decorate({rows:[{jobId:"import",runIdentity:"run-2",detail:"new"}]}).rows[0].detail,"new");

const blockedRow=ctl.decorate({rows:[{jobId:"enrich",tone:"normal",value:"Manual idle",action:ctl.action("enrich",null)}]}).rows[0];assert.equal(blockedRow.tone,"warning");assert.equal(blockedRow.value,"Manual idle");

// Job layout keeps operational metrics readable and diagnostic detail out of the main flow.
const readable=renderPanel({title:"Services",layout:"services",sections:[{title:"Ferma",rows:[{label:"Enrichment",value:"900 / 10,000 left",jobStatus:"Ready",jobMetric:"900 / 10,000",metricSuffix:"left",tone:"normal",ratio:.91,detail:"Verbose diagnostic timestamp",compactDetail:"",actionLabel:"Start Enrich",actionKind:"run",actionKey:"a1"}]}]});
assert.ok(readable.includes('class="job-number">900 / 10,000</span>'));assert.ok(readable.includes('class="job-state normal"><span class="status-glyph" aria-hidden="true">✓</span>Ready</span>'));assert.ok(readable.includes('class="job-unit">left</span>'));assert.ok(readable.includes('title="Verbose diagnostic timestamp"'));assert.ok(!readable.includes('>Verbose diagnostic timestamp<'));assert.ok(readable.includes('aria-label="Start Enrich"'));assert.ok(readable.includes('aria-valuenow="91"'));assert.ok(readable.includes('.services-layout .job-number{font-size:24px'));assert.ok(readable.includes('.services-layout .row-action{width:28px;height:28px;border:0'));

const dashboard=renderPanel({title:"Services",layout:"services",sections:[{title:"Data Pipes",rows:[{label:"Collection",jobStatus:"Done",tone:"normal",metrics:[{label:"Sources",value:"3"},{label:"History ready",value:"2 / 3"}],groups:[{label:"Games",value:"2",unit:"sources"}],compactDetail:"Last 17:00"}]}]});assert.ok(dashboard.includes('<dl class="job-metrics">'));assert.ok(dashboard.includes('<dt>Games</dt><dd>2'));assert.ok(dashboard.includes('--paper:#1c1c1c;--card:#292929'));assert.ok(dashboard.includes('border-radius:6px;background:var(--card)'));
const ramHeader=renderPanel({title:"PM2",headerMemory:"239 MB",layout:"services",sections:[]});assert.ok(ramHeader.includes('class="memory-number">239 MB</span>'));assert.ok(ramHeader.includes('class="memory-label">PM2 RAM</span>'));assert.ok(!ramHeader.includes('<h1>Services</h1>'));assert.ok(ramHeader.includes('margin:0 0 8px;padding:8px 10px 9px;border:0'));assert.ok(ramHeader.includes('.services-layout .row+.row{border-top:1px solid var(--line)}'));assert.ok(renderPanel({title:"PM2",headerMemory:"—",layout:"services",sections:[]}).includes('class="memory-number">—</span>'));

const compactComp=renderPanel({...sample,layout:"services",sections:[{title:"Ferma",rows:[
 {label:"Import 30d",groupTitle:"Import",compactPeriod:"30d",jobStatus:"Running",jobMetric:"88 / 221",metricSuffix:"repos",compactDetail:"4,377 commits",ratio:88/221,copyActionLabel:"Copy latest import log",copyActionKey:"a20"},
 {label:"Import 90d",groupTitle:"Import",compactPeriod:"90d",jobStatus:"Scheduled",compactDetail:"Next 16:20"},
 {label:"Publish 90d",groupTitle:"Publish",compactPeriod:"90d",jobStatus:"Complete",jobMetric:"16:35",metricSuffix:"published",compactDetail:"Next 17:35",copyActionLabel:"Copy latest publish-90d log",copyActionKey:"a21"},
 {label:"Enrichment",jobStatus:"Review",jobMetric:"170 / 14,064",metricSuffix:"left",ratio:.98}
]}]});
assert.equal((compactComp.match(/class="job-group"/g)||[]).length,2);
assert.equal((compactComp.match(/class="row job-row job-compact"/g)||[]).length,3);
assert.ok(compactComp.includes('aria-label="Import 30d"'));
assert.ok(compactComp.includes('aria-label="Import 30d progress"'));
assert.ok(compactComp.includes('aria-label="Copy latest publish-90d log"'));
assert.ok(compactComp.includes('>Next 17:35</div>'));
assert.equal((compactComp.match(/class="row job-row"/g)||[]).length,1,"Enrichment retains its standard rich row");
