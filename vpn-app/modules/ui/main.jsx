import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {ActionButton,Badge,SearchField,SelectField,Divider,useTheme} from "@vanya/ui";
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
function latency(value){return typeof value==="number"&&value>0?Math.round(value)+" мс":"—";}
function gateReady(state){
  return Boolean(state?.generalGate?.options.includes("PROXY")&&state.generalGate.options.includes("DIRECT")&&
    state.aiGate?.options.includes("AI-NODES")&&state.aiGate.options.includes("REJECT")&&state.aiNodes);
}
function defaultProvider(state){
  const found=state.providers.find(p=>p.nodes.some(n=>n.name===state.activeProxy));
  return found?.id||state.providers[0]?.id||"";
}

export function VpnPanel({controller}) {
  useTheme();
  const [state,setState]=useState(null),[providerId,setProviderId]=useState(""),[query,setQuery]=useState("");
  const [delays,setDelays]=useState(null),[pending,setPending]=useState(""),[error,setError]=useState("");
  const locked=useRef(false);
  async function run(command,key) {
    if(locked.current)return;
    locked.current=true;setPending(key);
    try {
      const result=await controller.request(command);
      if(result?.ok&&result.state){
        setState(result.state);setError("");setDelays(result.delays||null);
        setProviderId(previous=>result.state.providers.some(p=>p.id===previous)?previous:defaultProvider(result.state));
      }else setError(messages[result?.code]||messages.unavailable);
    }catch{setError(messages.unavailable);}
    finally{locked.current=false;setPending("");}
  }
  useEffect(()=>{void run({op:"read"},"read");},[]);
  const providers=state?.providers||[];
  const provider=providers.find(p=>p.id===providerId);
  const candidates=(provider?.nodes||[]).filter(n=>n.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const stale=Boolean(error);
  const disabled=!state||stale||!gateReady(state);
  const generalOn=state?.mode==="rule"&&state.generalGate?.selected==="PROXY";
  const aiOn=state?.mode==="rule"&&state.aiGate?.selected==="AI-NODES";
  const pendingFor=key=>Boolean(pending&&pending!==key);
  const actionState=key=>pending===key?"pending":"idle";
  return <main className="min-w-0 p-4 text-ink">
    <header className="flex items-center justify-between gap-2">
      <h1 className="text-xl font-semibold">VPN</h1>
      <ActionButton size="md" actionState={actionState("read")} aria-disabled={pendingFor("read")} onClick={()=>run({op:"read"},"read")}>Обновить</ActionButton>
    </header>
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <Badge size="sm" label={stale?"Устаревшие данные":pending==="read"?"Обновление":state?"Контроллер доступен":"Подключение"} tone={stale?"warning":pending==="read"||!state?"pending":"success"}/>
      {state&&<span className="text-meta text-ink-soft">Режим: {state.mode}</span>}
      {state?.tunEnabled!=null&&<span className="text-meta text-ink-soft">TUN: {state.tunEnabled?"вкл.":"выкл."}</span>}
    </div>
    {error&&<p role="alert" className="mt-2 text-sm text-ink-soft">{error}</p>}
    {state&&!gateReady(state)&&<p role="status" className="mt-2 text-sm text-ink-soft">Группы маршрутизации VPN недоступны. Проверьте конфигурацию Mihomo.</p>}
    {state&&state.mode!=="rule"&&<p className="mt-2 text-sm text-ink-soft">Режим {state.mode} обходит правила. Явное действие восстановит Rule.</p>}
    <Divider orientation="horizontal"/>
    <section aria-label="Маршрутизация">
      <div className="flex items-center justify-between gap-2 py-1">
        <h2 className="text-sm font-medium">Обычный VPN</h2>
        <ActionButton size="md" variant={generalOn?"accent":"text"} aria-pressed={Boolean(generalOn)} disabled={disabled}
          aria-disabled={pendingFor("power")} actionState={actionState("power")}
          onClick={()=>run({op:"power",enabled:!generalOn},"power")}>{generalOn?"Включён":"Включить"}</ActionButton>
      </div>
      <div className="flex items-center justify-between gap-2 py-1">
        <h2 className="text-sm font-medium">AI VPN</h2>
        <ActionButton size="md" variant={aiOn?"accent":"text"} aria-pressed={Boolean(aiOn)} disabled={disabled}
          aria-disabled={pendingFor("aiPower")} actionState={actionState("aiPower")}
          onClick={()=>run({op:"aiPower",enabled:!aiOn},"aiPower")}>{aiOn?"Включён":"Включить"}</ActionButton>
      </div>
      {state?.aiProxy&&<p className="text-meta text-ink-soft break-words">AI: {state.aiProxy}</p>}
    </section>
    <Divider orientation="horizontal"/>
    <section aria-label="Выбор VPN-сервера">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">Серверы</h2>
        <ActionButton actionState={actionState("probe")} disabled={!state||stale} aria-disabled={pendingFor("probe")} onClick={()=>run({op:"probe"},"probe")}>Пинг</ActionButton>
      </div>
      {state?.activeProxy&&<p className="mt-1 text-sm break-words">{stale?"Последний выбор:":"Выбран:"} <strong>{state.activeProxy}</strong> · {latency(delays&&Object.hasOwn(delays,state.activeProxy)?delays[state.activeProxy]:state.activeDelay)}</p>}
      {!state&&!error&&<p role="status" className="mt-2 text-sm text-ink-soft">Получаем подписки…</p>}
      {state&&providers.length===0&&<p className="mt-2 text-sm text-ink-soft">В ручной группе нет доступных подписок или серверов.</p>}
      {providers.length>0&&<>
        <div className="my-3 grid min-w-0 gap-2">
          <SelectField density="default" label="Подписка" allowEmpty={false} value={providerId}
            onChange={event=>{setProviderId(event.currentTarget.value);setQuery("");}}
            options={providers.map(p=>({value:p.id,label:p.name+" · "+p.nodes.length}))}/>
          <SearchField density="toolbar" value={query} onValueChange={setQuery} label="Поиск сервера" placeholder="Поиск сервера"/>
        </div>
        <ul className="divide-y divide-border" aria-label="Список серверов">
          {candidates.map(node=>{
            const key="select:"+node.name,active=node.name===state.activeProxy;
            const ping=delays&&Object.hasOwn(delays,node.name)?delays[node.name]:node.delay;
            return <li key={node.name} className="py-1">
              <ActionButton size="md" className="w-full justify-between h-auto! min-h-8 whitespace-normal text-left" variant={active?"accent":"text"}
                aria-pressed={active} disabled={disabled} aria-disabled={pendingFor(key)}
                actionState={actionState(key)} onClick={()=>run({op:"select",name:node.name},key)}>
                <span className="min-w-0 break-words">{node.name}</span>
                <span className="shrink-0 text-meta text-ink-soft">{latency(ping)}{active?" ✓":""}</span>
              </ActionButton>
            </li>;
          })}
        </ul>
        {!candidates.length&&<p className="text-sm text-ink-soft">Нет подходящих серверов.</p>}
      </>}
    </section>
  </main>;
}

const root=document.getElementById("root");
createRoot(root).render(<VpnPanel controller={createBridge(window)}/>);
