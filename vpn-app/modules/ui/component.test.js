import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {fileURLToPath} from "node:url";
test("presentation imports without mounting or WebKit globals",async()=>{
  const result=await build({entryPoints:[fileURLToPath(new URL("./VpnPanel.jsx",import.meta.url))],bundle:true,platform:"browser",format:"esm",jsx:"automatic",write:false,define:{"process.env.NODE_ENV":JSON.stringify("production")},metafile:true});
  assert.ok(!Object.keys(result.metafile.inputs).some(path=>/mihomo-daemon|controller\/|bridge\.js|node:/.test(path)));
  assert.equal(typeof globalThis.document,"undefined");
  assert.equal(typeof globalThis.window,"undefined");
  const code=result.outputFiles[0].text;
  const imported=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64")).catch(error=>{throw Error("component import failed: "+error.message);});
  assert.equal(typeof imported.VpnPanel,"function");
});
