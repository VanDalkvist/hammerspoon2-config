import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {JSDOM,VirtualConsole} from "jsdom";

async function fixture(t,{offline=false,preferences={id:""}}={}){
  const html=await readFile(new URL("../../dist/panel.html",import.meta.url),"utf8");
  const errors=[],calls=[],nativeActions=[],favoriteCalls=[];
  let names=[],fails=false,seq=0,probeFails=false,partial=false;
  let state={group:"PROXY",mode:"rule",tunEnabled:true,activeProxy:"🇫🇮 Demo A",controls:{select:true},
    providers:[{id:"one",name:"Demo",refreshable:true,nodes:[{name:"🇫🇮 Demo A",delay:42},{name:"Demo B",delay:53}]},
      {id:"two",name:"Other",refreshable:true,nodes:[{name:"🇩🇪 Demo C",delay:64}]},{id:"empty",name:"Empty",refreshable:true,nodes:[]}]};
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
        else {
          if(command.op==="select")state={...state,activeProxy:command.name};
          result={ok:true,state};
          if(command.op==="probe")result=probeFails?{ok:false,scope:"probe",state,code:"api"}:{ok:true,state,delays:{"🇫🇮 Demo A":81,"Demo B":91,"🇩🇪 Demo C":101}};
          if(command.op==="refreshSubscriptions"){
            const eligible=state.providers.filter(p=>command.id===null||p.id===command.id);
            result={ok:!partial,scope:"refreshSubscriptions",state,outcomes:eligible.map((p,i)=>({id:p.id,status:partial&&i===1?"unconfirmed":"updated"})),...(partial?{code:"unconfirmed"}:{})};
          }
        }
        window.setTimeout(()=>window.__vpnDeliver(id,result),command.op==="select"?80:0);
        return Promise.resolve("accepted");
      }},
      vpnFavorites:{postMessage(raw){const {op,name,only}=JSON.parse(raw);if(op==="readMode"||op==="setMode"){if(op==="setMode"){if(preferences.failMode)return Promise.resolve(JSON.stringify({ok:false}));preferences.only=only;}return Promise.resolve(JSON.stringify({ok:true,only:preferences.only??false}));}favoriteCalls.push({op,name});if(op==="toggle")names=names.includes(name)?names.filter(n=>n!==name):[...names,name];return Promise.resolve(JSON.stringify({ok:true,names}));}},
      vpnProviderChoice:{postMessage(raw){const body=JSON.parse(raw);if(body.op==="set"){if(preferences.fail)return Promise.resolve(JSON.stringify({ok:false}));preferences.id=body.id;}return Promise.resolve(JSON.stringify({ok:true,id:preferences.id}));}},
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
  const chooseProvider=async value=>{const select=doc.querySelector('select[aria-label="Подписка"]');await until(()=>!select.disabled);select.value=value;select.dispatchEvent(new dom.window.Event("change",{bubbles:true}));await delay(20);await until(()=>!select.disabled);};
  return {dom,doc,calls,nativeActions,favoriteCalls,until,button,nodes,namesOfRows,chooseProvider,setFails:v=>{fails=v;},setProbeFails:v=>{probeFails=v;},setPartial:v=>{partial=v;},emit:(node,direct)=>dom.window.__vpnHealth(receipt(node,direct))};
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
  assert.equal(doc.querySelector("select").selectedOptions[0].textContent,"Все подписки (3)");
  assert.equal(doc.querySelectorAll(".vpn-mark").length,0);
  assert.equal(doc.querySelector('[role="region"][aria-label="Серверы"]').tabIndex,0);
  assert.equal(doc.querySelector(".vpn-separator").getAttribute("aria-hidden"),"true");
  assert.ok(button("Настройки").classList.contains("ui-action-button"));
  assert.equal(doc.querySelector("[data-selected-summary]").textContent,"🇫🇮77 ms");
  const n=f.calls.length;
  button("Избранное: 🇩🇪 Demo C").click();await until(()=>button("Избранное: 🇩🇪 Demo C").getAttribute("aria-pressed")==="true");
  button("Избранное").click();await until(()=>nodes().length===2);
  assert.deepEqual(namesOfRows(),["🇫🇮 Demo A","🇩🇪 Demo C"]);
  assert.equal(doc.querySelector("[data-provider-count]").textContent,"Избранное (2)");
  assert.equal(f.calls.length,n);
  nodes()[1].click();await until(()=>nodes()[0]?.title==="🇩🇪 Demo C"&&nodes()[0].getAttribute("aria-pressed")==="true");
  assert.deepEqual(f.calls.at(-1),{op:"select",name:"🇩🇪 Demo C"});
  f.emit("ok","failed");await until(()=>button("Проверить интернет").dataset.health==="failed");
  assert.equal(doc.querySelector("[data-selected-summary]").textContent,"🇩🇪77 ms");
  button("Избранное: 🇩🇪 Demo C").click();await until(()=>nodes().length===1&&button("Избранное: 🇩🇪 Demo C").getAttribute("aria-pressed")==="false");
  assert.deepEqual(namesOfRows(),["🇩🇪 Demo C"]);
  button("Избранное").click();await until(()=>nodes().length===3);
  await f.chooseProvider("one");await until(()=>nodes().length===2);
  button("Избранное").click();await until(()=>namesOfRows().join("")==="🇩🇪 Demo C");
  button("Избранное").click();await until(()=>nodes().length===2);
  assert.equal(doc.querySelector("select").value,"one");
  assert.equal(doc.querySelector("select").selectedOptions[0].textContent,"Demo (2)");
  await f.chooseProvider("empty");await until(()=>doc.querySelector("main").textContent.includes("В этой подписке нет доступных серверов"));
  await f.chooseProvider("");await until(()=>nodes().length===3);
  f.emit("failed","ok");await until(()=>button("Проверить интернет").dataset.health==="ok"&&doc.querySelector("[data-selected-summary]").dataset.health==="failed");
  assert.ok(doc.querySelector("[data-selected-summary]").textContent.endsWith("—"));
  assert.equal(nodes().find(n=>n.title==="🇩🇪 Demo C").querySelector(".vpn-ms").textContent,"64 ms");
  f.setFails(true);nodes()[0].click();await until(()=>doc.querySelector('[role="alert"]'));
  assert.ok(nodes().every(b=>b.getAttribute("aria-disabled")==="true"));
  const count=f.calls.length;nodes()[0].click();await delay(30);assert.equal(f.calls.length,count);
  f.setFails(false);f.emit("ok","ok");await until(()=>!doc.querySelector('[role="alert"]')&&nodes().every(b=>b.getAttribute("aria-disabled")==="false"));
  assert.ok(doc.querySelector('[data-operation="select"]'));
  doc.querySelector('[data-operation="select"] button').click();await until(()=>!doc.querySelector('[data-operation="select"]'));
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

test("packed subscription refresh scope, independent manual ping and persistent partial results",async t=>{
  const f=await fixture(t);const {doc,button,until,nodes}=f;
  await until(()=>nodes().length===3&&!button("Пинг серверов").disabled);
  button("Пинг серверов").click();await until(()=>nodes().find(n=>n.title==="Demo B").querySelector(".vpn-ms").textContent==="91 ms");
  assert.deepEqual(f.calls.at(-1),{op:"probe"});
  f.emit("ok","ok");await until(()=>nodes().find(n=>n.title==="Demo B").querySelector(".vpn-ms").textContent==="91 ms");
  f.setProbeFails(true);button("Пинг серверов").click();await until(()=>doc.querySelector('[data-operation="probe"]'));
  assert.ok(nodes().every(n=>n.getAttribute("aria-disabled")==="false"));
  assert.equal(nodes().find(n=>n.title==="Demo B").querySelector(".vpn-ms").textContent,"91 ms");
  doc.querySelector('[data-operation="probe"] button').click();
  await f.chooseProvider("one");button("Обновить подписки").click();await until(()=>doc.querySelector('[data-operation="refreshSubscriptions"]'));
  assert.deepEqual(f.calls.at(-1),{op:"refreshSubscriptions",id:"one"});
  assert.equal(nodes().find(n=>n.title==="Demo B").querySelector(".vpn-ms").textContent,"53 ms");
  doc.querySelector('[data-operation="refreshSubscriptions"] button').click();
  button("Избранное").click();await until(()=>doc.querySelector("[data-provider-count]").textContent==="Избранное (1)");
  f.setPartial(true);button("Обновить подписки").click();await until(()=>doc.querySelector('[data-operation="refreshSubscriptions"]'));
  assert.deepEqual(f.calls.at(-1),{op:"refreshSubscriptions",id:null});
  assert.match(doc.querySelector('[data-operation="refreshSubscriptions"]').textContent,/2 из 3 обновлено/);
  f.emit("ok","ok");await until(()=>doc.querySelector('[data-operation="refreshSubscriptions"]'));
  assert.equal(doc.querySelector('[role="alert"]'),null);
  assert.ok(f.calls.every(c=>["read","probe","refreshSubscriptions"].includes(c.op)));
});

test("packed WebView restores saved subscription on new document and explicit All persists",async t=>{
  const preferences={id:""};
  const a=await fixture(t,{preferences});
  await a.until(()=>a.nodes().length===3);
  await a.chooseProvider("two");await a.until(()=>a.namesOfRows().join("")==="🇩🇪 Demo C");
  assert.equal(preferences.id,"two");a.dom.window.close();
  const b=await fixture(t,{preferences});
  await b.until(()=>b.doc.querySelector("select")?.value==="two"&&b.nodes().length===1);
  preferences.fail=true;await b.chooseProvider("one");
  await b.until(()=>b.doc.querySelector("main").textContent.includes("Выбор подписки не сохранён"));
  assert.equal(b.doc.querySelector("select").value,"two");assert.equal(preferences.id,"two");
  preferences.fail=false;await b.chooseProvider("");await b.until(()=>b.nodes().length===3);
  b.dom.window.close();
  const c=await fixture(t,{preferences});
  await c.until(()=>c.nodes().length===3&&!c.doc.querySelector("select").disabled);
  assert.equal(c.doc.querySelector("select").value,"");
  assert.equal(preferences.id,"");
});
test("operation receipt is outside the scroll region and success expires",async t=>{
  const f=await fixture(t);await f.until(()=>f.button("Обновить подписки")?.disabled===false);
  f.button("Обновить подписки").click();
  await f.until(()=>f.doc.querySelector('[data-operation="refreshSubscriptions"]'));
  const notice=f.doc.querySelector('[data-operation="refreshSubscriptions"]');
  assert.ok(notice.closest(".vpn-notifications"));assert.equal(notice.closest(".vpn-list"),null);
  await delay(5200);
  assert.equal(f.doc.querySelector('[data-operation="refreshSubscriptions"]'),null);
});

test("packed WebView restores both favorites filter states across document destruction",async t=>{
  const preferences={id:"two"};
  const a=await fixture(t,{preferences});
  await a.until(()=>a.button("Избранное")?.disabled===false&&a.doc.querySelector("select")?.value==="two");
  a.button("Избранное").click();await a.until(()=>a.button("Избранное").getAttribute("aria-pressed")==="true");
  assert.equal(preferences.only,true);a.dom.window.close();
  const b=await fixture(t,{preferences});
  await b.until(()=>b.button("Избранное")?.getAttribute("aria-pressed")==="true"&&b.doc.querySelector("[data-provider-count]")?.textContent==="Избранное (1)");
  assert.deepEqual(b.namesOfRows(),["🇫🇮 Demo A"]);
  preferences.failMode=true;b.button("Избранное").click();await b.until(()=>b.doc.querySelector("main").textContent.includes("Режим избранного не сохранён"));
  assert.equal(b.button("Избранное").getAttribute("aria-pressed"),"true");
  preferences.failMode=false;b.button("Избранное").click();await b.until(()=>b.button("Избранное").getAttribute("aria-pressed")==="false"&&b.doc.querySelector("select")?.value==="two");
  assert.equal(preferences.only,false);b.dom.window.close();
  const c=await fixture(t,{preferences});await c.until(()=>c.button("Избранное")?.disabled===false&&c.doc.querySelector("select")?.value==="two"&&c.nodes().length===1);
  assert.equal(c.button("Избранное").getAttribute("aria-pressed"),"false");
  assert.ok(c.calls.every(command=>command.op==="read"));
});
