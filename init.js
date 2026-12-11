console.log("[Config] Loading desktop modules");
try { require("./modules/screenshots.js"); }
catch (error) { console.error("[Screenshots] FAILED: "+String(error)); }
try { require("./modules/desktop-utilities.js"); }
catch (error) { console.error("[Desktop utilities] Loader FAILED: "+String(error)); }
try { const vpnHost=require("./modules/vpn-panel/index.js").start(hs); if(vpnHost){const previousShutdown=hs.onShutdown; hs.onShutdown=reason=>{try{vpnHost.stop()}finally{if(typeof previousShutdown==="function")previousShutdown(reason)}};} }
catch (error) { console.error("[VPN] Loader unavailable"); }
try { const approvalHost=require("./modules/approvals.js").start(hs); const previousShutdown=hs.onShutdown; hs.onShutdown=reason=>{try{approvalHost.close()}finally{if(typeof previousShutdown==="function")previousShutdown(reason)}}; }
catch (error) { console.error("[Approvals] Loader unavailable"); }
console.log("[Config] Startup complete");
