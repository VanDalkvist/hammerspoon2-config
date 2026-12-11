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
  assert.equal(dom.window.document.querySelectorAll("button[data-route]").length,2);
  assert.ok([...dom.window.document.querySelectorAll("button[data-route]")].every(b=>b.disabled&&!b.hasAttribute("aria-pressed")));
  assert.match(dom.window.document.querySelector('[role="alert"]')?.textContent||"",/Не удалось получить состояние/);
  assert.ok(!dom.window.document.querySelector("main").textContent.includes("Сервер не выбран"));
  assert.deepEqual(calls,[{op:"read"}]);
  assert.match(dom.window.document.querySelector('[role="alert"]')?.textContent||"",/Нет связи с Mihomo/);
});

test("packed panel exercises independent route actions, search, pending and error recovery",async t=>{
  const html=await readFile(new URL("../../dist/panel.html",import.meta.url),"utf8");
  const errors=[],calls=[];
  const virtualConsole=new VirtualConsole();
  virtualConsole.on("jsdomError",error=>{
    if(error.type!=="css parsing"&&error.type!=="css-parsing")errors.push(error.cause?.message||error.detail?.message||error.message);
  });
  const missing={label:"Sample route",selected:null,canEnable:false,canDisable:false,reason:"gate"};
  const route=selected=>({label:"Sample route",selected,canEnable:true,canDisable:true,reason:null});
  let state={group:"PROXY",mode:"rule",tunEnabled:true,activeProxy:"Demo A",activeDelay:42,
    controls:{select:true,general:missing,ai:missing},aiSelection:{selected:null,candidates:[]},
    providers:[{id:"empty",name:"Empty",kind:"subscription",nodes:[]},{id:"one",name:"Demo",kind:"subscription",nodes:[{name:"Demo A",delay:42},{name:"Demo B",delay:53}]},
      {id:"two",name:"Other",kind:"subscription",nodes:[{name:"Demo C",delay:64}]}]};
  let probeFails=false,readFails=false,mutationFails=false;
  const nativeActions=[];
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,virtualConsole,beforeParse(window){
    window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
    window.webkit={messageHandlers:{vpnRequest:{postMessage(raw){
      const {id,command}=JSON.parse(raw);calls.push(command);
      let result={ok:true,state};
      if((command.op==="read"||command.op==="probe")&&readFails)result={ok:false,code:"offline"};
      else if(command.op==="probe"&&probeFails)result={ok:false,scope:"probe",state,code:"api"};
      else if(command.op==="select"&&mutationFails)result={ok:false,code:"unconfirmed"};
      else {
        if(command.op==="select")state={...state,activeProxy:command.name};
        if(command.op==="selectAi")state={...state,aiSelection:{...state.aiSelection,selected:command.name}};
        if(command.op==="power")state={...state,controls:{...state.controls,general:route(command.enabled)}};
        if(command.op==="aiPower")state={...state,controls:{...state.controls,ai:route(command.enabled)}};
        result={ok:true,state};
        if(command.op==="probe")result.delays={"Demo B":99};
      }
      window.setTimeout(()=>window.__vpnDeliver(id,result),["power","aiPower"].includes(command.op)?120:0);
      return Promise.resolve("accepted");
    }},vpnSettings:{postMessage(raw){const {op}=JSON.parse(raw);nativeActions.push(op);return Promise.resolve(op==="openConfig"?"opened":"copied");}}}};
  }});
  t.after(()=>dom.window.close());
  const doc=dom.window.document;
  const until=async predicate=>{
    for(let i=0;i<100&&!predicate()&&!errors.length;i++)await delay(20);
    assert.deepEqual(errors,[],"browser runtime exception");assert.ok(predicate(),"expected rendered state");
  };
  const nodes=()=>Array.from(doc.querySelectorAll('ul[aria-label="Список серверов"] button'));
  const button=label=>Array.from(doc.querySelectorAll("button")).find(b=>b.getAttribute("aria-label")===label||b.textContent.trim()===label);
  const routeButton=label=>doc.querySelector('button[aria-label="'+label+': маршрут"]');
  const blocked=b=>b.disabled||b.getAttribute("aria-disabled")==="true";
  const select=label=>Array.from(doc.querySelectorAll("select")).find(s=>s.getAttribute("aria-label")===label||s.parentElement.textContent.includes(label));
  async function refresh(){
    const n=calls.length;button("Настройки").click();await until(()=>button("Назад"));
    button("Обновить").click();await until(()=>calls.length>n&&!button("Обновить").disabled);
    button("Назад").click();await until(()=>button("Настройки"));
  }
  function choose(control,value){control.value=value;control.dispatchEvent(new dom.window.Event("change",{bubbles:true}));}
  await until(()=>nodes().length===2);
  assert.equal(select("Подписка").value,"one");
  button("Настройки").click();await until(()=>button("Скопировать команду запуска"));
  const beforeNative=calls.length;
  button("Скопировать команду запуска").click();await until(()=>doc.querySelector("main").textContent.includes("Команда запуска скопирована"));
  button("Скопировать команду остановки").click();await until(()=>doc.querySelector("main").textContent.includes("Команда остановки скопирована"));
  button("Открыть конфиг Mihomo ↗").click();await until(()=>doc.querySelector("main").textContent.includes("Запрос на открытие отправлен"));
  assert.deepEqual(nativeActions,["copyStart","copyStop","openConfig"]);assert.equal(calls.length,beforeNative);
  button("Назад").click();await until(()=>button("Настройки")&&nodes().length===2);
  choose(select("Подписка"),"empty");await until(()=>doc.querySelector("main").textContent.includes("В этой подписке нет доступных серверов"));
  choose(select("Подписка"),"one");await until(()=>nodes().length===2);
  const region=doc.querySelector('[role="region"][aria-label="Обычные серверы"]');
  assert.equal(region?.tabIndex,0,"shared scroll owner is keyboard reachable");
  assert.ok(region?.contains(nodes()[0]));
  assert.ok(button("Настройки").classList.contains("ui-action-button"));
  assert.ok(button("Поиск").classList.contains("ui-action-button"));
  assert.equal(doc.querySelector(".vpn-separator")?.getAttribute("aria-hidden"),"true");
  assert.ok(nodes().every(b=>!blocked(b)));assert.equal(doc.querySelectorAll("button[data-route]").length,2);assert.ok([...doc.querySelectorAll("button[data-route]")].every(b=>b.disabled&&!b.hasAttribute("aria-pressed")));
  nodes()[1].click();await until(()=>nodes()[1].getAttribute("aria-pressed")==="true");
  assert.deepEqual(calls,[{op:"read"},{op:"select",name:"Demo B"}]);
  assert.match(button("Обычные серверы").title,/Demo B/);
  choose(select("Подписка"),"two");await until(()=>nodes().length===1&&nodes()[0].textContent.includes("Demo C"));
  choose(select("Подписка"),"one");await until(()=>nodes().length===2);
  button("Поиск").click();await until(()=>doc.querySelector('input[type="search"]'));
  const input=doc.querySelector('input[type="search"]');
  Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,"value").set.call(input,"Demo B");
  input.dispatchEvent(new dom.window.Event("input",{bubbles:true}));
  await until(()=>nodes().length===1&&nodes()[0].textContent.includes("Demo B"));
  button("Поиск").click();await until(()=>!doc.querySelector('input[type="search"]')&&nodes().length===2);
  state={...state,controls:{select:true,general:route(false),ai:route(false)},aiSelection:{selected:"Demo A",candidates:["Demo A","AI only"]}};
  await refresh();await until(()=>routeButton("Обычный VPN")?.getAttribute("aria-pressed")==="false");
  const count=calls.length;
  routeButton("Обычный VPN").click();
  await until(()=>routeButton("Обычный VPN").getAttribute("aria-busy")==="true");
  routeButton("Обычный VPN").click();
  await until(()=>routeButton("Обычный VPN").getAttribute("aria-pressed")==="true");
  assert.deepEqual(calls.slice(count),[{op:"power",enabled:true}]);
  assert.equal(routeButton("AI VPN").getAttribute("aria-pressed"),"false");
  routeButton("AI VPN").click();await until(()=>routeButton("AI VPN").getAttribute("aria-pressed")==="true");
  assert.deepEqual(calls.at(-1),{op:"aiPower",enabled:true});
  assert.equal(doc.querySelector("[data-provider-count]").textContent,"2");
  const n=calls.length;button("AI-серверы").click();await until(()=>nodes().some(b=>b.title==="AI only"));
  assert.equal(calls.length,n);assert.equal(doc.querySelector('[role="region"][aria-label="AI-серверы"]')?.tabIndex,0);assert.ok(button("Пинг").disabled);assert.ok(nodes().every(b=>b.querySelector(".vpn-ms").textContent==="—"));
  nodes().find(b=>b.title==="AI only").click();await until(()=>nodes().find(b=>b.title==="AI only")?.getAttribute("aria-pressed")==="true");
  assert.deepEqual(calls.slice(n),[{op:"selectAi",name:"AI only"}]);assert.equal(state.activeProxy,"Demo B");
  button("Обычные серверы").click();await until(()=>nodes()[1]?.title==="Demo B");assert.equal(select("Подписка").value,"one");
  probeFails=true;button("Пинг").click();await until(()=>doc.querySelector("main").textContent.includes("Пинг: Mihomo отклонил запрос"));
  assert.ok(nodes().every(b=>!blocked(b)));assert.equal(routeButton("Обычный VPN").disabled,false);
  probeFails=false;button("Пинг").click();await until(()=>!doc.querySelector("main").textContent.includes("Пинг: Mihomo отклонил запрос"));
  readFails=true;button("Пинг").click();await until(()=>doc.querySelector('[role="alert"]')?.textContent.includes("Нет связи"));
  assert.ok(nodes().every(blocked));assert.equal(routeButton("AI VPN").disabled,true);
  readFails=false;await refresh();await until(()=>!doc.querySelector('[role="alert"]')&&nodes().every(b=>!blocked(b)));
  mutationFails=true;nodes()[0].click();await until(()=>doc.querySelector('[role="alert"]'));
  assert.ok(nodes().every(blocked));
  assert.ok(nodes()[0].textContent.includes("Demo A"));
  const failedCount=calls.length;nodes()[0].click();await delay(30);assert.equal(calls.length,failedCount);
  assert.match(doc.querySelector('[role="alert"]').textContent,/Данные устарели/);
  mutationFails=false;readFails=true;await refresh();await until(()=>doc.querySelector('[role="alert"]')?.textContent.includes("Нет связи"));
  assert.ok(nodes().every(blocked));
  readFails=false;await refresh();await until(()=>!doc.querySelector('[role="alert"]')&&nodes().every(b=>!blocked(b)));
  state={...state,controls:{...state.controls,ai:{...route(true),canEnable:false,reason:"node"}},aiSelection:{...state.aiSelection,selected:null}};await refresh();
  assert.equal(routeButton("AI VPN").dataset.degraded,"true");
  assert.equal(routeButton("AI VPN").dataset.on,"false");
  assert.equal(routeButton("AI VPN").textContent,"Узел?");
  assert.ok(!routeButton("AI VPN").disabled);
  button("Настройки").click();await until(()=>button("AI VPN: Блокировка"));
  const off=button("AI VPN: Блокировка");off.focus();off.click();
  await until(()=>off.getAttribute("aria-busy")==="true");
  assert.equal(doc.activeElement,off);assert.equal(off.disabled,false);
  assert.equal(button("AI VPN: Через VPN").getAttribute("aria-busy"),null);
  assert.ok(button("AI VPN: Через VPN").disabled);
  await until(()=>!off.hasAttribute("aria-busy")&&off.disabled);
  assert.deepEqual(calls.at(-1),{op:"aiPower",enabled:false});
  button("Назад").click();await until(()=>routeButton("AI VPN")?.getAttribute("aria-pressed")==="false");
  state={...state,controls:{...state.controls,general:{...route(null),canEnable:false,canDisable:true}}};await refresh();
  assert.ok(routeButton("Обычный VPN").disabled&&!routeButton("Обычный VPN").hasAttribute("aria-pressed"));
  button("Настройки").click();await until(()=>button("Обычный VPN: Напрямую"));
  assert.ok(button("Обычный VPN: Через VPN").disabled);assert.ok(!button("Обычный VPN: Напрямую").disabled);
  button("Обычный VPN: Напрямую").click();await until(()=>calls.at(-1).op==="power"&&!calls.at(-1).enabled&&!button("Обновить").disabled);
  button("Назад").click();await until(()=>routeButton("Обычный VPN")?.getAttribute("aria-pressed")==="false");
});
