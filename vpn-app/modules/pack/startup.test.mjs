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
  assert.equal(dom.window.document.querySelector("main h1")?.textContent,"VPN");
  assert.deepEqual(calls,[{op:"read"}]);
  assert.match(dom.window.document.querySelector('[role="alert"]')?.textContent||"",/Нет связи с Mihomo/);
});
