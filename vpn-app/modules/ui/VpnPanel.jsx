import React,{useEffect,useRef,useState} from "react";
import {ActionButton,Badge,SearchField,SelectField,Divider,Disclosure,useTheme} from "@vanya/ui";

const messages={
  unavailable:"Контроллер недоступен. Проверьте запуск Mihomo.",
  offline:"Нет связи с Mihomo. Проверьте запуск контроллера.",
  auth:"Проверьте авторизацию Mihomo.",
  config:"Проверьте локальные настройки подключения Mihomo.",
  api:"Mihomo отклонил запрос.",
  unconfirmed:"Переключение не подтверждено.",
  busy:"Предыдущий запрос ещё выполняется.",
  invalid:"Действие недоступно для текущего маршрута."
};
const reasonText={
  gate:"Группа маршрутизации отсутствует или имеет другую структуру",
  group:"Ручная группа несовместима с этим маршрутом",
  mode:"Для этой конфигурации требуется режим Rule",
  node:"Выберите доступный узел для маршрута"
};
const routes=[
  {op:"power",kind:"general",label:"Обычный VPN",off:"Напрямую"},
  {op:"aiPower",kind:"ai",label:"AI VPN",off:"Блокировка"}
];
function latency(value){return typeof value==="number"&&value>0?Math.round(value)+" мс":"—";}
function defaultProvider(state){
  const found=state.providers.find(p=>p.nodes.some(n=>n.name===state.activeProxy));
  return found?.id||state.providers[0]?.id||"";
}
function unavailableText(route){
  return route.reason==="mode"?"Нужен режим Rule":route.reason==="group"?"Проверьте ручную группу":"Нет группы маршрута";
}
function RouteRow({definition,state,stale,pending,run,children}){
  const {op,kind,label,off}=definition;
  const route=state.controls[kind],available=route.canEnable||route.canDisable;
  const status=stale?"Последнее состояние":route.selected===null?"Состояние неизвестно":null;
  return <div data-route={kind} className="grid gap-0 min-w-0">
    <div className="flex items-center justify-between gap-2 min-w-0">
      <div className="min-w-0 flex-1">
        {kind==="ai"&&state.aiSelection.candidates.length>0?children:<>
          <span className="text-sm font-medium">{label}</span>
          {kind==="general"&&children}
        </>}
      </div>
      {available?<div role="group" aria-label={label} className="flex shrink-0 gap-1">
        {[true,false].map(enabled=>{
          const key=op+":"+enabled,selected=route.selected===enabled;
          const text=enabled?"Через VPN":off;
          return <ActionButton key={key} size="sm" className="w-24 justify-center"
            variant={selected?"accent":"text"} aria-label={label+": "+text} aria-pressed={selected}
            disabled={stale||!(enabled?route.canEnable:route.canDisable)}
            aria-disabled={Boolean(pending&&pending!==key)} actionState={pending===key?"pending":"idle"}
            onClick={()=>{if(!selected)void run({op,enabled},key);}}>{text}</ActionButton>;
        })}
      </div>:<span role="status" title={route.label+": "+(reasonText[route.reason]||"Неизвестно")} className="text-meta text-ink-soft">{unavailableText(route)}</span>}
    </div>
    {kind==="ai"&&state.aiSelection.candidates.length===0&&children}
    {status&&available&&<p role="status" className="text-meta text-ink-soft">{status}</p>}
    {route.reason==="node"&&<p role="status" className="text-meta text-ink-soft">{kind==="ai"?"Выберите AI-сервер.":"Выберите обычный сервер."}</p>}
  </div>;
}

export function VpnPanel({controller}){
  useTheme();
  const [state,setState]=useState(null),[providerId,setProviderId]=useState(""),[query,setQuery]=useState("");
  const [searchOpen,setSearchOpen]=useState(false);
  const [delays,setDelays]=useState(null),[pending,setPending]=useState(""),[error,setError]=useState(""),[probeError,setProbeError]=useState("");
  const locked=useRef(false);
  async function run(command,key){
    if(locked.current)return;
    locked.current=true;setPending(key);
    try{
      const result=await controller.request(command);
      const probeOnly=command.op==="probe"&&result?.scope==="probe"&&result.state;
      if((result?.ok||probeOnly)&&result.state){
        setState(result.state);setError("");setDelays(result.delays||null);
        if(command.op==="probe")setProbeError(probeOnly?messages[result.code]||messages.unavailable:"");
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
  const selectionDisabled=!state||stale||!state.controls.select;
  const pendingFor=key=>Boolean(pending&&pending!==key);
  const actionState=key=>pending===key?"pending":"idle";
  const activePing=state?.activeProxy&&delays&&Object.hasOwn(delays,state.activeProxy)?delays[state.activeProxy]:state?.activeDelay;
  return <main className="min-w-0 p-3 text-ink">
    <header className="flex items-center justify-between gap-2">
      <h1 className="text-sm font-medium">VPN</h1>
      <div className="flex min-w-0 items-center gap-1">
        <Badge size="sm" tone={stale?"warning":state?"success":"pending"} label={stale?"Состояние неизвестно":state?"Mihomo доступен":"Подключение"}/>
        <ActionButton size="sm" variant={stale?"prominent":"text"} actionState={actionState("read")} aria-disabled={pendingFor("read")} onClick={()=>run({op:"read"},"read")}>Обновить</ActionButton>
      </div>
    </header>
    {error&&<div role="alert" className="my-1 grid gap-1">
      <p className="text-sm font-medium">{state?"Данные устарели":"Не удалось получить состояние"}</p>
      <p className="text-sm text-ink">{error} Нажмите «Обновить».</p>
    </div>}
    {state&&<>
      <section aria-label="Маршрутизация" className="grid gap-1 mt-1">
        <RouteRow definition={routes[0]} state={state} stale={stale} pending={pending} run={run}>
          <div className="flex min-w-0 items-center gap-1 text-meta text-ink-soft">
            <span data-route-server="general" title={state.activeProxy||undefined} className="min-w-0 truncate">{state.activeProxy||"Сервер не выбран"}</span>
            <span className="shrink-0 text-meta tabular-nums">{latency(activePing)}</span>
          </div>
        </RouteRow>
        <RouteRow definition={routes[1]} state={state} stale={stale} pending={pending} run={run}>
          {state.aiSelection.candidates.length>0?<SelectField density="default" label="AI VPN" aria-label="AI-сервер"
            value={state.aiSelection.selected||""} emptyLabel="Выберите сервер" allowEmpty={!state.aiSelection.selected}
            title={state.aiSelection.selected||"Выберите AI-сервер"} disabled={stale||Boolean(pending)}
            options={state.aiSelection.candidates.map(name=>({value:name,label:name}))}
            onChange={event=>{const name=event.currentTarget.value;if(name&&name!==state.aiSelection.selected)void run({op:"selectAi",name},"selectAi");}}/>
          :<p className="text-meta text-ink-soft">AI-серверы недоступны. Проверьте группы в диагностике.</p>}
        </RouteRow>
        {state.mode!=="rule"&&<p role="status" className="text-sm text-ink">Режим {state.mode}: маршруты не применяются. Выберите Rule в Mihomo.</p>}
        <Disclosure summary="Диагностика" className="text-meta text-ink-soft">
          <div className="grid gap-1">
            <p>Mihomo · {state.mode} · TUN {state.tunEnabled==null?"—":state.tunEnabled?"вкл.":"выкл."}</p>
            <p>Ручная группа: {state.group}</p>
            {routes.map(definition=>{
              const route=state.controls[definition.kind];
              return <p key={definition.op}>{route.label}: {route.reason?reasonText[route.reason]:"доступна"}</p>;
            })}
            <p>Показаны настройки маршрутов. Фактический сетевой трафик не проверяется.</p>
          </div>
        </Disclosure>
      </section>
      <Divider orientation="horizontal" className="my-1"/>
      <section aria-label="Выбор VPN-сервера">
        {probeError&&<p role="status" className="text-meta text-ink-soft">Пинг: {probeError} Повторите измерение.</p>}
        {providers.length>0&&providers.some(p=>p.nodes.length>0)?<>
          <div className="flex min-w-0 items-center gap-2">
            <SelectField density="toolbar" className="min-w-0 flex-1" label="Подписка" allowEmpty={false} value={providerId}
              title={provider?.name} onChange={event=>{setProviderId(event.currentTarget.value);setQuery("");}}
              options={providers.map(p=>({value:p.id,label:p.name}))}/>
            <span data-provider-count className="shrink-0 text-meta tabular-nums text-ink-soft">{provider?.nodes.length??0}</span>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-1">
            <span className="text-meta text-ink-soft">{stale?"Последние серверы":"Серверы"}</span>
            <div className="flex items-center gap-1">
              <ActionButton size="sm" aria-expanded={searchOpen} aria-controls={searchOpen?"server-search":undefined}
                onClick={()=>{setSearchOpen(open=>!open);setQuery("");}}>Поиск</ActionButton>
              <ActionButton size="sm" actionState={actionState("probe")} disabled={stale} aria-disabled={pendingFor("probe")}
                onClick={()=>run({op:"probe"},"probe")}>Пинг</ActionButton>
            </div>
          </div>
          {!state.controls.select&&<p role="status" className="text-meta text-ink-soft">Выбор сервера недоступен. Проверьте ручную группу в диагностике.</p>}
          {searchOpen&&<div id="server-search" className="my-1">
            <SearchField autoFocus density="toolbar" value={query} onValueChange={setQuery} label="Поиск сервера" placeholder="Поиск сервера"/>
          </div>}
          <ul className="mt-1" aria-label="Список серверов">
            {candidates.map(node=>{
              const key="select:"+node.name,active=node.name===state.activeProxy;
              const ping=delays&&Object.hasOwn(delays,node.name)?delays[node.name]:node.delay;
              return <li key={node.name} className="min-w-0">
                <ActionButton size="sm" className="w-full justify-start h-auto! min-h-7 whitespace-normal text-left" variant={active?"accent":"text"}
                  aria-pressed={active} aria-disabled={selectionDisabled||pendingFor(key)}
                  actionState={actionState(key)} onClick={()=>{if(!active)void run({op:"select",name:node.name},key);}}>
                  <span className="min-w-0 flex-1 break-words">{node.name}</span>
                  <span className="w-16 shrink-0 text-right text-meta text-ink-soft tabular-nums">{latency(ping)}</span>
                  <span className="w-4 shrink-0 text-right" aria-hidden="true">{active?"✓":""}</span>
                </ActionButton>
              </li>;
            })}
          </ul>
          {!candidates.length&&<p role="status" className="text-sm text-ink-soft">{query.trim()?"Нет совпадений. Измените запрос.":"В подписке нет доступных серверов. Выберите другую подписку."}</p>}
        </>:<p role="status" className="text-sm text-ink">Нет доступных серверов. Проверьте подписки и ручную группу в диагностике, затем обновите состояние.</p>}
      </section>
    </>}
  </main>;
}
