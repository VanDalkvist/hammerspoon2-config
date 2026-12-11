import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {JSDOM,VirtualConsole} from "jsdom";

async function fixture(t,{offline=false}={}){
  const html=await readFile(new URL("../../dist/panel.html",import.meta.url),"utf8");
  const errors=[],calls=[],nativeActions=[],favoriteCalls=[];
  let names=[],fails=false,seq=0;
  let state={group:"PROXY",mode:"rule",tunEnabled:true,activeProxy:"🇫🇮 Demo A",controls:{select:true},
    providers:[{id:"one",name:"Demo",nodes:[{name:"🇫🇮 Demo A",delay:42},{name:"Demo B",delay:53}]},
      {id:"two",name:"Other",nodes:[{name:"🇩🇪 Demo C",delay:64}]},{id:"empty",name:"Empty",nodes:[]}]};
  const receipt=(node="ok",direct="ok")=>({seq:++seq,at:Date.now(),state,health:{selected:state.activeProxy,delay:node==="ok"?77:null,node,direct},error:null});
  const virtualConsole=new VirtualConsole();
  virtualConsole.on("jsdomError",error=>{if(error.type!=="css parsing"&&error.type!=="css-parsing")errors.push(error.cause?.message||error.detail?.message||error.message);});
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,virtualConsole,beforeParse(window){
    assert.equal(typeof window.process,"undefined");
    window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
    window.webkit={messageHandlers:{
      vpnRequest:{postMessage(raw){
        const {id,command}=JSON.parse(raw);calls.push(command);
        let result;
        if(offline||fails)result={ok:false,code:offline?"offline":"unconfirmed"};
        else {if(command.op==="select")state={...state,activeProxy:command.name};result={ok:true,state};}
        window.setTimeout(()=>window.__vpnDeliver(id,result),command.op==="select"?80:0);
        return Promise.resolve("accepted");
      }},
      vpnFavorites:{postMessage(raw){const {op,name}=JSON.parse(raw);favoriteCalls.push({op,name});if(op==="toggle")names=names.includes(name)?names.filter(n=>n!==name):[...names,name];return Promise.resolve(JSON.stringify({ok:true,names}));}},
      vpnHealth:{postMessage(){return Promise.resolve(JSON.stringify(offline?null:receipt()));}},
      vpnSettings:{postMessage(raw){const {op}=JSON.parse(raw);nativeActions.push(op);return Promise.resolve(op==="openConfig"?"opened":"copied");}}
    }};
  }});
  t.after(()=>dom.window.close());
  const doc=dom.window.document;
  const until=async predicate=>{
    for(let i=0;i<100&&!predicate()&&!errors.length;i++)await delay(20);
    assert.deepEqual(errors,[],"browser runtime exception");assert.ok(predicate(),"expected rendered state");
  };
  const button=label=>Array.from(doc.querySelectorAll("button")).find(b=>b.getAttribute("aria-label")===label||b.textContent.trim()===label);
  const nodes=()=>Array.from(doc.querySelectorAll(".vpn-node"));
  const namesOfRows=()=>nodes().map(b=>b.title);
  const chooseProvider=value=>{const select=doc.querySelector('select[aria-label="Подписка"]');select.value=value;select.dispatchEvent(new dom.window.Event("change",{bubbles:true}));};
  return {dom,doc,calls,nativeActions,favoriteCalls,until,button,nodes,namesOfRows,chooseProvider,setFails:v=>{fails=v;},emit:(node,direct)=>dom.window.__vpnHealth(receipt(node,direct))};
}
test("packed WebView renders honest cold error without power or AI controls",async t=>{
  const f=await fixture(t,{offline:true});await f.until(()=>f.doc.querySelector('[role="alert"]'));
  assert.match(f.doc.querySelector('[role="alert"]').textContent,/Нет связи с Mihomo/);
  assert.equal(f.button("Проверить интернет").dataset.health,"unknown");
  assert.equal(f.doc.querySelectorAll("button[data-route],input[type=search]").length,0);
  assert.deepEqual(f.calls,[{op:"read"}]);
});
test("packed daily list, independent favorite writes, selection, sampled health and maintenance",async t=>{
  const f=await fixture(t);const {doc,button,until,nodes,namesOfRows}=f;
  await until(()=>nodes().length===3&&!button("Избранное: 🇫🇮 Demo A").disabled);
  assert.equal(doc.querySelector('select[aria-label="Подписка"]').value,"");
  assert.equal(doc.querySelector('[role="region"][aria-label="Серверы"]').tabIndex,0);
  assert.equal(doc.querySelector(".vpn-separator").getAttribute("aria-hidden"),"true");
  assert.ok(button("Настройки").classList.contains("ui-action-button"));
  assert.equal(doc.querySelector("[data-selected-summary]").textContent,"🇫🇮77 ms");
  const n=f.calls.length;
  button("Избранное: 🇩🇪 Demo C").click();await until(()=>button("Избранное: 🇩🇪 Demo C").getAttribute("aria-pressed")==="true");
  button("Избранное").click();await until(()=>nodes().length===2);
  assert.deepEqual(namesOfRows(),["🇫🇮 Demo A","🇩🇪 Demo C"]);
  assert.equal(f.calls.length,n);
  nodes()[1].click();await until(()=>nodes()[0]?.title==="🇩🇪 Demo C"&&nodes()[0].getAttribute("aria-pressed")==="true");
  assert.deepEqual(f.calls.at(-1),{op:"select",name:"🇩🇪 Demo C"});
  f.emit("ok","failed");await until(()=>button("Проверить интернет").dataset.health==="failed");
  assert.equal(doc.querySelector("[data-selected-summary]").textContent,"🇩🇪77 ms");
  button("Избранное: 🇩🇪 Demo C").click();await until(()=>nodes().length===1&&button("Избранное: 🇩🇪 Demo C").getAttribute("aria-pressed")==="false");
  assert.deepEqual(namesOfRows(),["🇩🇪 Demo C"]);
  button("Избранное").click();await until(()=>nodes().length===3);
  f.chooseProvider("one");await until(()=>nodes().length===2);
  button("Избранное").click();await until(()=>namesOfRows().join("")==="🇩🇪 Demo C");
  button("Избранное").click();await until(()=>nodes().length===2);
  assert.equal(doc.querySelector("select").value,"one");
  f.chooseProvider("empty");await until(()=>doc.querySelector("main").textContent.includes("В этой подписке нет доступных серверов"));
  f.chooseProvider("");await until(()=>nodes().length===3);
  f.emit("failed","ok");await until(()=>button("Проверить интернет").dataset.health==="ok"&&doc.querySelector("[data-selected-summary]").dataset.health==="failed");
  assert.ok(doc.querySelector("[data-selected-summary]").textContent.endsWith("—"));
  f.setFails(true);nodes()[0].click();await until(()=>doc.querySelector('[role="alert"]'));
  assert.ok(nodes().every(b=>b.getAttribute("aria-disabled")==="true"));
  const count=f.calls.length;nodes()[0].click();await delay(30);assert.equal(f.calls.length,count);
  f.setFails(false);button("Обновить").click();await until(()=>!doc.querySelector('[role="alert"]')&&nodes().every(b=>b.getAttribute("aria-disabled")==="false"));
  button("Настройки").click();await until(()=>button("Скопировать команду запуска"));
  const beforeNative=f.calls.length;
  button("Скопировать команду запуска").click();await until(()=>doc.querySelector("main").textContent.includes("Команда запуска скопирована"));
  button("Скопировать команду остановки").click();await until(()=>doc.querySelector("main").textContent.includes("Команда остановки скопирована"));
  button("Открыть конфиг Mihomo ↗").click();await until(()=>doc.querySelector("main").textContent.includes("Запрос на открытие отправлен"));
  assert.deepEqual(f.nativeActions,["copyStart","copyStop","openConfig"]);assert.equal(f.calls.length,beforeNative);
  button("Назад").click();await until(()=>button("Настройки")&&nodes().length===3);
  assert.equal(doc.activeElement,button("Настройки"));
  assert.ok(f.calls.every(c=>["read","select"].includes(c.op)));
});
