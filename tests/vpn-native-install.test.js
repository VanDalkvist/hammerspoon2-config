const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const {execFileSync}=require("node:child_process");
const {mergeVpnInit,mergeFullInit,isLinked,installNative}=require("../scripts/vpn-native-install.js");
const root=path.resolve(__dirname,".."),source=fs.readFileSync(path.join(root,"init.js"),"utf8");
const old='try { require("./modules/vpn-panel/index.js").start(hs); }';
const catcher='catch (error) { console.error("[VPN] Loader unavailable"); }';
const current="try { const vpnHost=require(\"./modules/vpn-panel/index.js\").start(hs); if(vpnHost){const previousShutdown=hs.onShutdown; hs.onShutdown=reason=>{try{vpnHost.stop()}finally{if(typeof previousShutdown===\"function\")previousShutdown(reason)}};} }";
test("copy-mode exact old and interrupted duplicate init merge preserves unrelated code and one registration",t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"vpn-init-"));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const original='console.log("before");\n'+old+'\n'+catcher+'\nconsole.log("after");\n'+current+'\n';
  const next=mergeVpnInit(original,source);
  assert.equal(next.split("vpn-panel/index.js").length-1,1);
  assert.ok(next.includes('console.log("before");'));assert.ok(next.includes('console.log("after");'));
  assert.ok(next.includes(current));assert.equal(mergeVpnInit(next,source),next);
  const file=path.join(dir,"init.js");fs.writeFileSync(file,next);
  execFileSync(process.execPath,["--check",file]);
  assert.throws(()=>mergeVpnInit('require("./modules/vpn-panel/index.js");',source),/Unknown VPN/);
  assert.throws(()=>mergeVpnInit("// BEGIN managed VPN panel\n",source),/Unclosed/);
});
test("linked config is never overwritten; copied VPN runtime has rollback and unrelated files stay intact",t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"vpn-copy-"));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const init=path.join(dir,"init.js");
  const linked="// BEGIN managed Hammerspoon checkout\nrequire("+JSON.stringify(root+"/init.js")+");\n// END managed Hammerspoon checkout\n";
  assert.equal(isLinked(linked,root),true);
  fs.writeFileSync(init,linked);
  assert.equal(installNative(root,dir).mode,"linked");
  assert.equal(fs.readFileSync(init,"utf8"),linked);
  assert.throws(()=>isLinked(linked,root+"-different"),/differs/);
  const original=old+"\n"+catcher+"\n";
  fs.writeFileSync(init,original);
  fs.mkdirSync(path.join(dir,"modules","vpn-panel"),{recursive:true});
  const oldModule=path.join(dir,"modules","vpn-panel","index.js");
  fs.writeFileSync(oldModule,"old");
  fs.writeFileSync(path.join(dir,"modules","unrelated.js"),"keep");
  const installed=installNative(root,dir);
  assert.equal(installed.mode,"copy");assert.ok(installed.backup);
  assert.equal(fs.readFileSync(oldModule,"utf8"),fs.readFileSync(path.join(root,"modules/vpn-panel/index.js"),"utf8"));
  assert.equal(fs.readFileSync(path.join(installed.backup,"init.js"),"utf8"),original);
  assert.equal(fs.readFileSync(path.join(dir,"modules","unrelated.js"),"utf8"),"keep");
  installed.rollback();
  assert.equal(fs.readFileSync(init,"utf8"),original);assert.equal(fs.readFileSync(oldModule,"utf8"),"old");
  assert.equal(fs.existsSync(path.join(dir,"modules","vpn-panel","favorites.js")),false);
});
test("canonical CI dependency path explicitly permits Git without touching global npm config",async()=>{
  const {update,dependencyArgs}=await import("../scripts/update-vpn.mjs");
  const calls=[];await update({depsOnly:true,run:(bin,args,options)=>calls.push({bin,args,cwd:options.cwd})});
  assert.deepEqual(calls,[{bin:"npm",args:dependencyArgs,cwd:root}]);
  assert.ok(dependencyArgs.includes("--allow-git=all"));
  assert.ok(!dependencyArgs.includes("--global"));
});

test("copy to linked migration removes exact old and managed VPN registration",()=>{
  const {buildConfig}=require("../scripts/link.js");
  for(const init of [old+"\n"+catcher+"\n",mergeVpnInit(old+"\n"+catcher+"\n",source)]){
    const result=buildConfig('console.log("keep");\n'+init,root,root+"/.git/index.lock");
    assert.ok(result.includes('console.log("keep")'));assert.ok(!result.includes("vpn-panel/index.js"));
    assert.equal(isLinked(result,root),true);assert.equal(buildConfig(result,root,root+"/.git/index.lock"),result);
  }
  assert.throws(()=>buildConfig('require("./modules/vpn-panel/index.js");',root,"lock"),/Unknown VPN/);
});
test("full canonical update publishes compatible generation, failed publication rolls back owned native files and preserves prior pointer",async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"vpn-full-update-"));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const config=path.join(dir,"config"),dist=path.join(dir,"dist"),target=path.join(config,"vpn-panel");
  fs.mkdirSync(dist);fs.mkdirSync(path.join(config,"modules/vpn-panel"),{recursive:true});
  const init=path.join(config,"init.js"),mod=path.join(config,"modules/vpn-panel/index.js"),shared=path.join(config,"modules/menu-ui.js");
  fs.writeFileSync(init,old+"\n"+catcher+"\n");fs.writeFileSync(mod,"old host");fs.writeFileSync(shared,"existing shared module");
  const {update}=await import("../scripts/update-vpn.mjs");const calls=[],run=(bin,args)=>calls.push([bin,...args]);
  fs.writeFileSync(path.join(dist,"panel.html"),"panel");fs.writeFileSync(path.join(dist,"vpn-helper.mjs"),"helper");fs.writeFileSync(path.join(dist,"protocol"),require("../modules/vpn-panel/protocol.js")+"\n");
  for(const status of ["ok","failed","unknown"]){const name="internet-"+status+".png";fs.copyFileSync(path.join(root,"vpn-app/modules/pack/assets",name),path.join(dist,name));}
  await update({config,dist,run});
  const pointer=fs.readFileSync(path.join(target,"current"),"utf8");
  assert.equal(fs.readFileSync(path.join(target,pointer.trim(),"protocol"),"utf8").trim(),require("../modules/vpn-panel/protocol.js"));
  assert.equal(fs.readFileSync(shared,"utf8"),"existing shared module");
  fs.writeFileSync(mod,"prior installed host");const priorInit=fs.readFileSync(init,"utf8");
  fs.rmSync(path.join(dist,"vpn-helper.mjs"));
  await assert.rejects(update({config,dist,run}));
  assert.equal(fs.readFileSync(mod,"utf8"),"prior installed host");assert.equal(fs.readFileSync(init,"utf8"),priorInit);
  assert.equal(fs.readFileSync(path.join(target,"current"),"utf8"),pointer);assert.equal(fs.readFileSync(shared,"utf8"),"existing shared module");
  assert.equal(calls.length,4);
});

test("full copy migration replaces both old desktop and standalone VPN with one composed host",()=>{
  const desktop="try { require(\"./modules/desktop-utilities.js\"); }"+"\n"+"catch (error) { console.error(\"[Desktop utilities] Loader FAILED: \"+String(error)); }"+"\n";
  const original='console.log("keep");\n'+desktop.replaceAll("\n","\n\n")+current+"\n\n"+catcher+"\n";
  const result=mergeFullInit(original,source);
  assert.ok(result.includes('console.log("keep");'));
  assert.equal(result.split('desktop-utilities.js').length-1,1);
  assert.ok(result.includes('.start(hs); }'));
  assert.ok(!result.includes('vpn-panel/index.js'));
  assert.equal(mergeFullInit(result,source),result);
  assert.equal(mergeVpnInit(result,source),result);
  const {buildConfig}=require("../scripts/link.js");
  assert.ok(!buildConfig(result,root,"lock").includes('desktop-utilities.js'));
});
