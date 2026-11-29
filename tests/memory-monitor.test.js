const assert = require("node:assert/strict");
const start = require("../modules/memory-monitor.js");
async function verify(start, assert) {
    const app = {pid:10,name:"Comet",kind:"standard",bundlePath:"/Applications/Comet.app",activate(){activated++}};
    const helper = {pid:11,name:"Comet Helper",kind:"accessory",bundlePath:"/Applications/Comet.app/Contents/Frameworks/Comet Helper.app"};
    const finder = {pid:20,name:"Finder",kind:"standard",bundlePath:"/System/Library/CoreServices/Finder.app"};
    const top = "PhysMem: 14G used (2G wired, 4G compressor), 1G unused.\nPID PPID MEM\n10 1 1G\n11 10 2G+\n12 1 512M\n20 1 200M\n30 1 100M\n";
    const ps = "10 /Applications/Comet.app/Contents/MacOS/Comet\n11 /Applications/Comet.app/Contents/Frameworks/Comet Helper.app/Contents/MacOS/Comet Helper\n12 /Applications/Comet.app/Contents/Frameworks/Comet Helper.app/Contents/MacOS/Comet Helper\n20 /System/Library/CoreServices/Finder.app/Contents/MacOS/Finder\n30 /usr/bin/node\n";
    let activated=0,calls=0,reject=false,tick,healthTick,open=0;
    const item={title:"",setTooltip(){},setMenu(menu){this.menu=menu}};
    const hs={menubar:{create(hidden){assert(hidden===false,"visible startup");return item}},application:{runningApplications(){return [app,helper,finder]}},task:{async runAsync(path){if(path==="/bin/sh")return {stdout:"Mach Virtual Memory Statistics: (page size of 16384 bytes)\nPages free: 65536.\nPages inactive: 131072.\nPages speculative: 32768.\n---PRESSURE---\n2\n---SWAP---\ntotal = 4096.00M used = 1024.00M free = 3072.00M"};if(path==="/usr/bin/open"){open++;return {exitCode:0,stdout:""}}calls++;if(reject)throw Error("sample failed");return {exitCode:0,stdout:path.endsWith("/top")?top:ps}}},timer:{doEvery(seconds,fn){if(seconds===5)healthTick=fn;else {assert(seconds===30,"refresh cadence");tick=fn}}}};
    const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
    const rows=()=>typeof item.menu==="function"?item.menu():item.menu;
    start(hs);assert(item.title==="RAM","visible before sample");tick();assert(calls===2,"overlapping sample suppressed");await flush();
    assert(item.title==="3.5 GB !","grouped footprint");
    assert(rows().some(r=>r.title==="Comet  ·  3.5 GB"),"app row");assert(rows().some(r=>r.title==="Memory pressure  ·  Elevated"),"pressure");assert(rows().some(r=>r.title==="Swap used  ·  1.0 GB"),"swap");
    assert(!rows().some(r=>r.title.startsWith("Comet Helper")),"nested helper grouped");
    assert(rows().find(r=>r.title==="Background processes").menu.some(r=>r.title==="node  ·  100 MB"),"background row");
    rows().find(r=>r.title.startsWith("Comet  ·")).fn();assert(activated===1,"activation");
    rows().find(r=>r.title==="Open Activity Monitor").fn();assert(open===1,"Activity Monitor");
    reject=true;await tick();await flush();assert(item.title==="3.5 GB !","stale data retained");assert(rows().some(r=>r.title.includes("stale")),"stale marked");
    reject=false;await tick();await flush();assert(item.title==="3.5 GB !","recovers");
}
verify(start, (ok, message) => assert.ok(ok, message)).then(() => console.log("memory monitor PASS"), error => { console.error(error); process.exitCode=1; });
