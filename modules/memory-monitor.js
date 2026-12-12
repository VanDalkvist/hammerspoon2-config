// Hammerspoon 2 · memory monitor (physical footprint).
function bytes(token) {
    const m = /^(\d+(?:\.\d+)?)([BKMGT])?[+-]?$/.exec(token);
    return m ? Number(m[1]) * 1024 ** ("BKMGT".indexOf(m[2] || "B")) : null;
}

function snapshot(top, ps, apps) {
    const paths = new Map();
    for (const line of ps.split("\n")) {
        const m = /^\s*(\d+)\s+(.+?)\s*$/.exec(line);
        if (m) paths.set(Number(m[1]), m[2]);
    }
    const procs = new Map();
    let header = false;
    for (const line of top.split("\n")) {
        if (/^\s*PID\s+PPID\s+MEM\s*$/.test(line)) { header = true; continue; }
        if (!header) continue;
        const m = /^\s*(\d+)\s+(\d+)\s+(\S+)\s*$/.exec(line);
        if (!m) continue;
        const size = bytes(m[3]);
        if (size !== null) procs.set(Number(m[1]), {parent:Number(m[2]), size});
    }
    if (!header || !procs.size) throw new Error("No process memory data from top");
    const topApps = apps.filter(app => !app.bundlePath || !apps.some(parent => parent.pid !== app.pid && parent.bundlePath && app.bundlePath.startsWith(parent.bundlePath + "/")));
    const roots = new Map(topApps.map(app => [app.pid, app]));
    const bundles = topApps.filter(app => app.bundlePath).sort((a,b) => b.bundlePath.length-a.bundlePath.length);
    const totals = new Map();
    const other = [];
    function owner(pid) {
        const visited = new Set();
        while (pid > 1 && !visited.has(pid)) {
            visited.add(pid);
            if (roots.has(pid)) return roots.get(pid);
            const path = paths.get(pid) || "";
            const bundle = bundles.find(app => path.startsWith(app.bundlePath + "/"));
            if (bundle) return bundle;
            pid = procs.get(pid)?.parent || 0;
        }
        return null;
    }
    for (const [pid, proc] of procs) {
        const app = owner(pid);
        if (app) {
            const group = totals.get(app.pid) || {pid:app.pid, name:app.name, bundleID:app.bundleID, size:0, count:0};
            group.size += proc.size; group.count++;
            totals.set(app.pid, group);
        } else {
            const path = paths.get(pid);
            other.push({pid, name:path ? path.split("/").pop() : "PID " + pid, size:proc.size});
        }
    }
    const compare = (a,b) => b.size-a.size;
    const physical = /^PhysMem:\s+(\S+)\s+used\b.*?(\S+)\s+unused\b/m.exec(top);
    return {apps:[...totals.values()].sort(compare), other:other.sort(compare), used:physical ? bytes(physical[1]) : null, unused:physical ? bytes(physical[2]) : null};
}

function format(size) {
    if (size === null) return "—";
    return size >= 1024 ** 3 ? (size / 1024 ** 3).toFixed(1) + " GB" : Math.round(size / 1024 ** 2) + " MB";
}


function memoryHealth(vm, pressure, swap, disk = "") {
    const pageSize = /page size of (\d+) bytes/.exec(vm);
    const pages = name => {
        const line = vm.split("\n").find(line => line.startsWith(name + ":"));
        const value = line && /:\s*(\d+)\.?$/.exec(line);
        return value ? Number(value[1]) : null;
    };
    const free = pages("Pages free"), inactive = pages("Pages inactive");
    const available = pageSize && [free,inactive].every(n=>n!==null) ? (free+inactive)*Number(pageSize[1]) : null;
    const levels = {"1":"Normal","2":"Elevated","4":"Critical"};
    const used = /\bused\s*=\s*(\d+(?:\.\d+)?[KMGT])/i.exec(swap);
    const freeSwap = /\bfree\s*=\s*(\d+(?:\.\d+)?[KMGT])/i.exec(swap);
    const line = disk.split("\n").find(l=>/\s\/System\/Volumes\/Data\s*$/.test(l));
    const columns = line?.trim().split(/\s+/);
    const diskFree = columns && /^\d+$/.test(columns[3]) ? Number(columns[3])*1024 : null;
    const compressed = pages("Pages occupied by compressor"), swapouts = pages("Swapouts");
    return {available, pressure:levels[pressure.trim()]||"Unknown", swap:used?bytes(used[1].toUpperCase()):null,
        swapFree:freeSwap?bytes(freeSwap[1].toUpperCase()):null, diskFree,
        compressed:pageSize&&compressed!==null?compressed*Number(pageSize[1]):null,
        swapoutBytes:pageSize&&swapouts!==null?swapouts*Number(pageSize[1]):null};
}
const defaultThresholds = Object.freeze({
    ssdWarningGB: 10,
    ssdCriticalGB: 5,
    braveWarningGB: 5,
    braveCriticalGB: 10,
    combinedCriticalSSDGB: 10
});
function loadThresholds(fs, warn = message => console.error(message)) {
    if (!fs) return defaultThresholds;
    try {
        const path = fs.homeDirectory() + "/.config/Hammerspoon2/memory-monitor.local.json";
        const exists = typeof fs.exists === "function" ? fs.exists(path) : !!fs.attributes(path);
        if (!exists) return defaultThresholds;
        const raw = fs.read(path);
        const overrides = JSON.parse(raw);
        if (!overrides || typeof overrides !== "object" || Array.isArray(overrides) ||
            Object.keys(overrides).some(key => !Object.hasOwn(defaultThresholds, key))) throw Error("unknown setting");
        const settings = {...defaultThresholds, ...overrides};
        if (Object.values(settings).some(value => typeof value !== "number" || !Number.isFinite(value) || value <= 0) ||
            settings.ssdCriticalGB >= settings.ssdWarningGB ||
            settings.braveWarningGB >= settings.braveCriticalGB ||
            settings.combinedCriticalSSDGB < settings.ssdCriticalGB) throw Error("invalid threshold");
        return Object.freeze(settings);
    } catch (_) {
        warn("[Memory monitor] Invalid threshold config; using defaults");
        return defaultThresholds;
    }
}
function assessRisk(h, settings = defaultThresholds) {
    const G=1024**3;
    const disk = diskRisk(h.diskFree, settings);
    if (h.pressure==="Critical" || disk==="High" ||
        (h.pressure==="Elevated" && h.diskFree!==null && h.diskFree<settings.combinedCriticalSSDGB*G)) return "High";
    if (h.pressure==="Elevated" || disk==="Elevated") return "Elevated";
    if (h.pressure==="Unknown" || disk==="Unknown") return "Unknown";
    return "Normal";
}
// Independent indicator states; assessRisk retains the combined warning policy.
function ramRisk(health) {
    return health?.pressure === "Critical" ? "High" : health?.pressure === "Elevated" ? "Elevated" : health?.pressure === "Normal" ? "Normal" : "Unknown";
}
function diskRisk(size, settings = defaultThresholds) {
    const G = 1024**3;
    return size == null ? "Unknown" : size < settings.ssdCriticalGB*G ? "High" : size <= settings.ssdWarningGB*G ? "Elevated" : "Normal";
}
function braveRisk(size, settings = defaultThresholds) {
    const G = 1024**3;
    return size == null ? "Unknown" : size >= settings.braveCriticalGB*G ? "High" : size >= settings.braveWarningGB*G ? "Elevated" : "Normal";
}
function trend(previous, next, elapsed) {
    if (!previous || elapsed<=0 || elapsed>60) return {growth:null, outRate:null};
    return {growth:previous.swap!==null&&next.swap!==null?(next.swap-previous.swap)*60/elapsed:null,
        outRate:previous.swapoutBytes!==null&&next.swapoutBytes!==null&&next.swapoutBytes>=previous.swapoutBytes?(next.swapoutBytes-previous.swapoutBytes)/elapsed:null};
}

module.exports = function startMemoryMonitor(hs, Image = typeof HSImage !== "undefined" ? HSImage : null, panel=null, allocated=null) {
const settings = loadThresholds(hs.fs);
// macOS places newly created status items to the left of existing ones.
const item = allocated ? allocated.ram : hs.menubar.create(false);
const diskItem = allocated ? allocated.ssd : hs.menubar.create(false);
const braveItem = allocated ? allocated.brave : hs.menubar.create(false);
item.title = "—";
diskItem.title = "—";
braveItem.title = "—";
function symbol(name) { try { return Image?.fromSymbol(name) || null; } catch (_) { return null; } }
const palettes = {
    light:{High:"#9B3835",Elevated:"#77510C",Normal:"#406044"},
    dark:{High:"#F0A6A2",Elevated:"#E6C17E",Normal:"#A4C6A4"}
};
let appearance = null;
function readAppearance(value) {
    const style = value?.trim().toLowerCase();
    return style === "light" || style === "dark" ? style : null;
}
const iconCache = new Map();
const appliedTones = new Map();
function statusIcon(name, tone) {
    const key=name+":"+tone;
    if (iconCache.has(key)) return iconCache.get(key);
    const base=symbol(name);
    if (!base) return null;
    let image=base;
    {
        let canvas;
        try {
            canvas=hs.canvas.create({x:0,y:0,w:16,h:16});
            const elements=[{type:"image",image:base,frame:{x:1,y:0,w:14,h:14},imageScaling:"scaleProportionally",imageAlignment:"center"}];
            if(tone)elements.push({type:"rectangle",action:"fill",frame:{x:0,y:0,w:16,h:16},fillColor:tone,compositeRule:"sourceIn"});
            canvas.appendElements(elements);
            image=canvas.imageFromCanvas();
            if(!image)return tone?null:base;
        } catch (_) { return tone?null:base; }
        finally { if(canvas)canvas.destroy(); }
    }
    image.template=!tone;
    iconCache.set(key,image);
    return image;
}
function applyTone(target, name, risk) {
    let tone = (risk !== "Normal" || target === braveItem) && appearance ? palettes[appearance][risk] || null : null;
    if (appliedTones.has(target) && appliedTones.get(target) === tone) return;
    let icon = statusIcon(name, tone);
    if (tone && !icon) {
        tone = null;
        icon = statusIcon(name, null);
    }
    if (icon) target.setIcon(icon);
    // Native foreground follows the actual status bar, including wallpaper tint.
    target.titleColor = null;
    appliedTones.set(target, tone);
}
applyTone(item, "memorychip", "Unknown");
applyTone(diskItem, "internaldrive", "Unknown");
applyTone(braveItem, "shield.lefthalf.filled", "Unknown");
let health = null, healthBusy = false, healthStale = false, healthAt = 0, lastAlert = -Infinity;
let rates = {growth:null,outRate:null};
console.log("[Memory monitor] Menu bar item created");
item.setTooltip("Estimated reclaimable RAM");
diskItem.setTooltip("Free SSD space");
braveItem.setTooltip("Brave · estimated total physical footprint");
let current = null;
let nativeApps = new Map();
let sampledAt = null;
let busy = false,refreshQueued=false,terminationWatcher=false;
let error = null;
let hasSample = false;

function renderTitle() {
    const unavailable=healthStale||!health;
    item.title = unavailable ? "—" : format(health.available);
    diskItem.title = unavailable ? "—" : format(health.diskFree);
    const brave = current?.apps.filter(app => /^com\.brave\.Browser(?:\.(?:beta|nightly|dev))?$/i.test(app.bundleID||""));
    const braveTotal = brave?.length ? brave.reduce((total, app)=>total+app.size,0) : null;
    braveItem.title = error ? "—" : format(braveTotal);
    braveItem.setTooltip("Brave · "+(error?"sample stale":!current?"waiting for sample":braveTotal===null?"not running or not observed":"estimated total physical footprint · "+format(braveTotal)));
    const ramState = ramRisk(unavailable ? null : health);
    const diskState = diskRisk(unavailable ? null : health.diskFree, settings);
    const braveState = braveRisk(error ? null : braveTotal, settings);
    if (!error && braveTotal !== null) braveItem.setTooltip("Brave · "+braveState+" · estimated total physical footprint · "+format(braveTotal));
    applyTone(item, "memorychip", ramState);
    applyTone(diskItem, "internaldrive", diskState);
    applyTone(braveItem, "shield.lefthalf.filled", braveState);
    diskItem.setTooltip("Free SSD space · "+(healthStale?"stale":diskState));
    item.setTooltip("Estimated available RAM · " + (healthStale ? "stale · " : "") + ramState + (current?.apps[0] ? " · Top: " + current.apps[0].name + " " + format(current.apps[0].size) : ""));
    for(const target of [item,diskItem,braveItem])panel?.update?.(target);
}
async function refreshHealth() {
    if (healthBusy) return;
    healthBusy = true;
    try {
        const result = await hs.task.runAsync("/bin/sh", ["-c", "LC_ALL=C /usr/bin/vm_stat; printf '\\n---PRESSURE---\\n'; /usr/sbin/sysctl -n kern.memorystatus_vm_pressure_level 2>/dev/null; printf '\\n---SWAP---\\n'; LC_ALL=C /usr/sbin/sysctl -n vm.swapusage 2>/dev/null; printf '\\n---DISK---\\n'; LC_ALL=C /bin/df -k /System/Volumes/Data 2>/dev/null; printf '\\n---APPEARANCE---\\n'; /usr/bin/defaults read -g AppleInterfaceStyle 2>/dev/null || printf Light"]);
        const parts = result.stdout.split(/---PRESSURE---|---SWAP---|---DISK---|---APPEARANCE---/);
        appearance = readAppearance(parts[4]);
        const next = memoryHealth(parts[0] || "", parts[1] || "", parts[2] || "", parts[3] || "");
        if (next.available === null) throw Error("vm_stat unavailable");
        const now=Date.now(), risk=assessRisk(next, settings), previousRisk=health?assessRisk(health, settings):"Unknown";
        rates=trend(health,next,(now-healthAt)/1000);
        health = next; healthAt=now; healthStale = false;
        if (risk==="High" && previousRisk!=="High" && now-lastAlert>=300000) {
            lastAlert=now;
            try { hs.notify.show("Memory warning", "High risk · RAM ≈ "+format(next.available)+" · SSD "+format(next.diskFree)+". Save work; close unused apps."); } catch (_) {}
        }
    } catch (_) { healthStale = true; appearance = null; }
    finally { healthBusy = false; renderTitle(); }
}
async function refresh() {
    if (busy) return;
    busy = true;
    try {
        const observed = hs.application.runningApplications();
        const apps = observed
            .filter(app => app.kind === "standard" || app.kind === "accessory")
            .map(app => ({pid:app.pid,name:app.name || "PID " + app.pid,bundlePath:app.bundlePath,bundleID:app.bundleID}));
        const [top, ps] = await Promise.all([
            hs.task.runAsync("/usr/bin/top", ["-l","1","-n","99999","-stats","pid,ppid,mem"]),
            hs.task.runAsync("/bin/ps", ["-axww","-o","pid=,comm="])
        ]);
        const next = snapshot(top.stdout, ps.stdout, apps);
        if (!next.apps.length) throw new Error("No application groups in process snapshot");
        current = next;
        nativeApps = new Map(observed.map(a=>[a.pid,a]));
        sampledAt = new Date();
        if (error || !hasSample) console.log("[Memory monitor] READY");
        hasSample = true;
        error = null;
    } catch (err) {
        error = String(err);
        console.error("[Memory monitor] " + error);
    } finally {
        busy = false;
        renderTitle();
        if(refreshQueued){refreshQueued=false;refresh();}
    }
}
function refreshAfterTermination(){
    if(busy)refreshQueued=true;else refresh();
    refreshHealth();
}
function openActivityMonitor() {
    hs.task.runAsync("/usr/bin/open", ["-a", "Activity Monitor"]).catch(err => console.error("[Memory monitor] " + err));
}
function activate(pid) {
    const app = hs.application.runningApplications().find(app => app.pid === pid);
    if (app) app.activate();
}
function appPathAllowed(path){
    if(typeof path!=="string")return false;
    const clean=path.replace(/\/+$/,"");
    const home=hs.fs?.homeDirectory?.();
    const roots=["/Applications/",...(typeof home==="string"?[home+"/Applications/"]:[])];
    const root=roots.find(r=>clean.startsWith(r));
    if(!root)return false;
    const parts=clean.slice(root.length).split("/");
    return parts.length>0&&parts.every(p=>p&&p!=="."&&p!=="..")&&
        /\.app$/i.test(parts.at(-1))&&parts.slice(0,-1).every(p=>!/\.app$/i.test(p));
}
function appUnavailable(app){
    if(!app)return "App identity unavailable";
    if(app.kind!=="standard")return "Background or accessory app";
    if(app.isRunning!==true)return "Running state unavailable";
    if(!Number.isInteger(app.pid)||app.pid<=1||typeof app.bundleID!=="string"||!app.bundleID)return "App identity unavailable";
    if(/^(?:com\.apple\.|org\.hammerspoon\.|com\.hammerspoon\.)/i.test(app.bundleID)||/hammerspoon/i.test(app.bundlePath||""))return "Protected app";
    if(!appPathAllowed(app.bundlePath))return "Outside Applications folder";
    if(typeof app.kill!=="function")return "Quit API unavailable";
    return null;
}
function eligibleApp(app){return appUnavailable(app)===null;}
let pendingQuitDialog=null;
function quitAction(group){
    const label="Quit "+group.name,target=nativeApps.get(group.pid);
    const reason=appUnavailable(target);
    if(reason)return {label,reason};
    if(typeof hs.ui?.dialog!=="function"||typeof hs.ui?.alert!=="function")return {label,reason:"Native confirmation unavailable"};
    const identity={pid:target.pid,bundleID:target.bundleID,bundlePath:target.bundlePath};
    const same=a=>eligibleApp(a)&&a.pid===identity.pid&&a.bundleID===identity.bundleID&&a.bundlePath===identity.bundlePath;
    const valid=()=>!error&&same(target)&&hs.application.runningApplications().some(same);
    const alert=message=>hs.ui.alert(message).duration(3).show();
    return {label,run(){
        if(!valid()){alert("Application is no longer available");return "Application changed";}
        if(pendingQuitDialog){try{pendingQuitDialog.close();}catch(_){}pendingQuitDialog=null;}
        const dialog=hs.ui.dialog("Quit "+group.name+"?").informativeText("The app may ask you to save changes. It will be asked to quit normally.")
            .buttons(["Cancel","Quit"]).style("warning").onButton(index=>{
                if(pendingQuitDialog!==dialog)return;
                pendingQuitDialog=null;
                if(index!==1)return;
                if(!valid()){alert("Application is no longer available");return;}
                try{
                    const accepted=target.kill();
                    alert(accepted?"Quit requested":"Quit request refused");
                    if(accepted&&!terminationWatcher&&typeof hs.timer.doAfter==="function")hs.timer.doAfter(1,refreshAfterTermination);
                }catch(_){alert("Quit request failed");}
            });
        pendingQuitDialog=dialog;
        try{dialog.show();}catch(error){pendingQuitDialog=null;throw error;}
        return "Confirmation opened";
    }};
}
function panelModel(kind){
    const h=healthStale?null:health,apps=error?[]:(current?.apps||[]);
    const G=1024**3;
    const brave=apps.filter(app=>/^com\.brave\.Browser(?:\.(?:beta|nightly|dev))?$/i.test(app.bundleID||""));
    const braveTotal=brave.length?brave.reduce((n,a)=>n+a.size,0):null;
    const state=risk=>({label:risk,tone:({Normal:"normal",Elevated:"warning",High:"critical",Unknown:"unknown"})[risk]||"unknown"});
    const footer="Live samples · right-click for actions";
    const risk=kind==="ssd"?diskRisk(h?.diskFree,settings):kind==="brave"?braveRisk(braveTotal,settings):ramRisk(h);
    if(kind==="ssd"){
        const free=h?.diskFree??null;
        return {title:"SSD headroom",state:state(risk),height:310,
            summary:[{label:"Free space",value:format(free)},{label:"Warning at",value:settings.ssdWarningGB+" GB"}],
            sections:[{title:"Free-space reserve",note:"Full bar = warning threshold ("+settings.ssdWarningGB+" GB)",rows:[{label:"Available",value:format(free),ratio:free===null?null:free/(settings.ssdWarningGB*G),tone:state(risk).tone,detail:"Critical below "+settings.ssdCriticalGB+" GB"}]}],
            footer:(healthStale?"Health sample stale · ":!h?"Waiting for health sample · ":"")+footer};
    }
    if(kind==="brave"){
        return {title:"Brave footprint",state:state(risk),height:330,
            summary:[{label:"Grouped RAM",value:format(braveTotal)},{label:"Processes",value:brave.length?brave.reduce((n,a)=>n+a.count,0):"—"}],
            sections:[{title:"Browser memory",note:"Full bar = critical threshold ("+settings.braveCriticalGB+" GB)",rows:[{label:"Physical footprint",value:format(braveTotal),ratio:braveTotal===null?null:braveTotal/(settings.braveCriticalGB*G),tone:state(risk).tone,detail:"Warning from "+settings.braveWarningGB+" GB"}]}],
            footer:(error?"Process sample stale · ":!current?"Waiting for process sample · ":braveTotal===null?"Browser not observed · ":"")+footer};
    }
    const max=apps[0]?.size||0;
    return {title:"Memory",state:state(risk),height:510,
        summary:[{label:"Reclaimable",value:format(h?.available??null)},{label:"Pressure",value:h?.pressure||"—"},{label:"Swap used",value:format(h?.swap??null)}],
        sections:[{title:"Top applications",note:error?"Process sample stale":!current?"Waiting for process sample":"Bars relative to largest reported footprint · × to quit",rows:apps.slice(0,5).map(a=>({label:a.name,value:format(a.size),ratio:max>0?a.size/max:null,detail:a.count+" processes",action:quitAction(a)}))},
            {title:"Memory pressure",rows:[{label:"Compressed RAM",value:format(h?.compressed??null)},{label:"Swap-out rate",value:!h||rates.outRate===null?"—":format(rates.outRate)+"/s"}]}],
        footer:(healthStale?"Health sample stale · ":!h?"Waiting for health sample · ":"")+footer};
}
function menu() {
    const rows = [];
    if (health) {
        const risk=assessRisk(health, settings);
        rows.push({title:"Risk  ·  "+risk+(healthStale?" (stale)":""), icon:symbol("shield")});
        rows.push({title:"Reclaimable RAM  ·  ≈ " + format(health.available), icon:symbol("memorychip")});
        rows.push({title:"SSD free  ·  "+format(health.diskFree),icon:symbol("internaldrive")});
        rows.push({title:"Memory pressure  ·  " + health.pressure, icon:symbol("waveform.path.ecg")});
        rows.push({title:"Swap used  ·  " + format(health.swap)});
        rows.push({title:"Swap allocated free  ·  "+format(health.swapFree)});
        rows.push({title:"Swap growth  ·  "+(rates.growth===null?"—":(rates.growth<0?"−":"+")+format(Math.abs(rates.growth))+"/min")});
        rows.push({title:"Swap-out rate  ·  "+(rates.outRate===null?"—":format(rates.outRate)+"/s")});
        rows.push({title:"Compressed RAM  ·  "+format(health.compressed)});
        rows.push({title:"-"});
    } else rows.push({title:"Memory health unavailable"});
    if (current) {
        rows.push({title:"Physical memory used: " + format(current.used)});

        rows.push({title:"Updated " + sampledAt.toLocaleTimeString() + (error ? " · stale" : "")});
        rows.push({title:"-"});
        rows.push({title:"Applications · by memory"});
        const appRow = app => ({title:app.name + "  ·  " + format(app.size),tooltip:app.count + " processes", ...(app.bundleID && Image ? {icon:Image.fromAppBundle(app.bundleID)} : {}),fn:() => activate(app.pid)});
        rows.push(...current.apps.slice(0,10).map(appRow));
        if(current.apps.length>10) rows.push({title:"Other applications ("+(current.apps.length-10)+")",menu:current.apps.slice(10).map(appRow)});
        if(!error){
            const quitRows=current.apps.map(a=>quitAction(a)).filter(a=>typeof a.run==="function").map(a=>({title:a.label,fn:()=>a.run()}));
            if(quitRows.length)rows.push({title:"Quit applications…",menu:quitRows});
        }
        if (current.other.length) {
            rows.push({title:"-"});
            rows.push({title:"Background processes",menu:current.other.slice(0,15).map(p => ({title:p.name + "  ·  " + format(p.size)}))});
        }
    } else {
        rows.push({title:"No memory sample yet"});
    }
    if (error) rows.push({title:"Last refresh failed: " + error});
    rows.push({title:"-"});
    rows.push({title:busy ? "Refreshing…" : "Refresh now",disabled:busy || healthBusy,fn:()=>{refreshHealth();refresh();}});
    rows.push({title:"Force Quit Applications…", icon:symbol("xmark.circle"), fn:()=>hs.timer.doAfter(0.2,()=>hs.eventtap.keyStroke(["alt","cmd"],"escape"))});
    rows.push({title:"Open Activity Monitor",fn:openActivityMonitor});
    return rows;
}
for(const [target,kind] of [[item,"ram"],[diskItem,"ssd"],[braveItem,"brave"]]){
    if(panel?.bind?.(target,menu,()=>panelModel(kind))!==true)target.setMenu(menu);
}
try{
    if(typeof hs.application.on==="function"){
        hs.application.on("didTerminate",app=>{
            if(app&&nativeApps.has(app.pid)&&current?.apps.some(row=>row.pid===app.pid))refreshAfterTermination();
        });
        terminationWatcher=true;
    }
}catch(_){}
hs.timer.doEvery(30, refresh);
hs.timer.doEvery(5, refreshHealth);
refreshHealth();
refresh();

};

module.exports.memoryHealth = memoryHealth;

module.exports.assessRisk = assessRisk;
module.exports.trend = trend;

module.exports.loadThresholds = loadThresholds;
module.exports.diskRisk = diskRisk;
module.exports.braveRisk = braveRisk;
