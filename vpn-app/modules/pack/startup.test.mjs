import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {JSDOM,VirtualConsole} from "jsdom";

test("packed WebView starts without Node globals and renders controller error",async t=>{
  const html=await readFile(new URL("../../dist/panel.html",import.meta.url),"utf8");
  const errors=[],calls=[];
  const virtualConsole=new VirtualConsole();
  virtualConsole.on("jsdomError",error=>{
    // jsdom's CSS parser does not implement modern Tailwind syntax.
    // The existing packed asset and DS checks independently validate CSS.
    if(error.type!=="css parsing"&&error.type!=="css-parsing")errors.push(error.cause?.message||error.detail?.message||error.message);
  });
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,virtualConsole,beforeParse(window){
    assert.equal(typeof window.process,"undefined");
    window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
    window.webkit={messageHandlers:{vpnRequest:{postMessage(raw){
      const {id,command}=JSON.parse(raw);calls.push(command);
      window.setTimeout(()=>window.__vpnDeliver(id,{ok:false,code:"offline"}),0);
      return Promise.resolve("accepted");
    }}}};
  }});
  t.after(()=>dom.window.close());
  for(let i=0;i<100&&!dom.window.document.querySelector('[role="alert"]')&&!errors.length;i++)await delay(20);
  assert.deepEqual(errors,[],"browser runtime exception");
  assert.equal(dom.window.document.querySelector("main h1")?.textContent,"Сервер не выбран");
  assert.deepEqual(calls,[{op:"read"}]);
  assert.match(dom.window.document.querySelector('[role="alert"]')?.textContent||"",/Нет связи с Mihomo/);
});

test("packed panel allows node selection with missing route gates and preserves independent controls",async t=>{
  const html=await readFile(new URL("../../dist/panel.html",import.meta.url),"utf8");
  const errors=[],calls=[];
  const virtualConsole=new VirtualConsole();
  virtualConsole.on("jsdomError",error=>{
    if(error.type!=="css parsing"&&error.type!=="css-parsing")errors.push(error.cause?.message||error.detail?.message||error.message);
  });
  const missing={selected:null,canEnable:false,canDisable:false,reason:"gate"};
  let state={group:"PROXY",mode:"rule",tunEnabled:true,activeProxy:"Demo A",activeDelay:42,enabled:false,aiEnabled:false,
    controls:{select:true,general:missing,ai:missing},
    providers:[{id:"one",name:"Demo",kind:"subscription",nodes:[{name:"Demo A",delay:42},{name:"Demo B",delay:53}]}]};
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,virtualConsole,beforeParse(window){
    window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
    window.webkit={messageHandlers:{vpnRequest:{postMessage(raw){
      const {id,command}=JSON.parse(raw);calls.push(command);
      if(command.op==="select")state={...state,activeProxy:command.name};
      window.setTimeout(()=>window.__vpnDeliver(id,{ok:true,state}),0);
      return Promise.resolve("accepted");
    }}}};
  }});
  t.after(()=>dom.window.close());
  const doc=dom.window.document;
  const until=async predicate=>{
    for(let i=0;i<100&&!predicate()&&!errors.length;i++)await delay(20);
    assert.deepEqual(errors,[],"browser runtime exception");assert.ok(predicate(),"expected rendered state");
  };
  await until(()=>doc.querySelectorAll('ul[aria-label="Список серверов"] button').length===2);
  const nodes=()=>Array.from(doc.querySelectorAll('ul[aria-label="Список серверов"] button'));
  assert.ok(nodes().every(button=>!button.disabled));
  assert.equal(doc.querySelectorAll('section[aria-label="Маршрутизация"] button').length,0);
  assert.equal(doc.querySelector("details").open,false);
  assert.equal(doc.querySelector('input[type="search"]'),null);
  const search=Array.from(doc.querySelectorAll("button")).find(b=>b.textContent.trim()==="Поиск");
  search.click();await until(()=>doc.querySelector('input[type="search"]'));
  search.click();await until(()=>!doc.querySelector('input[type="search"]'));
  nodes()[1].click();await until(()=>nodes()[1].getAttribute("aria-pressed")==="true");
  assert.deepEqual(calls,[{op:"read"},{op:"select",name:"Demo B"}]);
  assert.equal(doc.querySelector("main h1").textContent,"Demo B");
  // A working general route is independently available while the AI gate remains missing.
  state={...state,controls:{...state.controls,general:{selected:false,canEnable:true,canDisable:true,reason:null}}};
  Array.from(doc.querySelectorAll("button")).find(b=>b.textContent.trim()==="Обновить").click();
  await until(()=>doc.querySelector('button[aria-label="Обычный VPN: включить"]'));
  assert.equal(doc.querySelector('button[aria-label="Обычный VPN: включить"]').disabled,false);
  assert.equal(doc.querySelectorAll('section[aria-label="Маршрутизация"] button').length,1);
});
