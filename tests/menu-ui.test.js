const assert=require("node:assert/strict");
const {renderPanel,panelFrame,createPanel}=require("../modules/menu-ui.js");
const sample={title:"<script>alert(1)</script>",state:{label:"Online",tone:"normal"},summary:[{label:"RAM",value:"36 MB"}],sections:[{title:"Services",rows:[{label:"A & B",value:"1 MB",ratio:2,tone:"critical",detail:"0%"}]}]};
const html=renderPanel(sample);
assert.ok(html.includes("&lt;script&gt;")&&!html.includes("<script>"));assert.ok(html.includes("A &amp; B"));assert.ok(html.includes("width:100%"));assert.ok(html.includes("prefers-color-scheme:dark"));assert.ok(html.includes("default-src 'none'"));assert.ok(html.includes("36 MB"));
const rect=panelFrame({x:-800,y:25,w:800,h:600},{x:-5},420);assert.equal(rect.x,-378);assert.equal(rect.y,33);assert.equal(rect.h,420);assert.equal(panelFrame({x:0,y:0,w:200,h:200},{x:1},400),null);
let windows=[],webs=[],native=0;
const makeItem=()=>({setClickCallback(fn){this.click=fn},popUpMenu(rows){native++;assert.equal(rows[0].title,"Native")}});
const hs={mouse:{getCurrentScreen:()=>({frame:{x:0,y:25,w:1200,h:700}}),absolutePosition:()=>({x:1000,y:10})},ui:{
    webview(){const w={onMessage(name,fn){this.handler=fn;this.handlerName=name;return this},loadHTML(s){this.html=s;return this},destroy(){this.destroyed=true}};webs.push(w);return w},
    window(frame){const w={frame,destroyed:false,show(){this.shown=true;return this},destroy(){this.destroyed=true;if(this.web)this.web.destroy()},webview(wv){this.web=wv;return this},onHide(fn){this.hide=fn;return this}};for(const key of ["titled","windowTitle","closable","miniaturizable","allowResize","level"])w[key]=()=>w;windows.push(w);return w}
}};
const p=createPanel(hs),a=makeItem(),b=makeItem(),menu=()=>[{title:"Native"}];let count=1;
assert.equal(p.bind(a,menu,()=>({...sample,summary:[{label:"Count",value:String(count)}]})),true);assert.equal(p.bind(b,menu,()=>sample),true);assert.equal(windows.length,0);
a.click("left");assert.equal(windows.length,1);assert.equal(windows[0].shown,true);assert.ok(webs[0].html.includes(">1</div>"));count=9;assert.equal(p.update(a),true);assert.ok(webs[0].html.includes(">9</div>"));assert.equal(windows.length,1);assert.equal(p.update(a),false);assert.equal(p.update(b),false);a.click("left");assert.equal(windows[0].destroyed,true);assert.equal(webs[0].destroyed,true);assert.equal(p.update(a),false);
count=2;a.click("left");assert.ok(webs[1].html.includes(">2</div>"));b.click("left");assert.equal(windows[1].destroyed,true);assert.equal(windows[2].shown,true);b.click("right");assert.equal(windows[2].destroyed,true);assert.equal(native,1);
a.click("left");windows[3].hide();assert.equal(windows[3].destroyed,true);
const c=makeItem();assert.equal(p.bind(c,menu,()=>{throw Error("fixture")}),true);c.click("left");assert.equal(native,2);assert.equal(createPanel({}).bind(c,menu,()=>sample),false);
let dispatched=0,actionValue="1 MB";const d=makeItem();p.bind(d,menu,()=>({...sample,sections:[{title:"Apps",rows:[{label:"Fixture",value:actionValue,action:{label:"Quit fixture",run(){dispatched++;return "Confirm"}}}]}]}));d.click("left");
const actionWeb=webs.at(-1);assert.ok(actionWeb.html.includes('data-action="a0"'));assert.ok(actionWeb.html.includes("nonce-panel-actions"));assert.equal(actionWeb.handler("42"),"Action unavailable");assert.equal(dispatched,0);
actionValue="2 MB";assert.equal(p.update(d),true);assert.ok(actionWeb.html.includes('data-action="a1"'));assert.equal(actionWeb.handler("a0"),"Action unavailable");assert.equal(actionWeb.handler("a1"),"Confirm");assert.equal(dispatched,1);assert.equal(actionWeb.handler("a1"),"Action unavailable");
d.click("left");assert.equal(actionWeb.handler("a1"),"Action unavailable");
d.click("left");const expired=webs.at(-1);d.click("left");assert.equal(expired.handler("a2"),"Action unavailable");assert.equal(dispatched,1);
const blocked=makeItem();p.bind(blocked,menu,()=>({...sample,sections:[{title:"Apps",rows:[{label:"Protected",value:"1 MB",action:{label:"Quit Protected",reason:"Protected app"}}]}]}));blocked.click("left");
assert.ok(webs.at(-1).html.includes('disabled aria-disabled="true"'));assert.ok(webs.at(-1).html.includes("Protected app"));blocked.click("left");
const original=hs.ui.webview;hs.ui.webview=()=>{const w=original();delete w.onMessage;return w};d.click("left");
assert.ok(webs.at(-1).html.includes('disabled aria-disabled="true"'));assert.ok(webs.at(-1).html.includes("WebView actions unavailable"));assert.ok(!webs.at(-1).html.includes('data-action="a0"'));d.click("left");
console.log("Menu panels checks PASS");
