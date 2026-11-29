function isRuntimePath(root, path) {
    const rel = path.startsWith(root + "/") ? path.slice(root.length + 1) : "";
    return rel === "init.js" || rel === "modules" ||
        (rel.startsWith("modules/") && !rel.split("/").some(x => x.startsWith(".")) &&
         !/\.local\.(js|json)$/.test(rel) && /\.(js|json)$/.test(rel));
}

function startReload(api, root, indexLock, log = console) {
    let timer = null, retries = 0;
    // Lightweight fallback for coalesced or missed FSEvents. Compare source contents only.
    function fingerprint() {
        if (typeof api.fs.listRecursive !== "function" || typeof api.fs.read !== "function") return null;
        const names = api.fs.listRecursive(root + "/modules");
        if (!names) return null;
        const paths = [root + "/init.js", ...names.map(n=>root+"/modules/"+n).filter(p=>isRuntimePath(root,p))].sort();
        const values = paths.map(p=>api.fs.read(p));
        return values.some(v=>typeof v!=="string") ? null : JSON.stringify([paths,values]);
    }
    let baseline = fingerprint();
    function schedule(delay) {
        if (timer) timer.stop();
        timer = api.timer.doAfter(delay, attempt);
    }
    function attempt() {
        timer = null;
        if (typeof api.fs.exists === "function" ? api.fs.exists(indexLock) : !!api.fs.attributes(indexLock)) {
            if (++retries <= 30) schedule(1);
            else log.warn("[Hot Reload] Git is still busy; reload manually after Git completes");
            return;
        }
        retries = 0;
        log.log("[Hot Reload] Runtime changed; reloading");
        api.reload();
    }
    const watcher = api.fs.createPathWatcher(root);
    watcher.setCallback((paths, flags = []) => {
        const uncertain = flags.some(f=>f.some(x=>["mustScanSubDirs","userDropped","kernelDropped","rootChanged"].includes(x)));
        if (!uncertain && !paths.some(path => isRuntimePath(root, path))) return;
        retries = 0;
        schedule(0.75);
    });
    watcher.start();
    if (baseline !== null && typeof api.timer.doEvery === "function") {
        api.timer.doEvery(10, () => {
            if (timer || (typeof api.fs.exists==="function" && api.fs.exists(indexLock))) return;
            const now = fingerprint();
            if (now !== null && now !== baseline) { retries=0; schedule(0.75); }
        });
    }
    log.log("[Hot Reload] Watching checkout");
    return watcher;
}

module.exports = { isRuntimePath, startReload };
