const assert = require("node:assert/strict");
const start = require("../modules/memory-monitor.js");
async function verify(start, assert) {
    const app = {pid:10,name:"Comet",kind:"standard",bundlePath:"/Applications/Comet.app",activate(){activated++}};
    const helper = {pid:11,name:"Comet Helper",kind:"accessory",bundlePath:"/Applications/Comet.app/Contents/Frameworks/Comet Helper.app"};
    const finder = {pid:20,name:"Finder",kind:"standard",bundlePath:"/System/Library/CoreServices/Finder.app"};
    const top = "PhysMem: 14G used (2G wired, 4G compressor), 1G unused.\nPID PPID MEM\n10 1 1G\n11 10 2G+\n12 1 512M\n20 1 200M\n30 1 100M\n";
    const ps = "10 /Applications/Comet.app/Contents/MacOS/Comet\n11 /Applications/Comet.app/Contents/Frameworks/Comet Helper.app/Contents/MacOS/Comet Helper\n12 /Applications/Comet.app/Contents/Frameworks/Comet Helper.app/Contents/MacOS/Comet Helper\n20 /System/Library/CoreServices/Finder.app/Contents/MacOS/Finder\n30 /usr/bin/node\n";
    let activated=0,calls=0,reject=false,tick,healthTick,open=0,alerts=0;
    const items=[];
    const makeItem=()=>({title:"",setTooltip(){},setIcon(icon){this.icon=icon},setMenu(menu){this.menu=menu}});
    const diskItem=makeItem(), item=makeItem();
    const Image={fromSymbol(name){return {name}}}, Color={hex(value){return value}};
    let rendered=0,destroyed=0;
    const hs={notify:{show(){alerts++}},menubar:{create(hidden){assert(hidden===false,"visible startup");const next=items.length?item:diskItem;items.push(next);return next}},canvas:{create(){return {appendElements(elements){this.elements=elements},imageFromCanvas(){rendered++;return {tone:this.elements[1].fillColor}},destroy(){destroyed++}}}},application:{runningApplications(){return [app,helper,finder]}},task:{async runAsync(path){if(path==="/bin/sh")return {stdout:"Mach Virtual Memory Statistics: (page size of 16384 bytes)\nPages free: 65536.\nPages inactive: 131072.\nPages speculative: 32768.\n---PRESSURE---\n2\n---SWAP---\ntotal = 4096.00M used = 1024.00M free = 3072.00M\n---DISK---\nFilesystem 1024-blocks Used Available Capacity iused ifree %iused Mounted on\n/dev/disk3s5 239075328 205520896 7444889 97% 1 2 3% /System/Volumes/Data\n"};if(path==="/usr/bin/open"){open++;return {exitCode:0,stdout:""}}calls++;if(reject)throw Error("sample failed");return {exitCode:0,stdout:path.endsWith("/top")?top:ps}}},timer:{doEvery(seconds,fn){if(seconds===5)healthTick=fn;else {assert(seconds===30,"refresh cadence");tick=fn}}}};
    const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
    const rows=()=>typeof item.menu==="function"?item.menu():item.menu;
    start(hs,Image,Color);assert(item.title==="—"&&diskItem.title==="—","visible before sample");tick();assert(calls===2,"overlapping sample suppressed");await flush();
    assert(item.title==="3.0 GB"&&diskItem.title==="7.1 GB","grouped footprint");
    assert(items.length===2,"two native items");assert(item.titleColor==="#CF9694"&&diskItem.titleColor===item.titleColor,"muted matching text");assert(item.icon.tone===item.titleColor&&diskItem.icon.tone===diskItem.titleColor,"matching icon tint");assert(rendered===2&&destroyed===2,"cached canvas lifecycle");assert(diskItem.menu===item.menu,"shared menu");
    assert(alerts===1,"high risk notification");await healthTick();assert(alerts===1,"no repeated notification");assert(rendered===2,"no redraw on stable risk");assert(rows().some(r=>r.title==="Risk  ·  High"),"high risk");assert(rows().some(r=>r.title==="SSD free  ·  7.1 GB"),"SSD headroom");assert(rows().some(r=>r.title==="Comet  ·  3.5 GB"),"app row");assert(rows().some(r=>r.title==="Memory pressure  ·  Elevated"),"pressure");assert(rows().some(r=>r.title==="Swap used  ·  1.0 GB"),"swap");
    assert(!rows().some(r=>r.title.startsWith("Comet Helper")),"nested helper grouped");
    assert(rows().find(r=>r.title==="Background processes").menu.some(r=>r.title==="node  ·  100 MB"),"background row");
    rows().find(r=>r.title.startsWith("Comet  ·")).fn();assert(activated===1,"activation");
    rows().find(r=>r.title==="Open Activity Monitor").fn();assert(open===1,"Activity Monitor");
    reject=true;await tick();await flush();assert(item.title==="3.0 GB"&&diskItem.title==="7.1 GB","stale data retained");assert(rows().some(r=>r.title.includes("stale")),"stale marked");
    reject=false;await tick();await flush();assert(item.title==="3.0 GB"&&diskItem.title==="7.1 GB","recovers");
}
verify(start, (ok, message) => assert.ok(ok, message)).then(() => console.log("memory monitor PASS"), error => { console.error(error); process.exitCode=1; });

const G=1024**3;
const h=start.memoryHealth("Mach Virtual Memory Statistics: (page size of 16384 bytes)\nPages free: 65536.\nPages inactive: 131072.\nPages speculative: 32768.\nPages occupied by compressor: 409600.\nSwapouts: 12666952.\n","2","total = 2048.00M used = 1012.75M free = 1035.25M","Filesystem 1024-blocks Used Available Capacity iused ifree %iused Mounted on\n/dev/disk3s5 239075328 205520896 7444889 97% 1 2 3% /System/Volumes/Data\n");
assert.equal(h.available,3*G);
assert.equal(h.diskFree,7444889*1024);
assert.equal(h.compressed,409600*16384);
assert.equal(start.assessRisk(h),"High");
assert.equal(start.assessRisk({...h,diskFree:30*G,pressure:"Normal"}),"Normal");
assert.equal(start.assessRisk({...h,diskFree:null,pressure:"Normal"}),"Unknown");
assert.equal(start.trend(h,{...h,swapoutBytes:h.swapoutBytes+50*1024**2},5).outRate,10*1024**2);
