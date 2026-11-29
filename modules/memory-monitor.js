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
            const group = totals.get(app.pid) || {pid:app.pid, name:app.name, size:0, count:0};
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

module.exports = function startMemoryMonitor(hs) {
const item = hs.menubar.create(false);
item.title = "RAM";
console.log("[Memory monitor] Menu bar item created");
item.setTooltip("Memory monitor · physical footprint");
let current = null;
let sampledAt = null;
let busy = false;
let error = null;
let hasSample = false;

function renderTitle() {
    const largest = current?.apps[0];
    item.title = largest ? "RAM " + format(largest.size) + (error ? " !" : "") : error ? "RAM !" : "RAM";
    item.setTooltip(largest ? largest.name + " · " + format(largest.size) : "Memory monitor");
}
async function refresh() {
    if (busy) return;
    busy = true;
    try {
        const apps = hs.application.runningApplications()
            .filter(app => app.kind === "standard" || app.kind === "accessory")
            .map(app => ({pid:app.pid,name:app.name || "PID " + app.pid,bundlePath:app.bundlePath}));
        const [top, ps] = await Promise.all([
            hs.task.runAsync("/usr/bin/top", ["-l","1","-n","99999","-stats","pid,ppid,mem"]),
            hs.task.runAsync("/bin/ps", ["-axww","-o","pid=,comm="])
        ]);
        const next = snapshot(top.stdout, ps.stdout, apps);
        if (!next.apps.length) throw new Error("No application groups in process snapshot");
        current = next;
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
    }
}
function openActivityMonitor() {
    hs.task.runAsync("/usr/bin/open", ["-a", "Activity Monitor"]).catch(err => console.error("[Memory monitor] " + err));
}
function activate(pid) {
    const app = hs.application.runningApplications().find(app => app.pid === pid);
    if (app) app.activate();
}
item.setMenu(() => {
    const rows = [];
    if (current) {
        rows.push({title:"Physical memory used: " + format(current.used),disabled:true});
        rows.push({title:"Unused: " + format(current.unused) + " · includes cache in used",disabled:true});
        rows.push({title:"Updated " + sampledAt.toLocaleTimeString() + (error ? " · stale" : ""),disabled:true});
        rows.push({title:"-"});
        for (const app of current.apps) {
            rows.push({title:app.name + "  ·  " + format(app.size),tooltip:app.count + " processes",fn:() => activate(app.pid)});
        }
        if (current.other.length) {
            rows.push({title:"-"});
            rows.push({title:"Background processes",menu:current.other.slice(0,15).map(p => ({title:p.name + "  ·  " + format(p.size),disabled:true}))});
        }
    } else {
        rows.push({title:"No memory sample yet",disabled:true});
    }
    if (error) rows.push({title:"Last refresh failed: " + error,disabled:true});
    rows.push({title:"-"});
    rows.push({title:busy ? "Refreshing…" : "Refresh now",disabled:busy,fn:refresh});
    rows.push({title:"Open Activity Monitor",fn:openActivityMonitor});
    return rows;
});
hs.timer.doEvery(30, refresh);
refresh();

};
