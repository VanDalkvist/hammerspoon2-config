import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {ActionButton,SearchField,SelectField,Divider,useTheme} from "@vanya/ui";
import {createBridge} from "./bridge.js";
import "./style.css";

const messages={
  unavailable:"Контроллер недоступен. Обновите состояние.",
  offline:"Нет связи с Mihomo. Проверьте запуск контроллера.",
  auth:"Проверьте авторизацию Mihomo.",
  config:"Проверьте локальные настройки подключения Mihomo.",
  api:"Mihomo отклонил запрос. Обновите состояние.",
  unconfirmed:"Часть операций могла выполниться. Обновите состояние.",
  busy:"Предыдущий запрос ещё выполняется. Обновите состояние.",
  invalid:"Действие недоступно. Проверьте группы и выбранный сервер."
};
const reasonText={
  gate:"Группа маршрутизации отсутствует или имеет другую структуру",
  group:"Ручная группа несовместима с этим маршрутом",
  mode:"Для этой конфигурации требуется режим Rule",
  node:"Выберите доступный узел для маршрута"
};
const routes=[
  {op:"power",kind:"general",label:"Обычный VPN",off:"Напрямую",gate:"GENERAL-GATE"},
  {op:"aiPower",kind:"ai",label:"AI VPN",off:"Заблокирован",gate:"AI-GATE"}
];
function latency(value){return typeof value==="number"&&value>0?Math.round(value)+" мс":"—";}
function defaultProvider(state){
  const found=state.providers.find(p=>p.nodes.some(n=>n.name===state.activeProxy));
  return found?.id||state.providers[0]?.id||"";
}
function RouteRow({definition,state,stale,pending,run}){
  const {op,kind,label,off,gate}=definition;
  const route=state.controls[kind];
  const reason=route.reason==="gate"?gate+": "+reasonText.gate:reasonText[route.reason];
  const available=route.canEnable||route.canDisable;
  const keyFor=enabled=>op+":"+enabled;
  const disabledFor=enabled=>stale||!(enabled?route.canEnable:route.canDisable);
  const pendingFor=enabled=>Boolean(pending&&pending!==keyFor(enabled));
  const actionState=enabled=>pending===keyFor(enabled)?"pending":"idle";
  if(!available)return <div className="flex items-center justify-between gap-2 min-w-0">
    <span className="text-sm">{label}</span>
    <span role="status" title={reason} className="text-meta text-ink-soft">
      {route.reason==="mode"?"Нужен Rule":route.reason==="group"?"Другая группа":"Нет группы"}
    </span>
  </div>;
  if(route.selected===null)return <div className="flex items-center justify-between gap-2 min-w-0">
    <span className="text-sm">{label}</span>
    <div className="flex gap-1">
      {[true,false].map(enabled=><ActionButton key={String(enabled)} size="sm"
        aria-label={label+": "+(enabled?"включить":"выключить")}
        disabled={disabledFor(enabled)} aria-disabled={pendingFor(enabled)}
        actionState={actionState(enabled)} onClick={()=>run({op,enabled},keyFor(enabled))}>{enabled?"Включить":"Выключить"}</ActionButton>)}
    </div>
  </div>;
  const target=!route.selected;
  return <div className="min-w-0">
    <ActionButton size="sm" className="w-full justify-between" variant={route.selected?"accent":"text"}
      aria-label={label} aria-pressed={route.selected} pressedLabels={{on:"Через VPN",off}}
      disabled={disabledFor(target)} aria-disabled={pendingFor(target)} actionState={actionState(target)}
      onClick={()=>run({op,enabled:target},keyFor(target))}>{label}</ActionButton>
    {route.reason==="node"&&<p role="status" className="text-meta text-ink-soft">{kind==="ai"?"Выберите AI-сервер в настройках.":"Выберите сервер."}</p>}
  </div>;
}

export function VpnPanel({controller}) {
  useTheme();
  const [state,setState]=useState(null),[providerId,setProviderId]=useState(""),[query,setQuery]=useState("");
  const [searchOpen,setSearchOpen]=useState(false);
  const [delays,setDelays]=useState(null),[pending,setPending]=useState(""),[error,setError]=useState(""),[probeError,setProbeError]=useState("");
  const locked=useRef(false);
  async function run(command,key) {
    if(locked.current)return;
    locked.current=true;setPending(key);
    try {
      const result=await controller.request(command);
      if(result?.ok&&result.state){
        setState(result.state);setError("");setDelays(result.delays||null);
        if(command.op==="probe")setProbeError("");
        setProviderId(previous=>result.state.providers.some(p=>p.id===previous)?previous:defaultProvider(result.state));
      }else (command.op==="probe"?setProbeError:setError)(messages[result?.code]||messages.unavailable);
    }catch{(command.op==="probe"?setProbeError:setError)(messages.unavailable);}
    finally{locked.current=false;setPending("");}
  }
  useEffect(()=>{void run({op:"read"},"read");},[]);
  const providers=state?.providers||[];
  const provider=providers.find(p=>p.id===providerId);
  const candidates=(provider?.nodes||[]).filter(n=>n.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const stale=Boolean(error);
  const selectionDisabled=!state||stale||!state.controls.select;
  const pendingFor=key=>Boolean(pending&&pending!==key);
  const actionState=key=>pending===key?"pending":"idle";
  const activePing=state?.activeProxy&&delays&&Object.hasOwn(delays,state.activeProxy)?delays[state.activeProxy]:state?.activeDelay;
  return <main className="min-w-0 p-3 text-ink">
    <header className="flex items-center justify-between gap-2">
      <h1 className="min-w-0 flex-1 truncate text-sm font-medium" title={state?.activeProxy||undefined}>
        {state?.activeProxy||(!state&&!error?"Подключение…":"Сервер не выбран")}
      </h1>
      {state&&<span className="shrink-0 text-meta text-ink-soft tabular-nums">{latency(activePing)}</span>}
      <ActionButton size="sm" actionState={actionState("read")} aria-disabled={pendingFor("read")} onClick={()=>run({op:"read"},"read")}>Обновить</ActionButton>
    </header>
    {error&&<p role="alert" className="my-1 text-sm text-ink-soft">{state?"Данные устарели. ":""}{error}</p>}
    {state&&<>
      <Divider orientation="horizontal"/>
      <section aria-label="Маршрутизация" className="grid gap-1">
        {routes.map(definition=><RouteRow key={definition.op} definition={definition} state={state} stale={stale} pending={pending} run={run}/>)}
        {state.mode!=="rule"&&<p role="status" className="text-meta text-ink-soft">Режим {state.mode}: правила обходятся.</p>}
        <details className="text-meta text-ink-soft">
          <summary className="cursor-pointer">Настройки маршрутизации</summary>
          <div className="grid gap-1 py-1">
            <p>Mihomo · {state.mode} · TUN {state.tunEnabled==null?"—":state.tunEnabled?"вкл.":"выкл."}</p>
            <p>Ручная группа: {state.group}</p>
            {routes.map(definition=>{
              const route=state.controls[definition.kind];
              return <p key={definition.op}>{definition.gate}: {route.reason?reasonText[route.reason]:"доступна"}</p>;
            })}
            {state.aiSelection.candidates.length>0&&<SelectField density="toolbar" label="AI-сервер"
              value={state.aiSelection.selected||""} emptyLabel="Выберите сервер" allowEmpty={!state.aiSelection.selected}
              disabled={stale||Boolean(pending)}
              options={state.aiSelection.candidates.map(name=>({value:name,label:name}))}
              onChange={event=>{const name=event.currentTarget.value;if(name)void run({op:"selectAi",name},"selectAi");}}/>}
          </div>
        </details>
      </section>
      <Divider orientation="horizontal"/>
      <section aria-label="Выбор VPN-сервера">
        {probeError&&<p role="status" className="text-meta text-ink-soft">Пинг: {probeError}</p>}
        {!state.controls.select&&<p role="status" className="text-meta text-ink-soft">Ручной выбор недоступен для этой группы.</p>}
        {providers.length>0?<><div className="flex min-w-0 flex-wrap items-center gap-1">
          <SelectField density="toolbar" className="min-w-0 flex-1" label="Подписка" allowEmpty={false} value={providerId}
            onChange={event=>{setProviderId(event.currentTarget.value);setQuery("");}}
            options={providers.map(p=>({value:p.id,label:p.name+" · "+p.nodes.length}))}/>
          <ActionButton size="sm" aria-expanded={searchOpen} aria-controls="server-search"
            onClick={()=>{setSearchOpen(open=>!open);setQuery("");}}>Поиск</ActionButton>
          <ActionButton size="sm" actionState={actionState("probe")} disabled={stale} aria-disabled={pendingFor("probe")}
            onClick={()=>run({op:"probe"},"probe")}>Пинг</ActionButton>
        </div>
        {searchOpen&&<div id="server-search" className="my-1">
          <SearchField autoFocus density="toolbar" value={query} onValueChange={setQuery} label="Поиск сервера" placeholder="Поиск сервера"/>
        </div>}
        <ul className="mt-1" aria-label="Список серверов">
          {candidates.map(node=>{
            const key="select:"+node.name,active=node.name===state.activeProxy;
            const ping=delays&&Object.hasOwn(delays,node.name)?delays[node.name]:node.delay;
            return <li key={node.name} className="min-w-0">
              <ActionButton size="sm" className="w-full justify-start h-auto! min-h-7 whitespace-normal text-left" variant={active?"accent":"text"}
                aria-pressed={active} disabled={selectionDisabled} aria-disabled={pendingFor(key)}
                actionState={actionState(key)} onClick={()=>run({op:"select",name:node.name},key)}>
                <span className="min-w-0 flex-1 break-words">{node.name}</span>
                <span className="w-16 shrink-0 text-right text-meta text-ink-soft tabular-nums">{latency(ping)}</span>
                <span className="w-4 shrink-0 text-right" aria-hidden="true">{active?"✓":""}</span>
              </ActionButton>
            </li>;
          })}
        </ul>
        {!candidates.length&&<p className="text-sm text-ink-soft">Нет подходящих серверов.</p>}
        </>:<p className="text-sm text-ink-soft">В ручной группе нет доступных серверов.</p>}
      </section>
    </>}
  </main>;
}

const root=document.getElementById("root");
createRoot(root).render(<VpnPanel controller={createBridge(window)}/>);
