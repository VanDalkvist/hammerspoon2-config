// Review-only RED evidence. Run manually: node --test docs/arch-improvement/vpn-02-parity.review.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createVpnController} from '../../vpn-app/modules/controller/index.mjs';
const signal = new AbortController().signal;
function fixture(mode, selected='A') {
  const calls=[];
  const request = async (path, signal, method='GET', body) => {
    calls.push({path,method,body});
    if(method==='PATCH'){mode=body.mode;return null;}
    if(method==='PUT'){selected=body.name;return null;}
    if(path==='/configs') return {mode,tun:{enable:true}};
    if(path==='/proxies/PROXY') return {type:'Selector',now:selected,all:['A','B','DIRECT','REJECT']};
    if(path==='/proxies/GLOBAL') return {type:'Selector',now:'PROXY',all:['PROXY','DIRECT']};
    if(path==='/providers/proxies') return {providers:{alpha:{name:'Alpha',vehicleType:'HTTP',proxies:[{name:'A',type:'Vless',history:[{delay:42}]}]},beta:{name:'Beta',vehicleType:'HTTP',proxies:[{name:'B',type:'Shadowsocks',history:[]}]}}};
    throw Error('unexpected path');
  };
  return {calls,...createVpnController({request,ruleGroup:'PROXY'})};
}
test('provider list and node history follow existing VPN client behavior',async()=>{
  const f=fixture('rule');
  const r=await f.execute({op:'read'},signal);
  assert.ok(f.calls.some(c=>c.path==='/providers/proxies'),'provider endpoint was not queried');
  assert.equal(r.state.providers.length,2);
});
test('Direct preserves the list and permits explicit server selection',async()=>{
  const f=fixture('direct');
  const r=await f.execute({op:'read'},signal);
  assert.ok(r.state.group,'selector disappeared in Direct');
  assert.equal((await f.execute({op:'select',group:'PROXY',name:'B',expectedMode:'direct'},signal)).ok,true);
});
test('Global mode keeps the configured subscription selector',async()=>{
  const f=fixture('global');
  const r=await f.execute({op:'read'},signal);
  assert.equal(r.state.group.name,'PROXY');
});
test('selector with no current node permits first choice',async()=>{
  const f=fixture('rule',null);
  const r=await f.execute({op:'read'},signal);
  assert.equal(r.state.group.selectable,true);
});
