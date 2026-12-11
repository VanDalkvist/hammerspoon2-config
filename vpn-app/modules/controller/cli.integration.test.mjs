import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const exec=promisify(execFile);
const cli=fileURLToPath(new URL('../../dist/vpn-helper.mjs',import.meta.url));
test('Built CLI artifact composes public provider, loads private local config and confirms writes',async t=>{
  const home=await mkdtemp(join(tmpdir(),'vpn-cli-'));
  t.after(()=>rm(home,{recursive:true,force:true}));
  const a='Demo 🇫🇮',b='Demo 🇳🇱',secret='fixture-token';
  let selected=a,ai=a,general='DIRECT',aiGate='REJECT',mode='rule',missing=false,missingManual=false,disjoint=false;
  const calls=[];
  const selector=(now,all)=>({type:'Selector',now,all});
  const server=createServer(async(req,res)=>{
    const path=req.url;let body='';for await(const chunk of req)body+=chunk;
    calls.push({path,method:req.method,authorized:req.headers.authorization===`Bearer ${secret}`});
    if(req.headers.authorization!==`Bearer ${secret}`){res.writeHead(401).end();return;}
    if(req.method==='PUT'){
      if(path==='/providers/proxies/demo'){assert.equal(body,'');res.writeHead(204).end();return;}
      const name=JSON.parse(body).name;
      if(path==='/proxies/PROXY')selected=name;
      else if(path==='/proxies/AI-NODES')ai=name;
      else if(path==='/proxies/GENERAL-GATE')general=name;
      else if(path==='/proxies/AI-GATE')aiGate=name;
      else{res.writeHead(400).end();return;}
      res.writeHead(204).end();return;
    }
    if(path.startsWith('/proxies/')&&path.includes('/delay?')){
      const name=decodeURIComponent(path.split('/')[2]);
      if(name!=='DIRECT'&&name!==selected){res.writeHead(404).end();return;}
      res.setHeader('content-type','application/json');res.end(JSON.stringify({delay:name==='DIRECT'?20:125}));return;
    }
    const values={
      '/version':{version:'fixture'},'/configs':{mode,tun:{enable:true},secret},
      '/proxies':{proxies:{...(!missingManual?{PROXY:selector(selected,disjoint?[a]:[a,b])}:{}),...(!missing?{'AI-NODES':selector(ai,[a,b]),'GENERAL-GATE':selector(general,['PROXY','DIRECT']),'AI-GATE':selector(aiGate,['AI-NODES','REJECT'])}:{})}},
      '/providers/proxies':{providers:{demo:{name:'Demo',vehicleType:'HTTP',url:'fixture-private-url',proxies:[{name:a,type:'Trojan'},{name:b,type:'Vless'}]}}}
    };
    if(!Object.hasOwn(values,path)){res.writeHead(404).end();return;}
    res.setHeader('content-type','application/json');res.end(JSON.stringify(values[path]));
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close();});
  await mkdir(join(home,'Projects'));
  await writeFile(join(home,'Projects','.env'),`MIHOMO_API_URL=http://127.0.0.1:${server.address().port}\nMIHOMO_API_SECRET=${secret}\n`,{mode:0o600});
  const run=async command=>{
    const {stdout}=await exec(process.execPath,[cli,JSON.stringify(command)],{env:{...process.env,HOME:home},timeout:10000});
    assert.ok(!stdout.includes(secret));assert.ok(!stdout.includes('fixture-private-url'));
    return JSON.parse(stdout);
  };
  const before=await run({op:'read'});assert.equal(before.ok,true);assert.equal(before.state.controls.general.selected,false);
  assert.deepEqual(before.state.providers[0].nodes.map(n=>n.name),[a,b]);
  assert.ok(calls.every(c=>c.method==='GET'&&c.authorized));
  calls.length=0;
  const after=await run({op:'select',name:b});assert.equal(after.ok,true);assert.equal(after.state.activeProxy,b);
  assert.deepEqual(calls.filter(c=>c.method!=='GET').map(c=>c.path),['/proxies/PROXY'],"server selection is a single explicit selector mutation");
  assert.equal(ai,a);assert.equal(general,'DIRECT');assert.equal(after.state.mode,'rule');
  const writes=()=>calls.filter(c=>c.method!=='GET').map(c=>c.path);
  calls.length=0;
  assert.equal((await run({op:'selectAi',name:b})).state.aiSelection.selected,b);
  assert.equal((await run({op:'aiPower',enabled:true})).state.controls.ai.selected,true);
  assert.equal((await run({op:'power',enabled:true})).state.controls.general.selected,true);
  assert.deepEqual(writes(),['/proxies/AI-NODES','/proxies/AI-GATE','/proxies/GENERAL-GATE']);
  mode='direct';calls.length=0;
  assert.equal((await run({op:'power',enabled:false})).ok,false);
  assert.equal((await run({op:'aiPower',enabled:false})).ok,false);
  assert.deepEqual(writes(),[]);
  mode='rule';missing=true;calls.length=0;
  const partial=await run({op:'select',name:a});
  assert.equal(partial.ok,true,"valid manual selector works without routing gates");
  assert.equal(partial.state.activeProxy,a);
  assert.equal(partial.state.mode,'rule');
  assert.deepEqual(calls.filter(c=>c.method!=='GET').map(c=>c.path),['/proxies/PROXY']);
  assert.equal(partial.state.controls.select,true);
  assert.equal(partial.state.controls.general.canEnable,false);
  assert.equal(partial.state.controls.ai.canDisable,false);
  missing=false;missingManual=true;calls.length=0;
  const independent=await run({op:'aiPower',enabled:false});
  assert.equal(independent.ok,true,'valid AI disable must survive missing ordinary selector');
  assert.equal(independent.state.controls.select,false);
  assert.deepEqual(writes(),['/proxies/AI-GATE']);
  missingManual=false;disjoint=true;calls.length=0;
  const separate=await run({op:'selectAi',name:b});
  assert.equal(separate.ok,true,'AI candidates must not depend on ordinary membership');
  assert.equal(separate.state.aiSelection.selected,b);
  assert.ok(separate.state.aiSelection.candidates.includes(b));
  disjoint=false;calls.length=0;
  const health=await run({op:'health'});assert.equal(health.ok,true);assert.equal(health.health.node,'ok');assert.equal(health.health.direct,'ok');assert.equal(health.health.delay,125);
  assert.equal(calls.filter(c=>c.path.includes('/delay?')).length,2);assert.deepEqual(writes(),[]);
  calls.length=0;const refreshed=await run({op:'refreshSubscriptions',id:'demo'});assert.equal(refreshed.ok,true);assert.deepEqual(refreshed.outcomes,[{id:'demo',status:'updated'}]);assert.equal(refreshed.state.activeProxy,a);assert.deepEqual(writes(),['/providers/proxies/demo']);
  const count=calls.length;assert.equal((await run({op:'arbitrary'})).ok,false);assert.equal(calls.length,count);
});
