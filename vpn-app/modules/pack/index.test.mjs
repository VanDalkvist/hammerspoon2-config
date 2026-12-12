import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,readFile,mkdir,rm,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {install,pack} from "./index.mjs";
import protocol from "../../../modules/vpn-panel/protocol.js";
test("generation publication keeps old pair intact; incomplete install leaves pointer unchanged",async t=>{
  const root=await mkdtemp(join(tmpdir(),"vpn-test-"));t.after(()=>rm(root,{recursive:true,force:true}));
  const dist=join(root,"dist"),target=join(root,"target");await mkdir(dist);await writeFile(join(dist,"vpn.js"),"");await writeFile(join(dist,"vpn.css"),"");await pack({dist});
  await writeFile(join(dist,"panel.html"),"old panel");await writeFile(join(dist,"vpn-helper.mjs"),"old helper");
  const first=await install({dist,target});assert.equal((await readFile(join(target,"current"),"utf8")).trim(),first);
  await writeFile(join(dist,"panel.html"),"new panel");await rm(join(dist,"vpn-helper.mjs"));
  await assert.rejects(install({dist,target}));
  assert.equal((await readFile(join(target,"current"),"utf8")).trim(),first);
  assert.deepEqual((await readdir(target)).sort(),["current",first].sort());
  await writeFile(join(dist,"vpn-helper.mjs"),"new helper");
  const second=await install({dist,target});assert.notEqual(first,second);
  assert.equal((await readFile(join(target,"current"),"utf8")).trim(),second);
  assert.equal(await readFile(join(target,first,"vpn-helper.mjs"),"utf8"),"old helper");
  assert.equal(await readFile(join(target,second,"vpn-helper.mjs"),"utf8"),"new helper");
  assert.equal((await readFile(join(target,second,"protocol"),"utf8")).trim(),protocol);
  for(const status of ["ok","failed","unknown"]){
    const file="internet-"+status+".png";
    const bytes=await readFile(join(target,second,file));
    assert.deepEqual(bytes,await readFile(join(dist,file)));
    assert.equal(bytes.subarray(1,4).toString(),"PNG");
    assert.equal(bytes.readUInt32BE(16),32);assert.equal(bytes.readUInt32BE(20),32);
  }
  await rm(join(dist,"internet-failed.png"));
  await assert.rejects(install({dist,target}));
  assert.equal((await readFile(join(target,"current"),"utf8")).trim(),second);
  await writeFile(join(dist,"protocol"),"wrong");await assert.rejects(install({dist,target}),/protocol mismatch/);
  assert.equal((await readFile(join(target,"current"),"utf8")).trim(),second);
});
