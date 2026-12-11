import React,{useEffect,useRef,useState} from "react";
import {ActionButton,Divider,ScrollRegion} from "@vanya/ui";
import {useMarkup} from "@vanya/ui/markup/react";
import {deriveList,deriveRoute,selectedFlag} from "./presentation.js";
import {commandKey} from "./model.js";
import {useVpnModel} from "./useVpnModel.js";
import {DaemonSettings} from "./DaemonSettings.jsx";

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
const reasonText={gate:"Группа маршрутизации отсутствует или имеет другую структуру",group:"Ручная группа несовместима с этим маршрутом",mode:"Требуется режим Rule",node:"Выберите доступный узел для маршрута"};
const routes=[
  {kind:"general",op:"power",label:"Обычный VPN",short:"VPN",off:"Прямо",scopeLabel:"Обычные серверы",tag:"E01",pillTag:"E02"},
  {kind:"ai",op:"aiPower",label:"AI VPN",short:"AI",off:"Блок",scopeLabel:"AI-серверы",tag:"E03",pillTag:"E04"}
];
function Icon({name}){
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {name==="search"?<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></>:name==="ping"?<path d="M2 12h4l3-7 5 14 3-7h5"/>:name==="settings"?<><path d="M10 2h4l.6 3.1 1.6.9 3-1 2 3.5-2.4 2.1v1.8l2.4 2.1-2 3.5-3-1-1.6.9L14 22h-4l-.6-3.1-1.6-.9-3 1-2-3.5 2.4-2.1v-1.8L2.8 9.5l2-3.5 3 1 1.6-.9L10 2z"/><circle cx="12" cy="12" r="3"/></>:name==="back"?<path d="m15 5-7 7 7 7"/>:name==="refresh"?<><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></>:<path d="m6 6 12 12M18 6 6 18"/>}
  </svg>;
}
function latency(value){return typeof value==="number"&&value>0?Math.round(value)+" мс":"—";}
function routeText(route,definition){return route.selected===null?"—":route.degraded?"Узел?":route.selected?"Вкл":definition.off;}
export function VpnPanel({controller}){
  const [root,setRoot]=useState(null),[markup,setMarkup]=useState("off");
  useMarkup({root,scope:"vpn",mode:markup});
  const {snapshot:state,pending:command,error:errorCode,probeError:probeErrorCode,delays,providerId,chooseProvider,run}=useVpnModel(controller);
  const [scope,setScope]=useState("general"),[query,setQuery]=useState("");
  const [searchOpen,setSearchOpen]=useState(false),[diagnostics,setDiagnostics]=useState(false);
  const searchRef=useRef(null),searchButton=useRef(null),settingsButton=useRef(null),backButton=useRef(null),focusTarget=useRef("");
  const pending=commandKey(command);
  const error=errorCode?(messages[errorCode]||messages.unavailable):"";
  const probeError=probeErrorCode?(messages[probeErrorCode]||messages.unavailable):"";
  useEffect(()=>{void run({op:"read"});},[]);
  useEffect(()=>{
    const target=focusTarget.current;
    if(target){focusTarget.current="";({search:searchRef,searchButton,settingsButton,backButton}[target])?.current?.focus();}
  },[searchOpen,diagnostics]);
  const stale=Boolean(error),busy=Boolean(pending);
  const list=deriveList(state,scope,providerId,query,delays);
  const status=routes.map(def=>({def,route:deriveRoute(state?.controls[def.kind],stale,busy),observed:state?.controls[def.kind]}));
  const warning=stale||Boolean(state&&status.some(({observed})=>observed.reason||observed.selected===null));
  const pingBlocked=!state||stale||busy||scope==="ai"||!state.controls.select;
  const changeScope=next=>{if(next!==scope){setScope(next);setQuery("");}};
  const toggleSearch=()=>{focusTarget.current=searchOpen?"searchButton":"search";setSearchOpen(!searchOpen);setQuery("");};
  const openDiagnostics=()=>{focusTarget.current="backButton";setDiagnostics(true);};
  const closeDiagnostics=()=>{focusTarget.current="settingsButton";setDiagnostics(false);};
  function keyboard(event){
    if(event.key!=="Escape")return;
    if(diagnostics){event.preventDefault();closeDiagnostics();}
    else if(searchOpen){event.preventDefault();toggleSearch();}
  }
  function selectNode(row){
    if(!row.eligible||stale||busy||row.selected)return;
    const op=scope==="ai"?"selectAi":"select";
    void run({op,name:row.name});
  }
  return <main className="vpn-shell" ref={setRoot} onKeyDown={keyboard}>
    {diagnostics?<><header className="vpn-toolbar" data-tag="Z03">
      <ActionButton ref={backButton} className="vpn-icon" data-tag="E11" aria-label="Назад" title="Назад" onClick={closeDiagnostics}><Icon name="back"/></ActionButton>
      <h1 className="vpn-title">Настройки</h1>
      <ActionButton className="vpn-icon" data-tag="E12" aria-label="Обновить" title="Обновить" disabled={busy} actionState={pending==="read"?"pending":undefined} onClick={()=>run({op:"read"})}>{pending!=="read"&&<Icon name="refresh"/>}</ActionButton>
    </header><ScrollRegion className="vpn-diagnostics" label="Настройки и диагностика" stableGutter={false}>
      {error&&<p role="alert">{state?"Данные устарели. ":"Не удалось получить состояние. "}{error}</p>}
      <dl><div><dt>Контроллер</dt><dd>{stale?"Состояние неизвестно":state?"Доступен":"Подключение"}</dd></div>
        {state&&<><div><dt>Режим</dt><dd>{state.mode} · TUN {state.tunEnabled==null?"—":state.tunEnabled?"вкл.":"выкл."}</dd></div><div><dt>Ручная группа</dt><dd>{state.group}</dd></div></>}
      </dl>
      <DaemonSettings controller={controller}/>
      {status.map(({def,route,observed})=><section key={def.kind} className="vpn-detail">
        <h2>{def.label}</h2><p>{observed?.label||"Маршрут"} · {route.selected===null?"Состояние неизвестно":route.degraded?"Через VPN · нет доступного узла":route.selected?"Через VPN":def.kind==="ai"?"Блокировка":"Напрямую"}</p>
        {observed?.reason&&<p>{reasonText[observed.reason]}</p>}
        <p className="vpn-full-name">{(def.kind==="ai"?state?.aiSelection.selected:state?.activeProxy)||"Сервер неизвестен"}</p>
        <div className="vpn-actions">{[true,false].map(enabled=>{const action={op:def.op,enabled};const active=pending===commandKey(action);return <ActionButton key={String(enabled)} disabled={!active&&(!(enabled?route.canEnable:route.canDisable)||route.selected===enabled)}
          actionState={active?"pending":undefined} aria-label={def.label+": "+(enabled?"Через VPN":def.kind==="ai"?"Блокировка":"Напрямую")} onClick={()=>run(action)}>{enabled?"Через VPN":def.kind==="ai"?"Блокировка":"Напрямую"}</ActionButton>;})}</div>
      </section>)}
      <p>Показаны настройки маршрутов. Фактический сетевой трафик не проверяется.</p>
      <ActionButton className="vpn-detail-action" data-tag="E13" aria-pressed={markup!=="off"} onClick={()=>setMarkup(m=>m==="off"?"addresses":"off")}>Адреса интерфейса</ActionButton>
    </ScrollRegion></>:<>
    <header className="vpn-toolbar" data-tag="Z01" aria-label="Управление VPN">
      {status.map(({def,route,observed})=>{
        const chosen=def.kind==="ai"?state?.aiSelection.selected:state?.activeProxy;
        const flag=scope===def.kind?selectedFlag(state,def.kind,stale):"";
        const text=routeText(route,def);
        const reason=observed?.reason?reasonText[observed.reason]:"Откройте диагностику";
        return <div className="vpn-route" key={def.kind}>
          <button className="vpn-scope" data-tag={def.tag} aria-label={def.scopeLabel} aria-pressed={scope===def.kind} title={def.label+": "+(stale?"Состояние неизвестно":chosen||"Сервер неизвестен")} onClick={()=>changeScope(def.kind)}>{def.short}{flag&&<span className="vpn-flag" data-selected-flag={def.kind} aria-hidden="true">{flag}</span>}</button>
          <button className="vpn-state" data-tag={def.pillTag} data-route={def.kind} data-on={route.selected===true&&!route.degraded} data-degraded={route.degraded} data-block={def.kind==="ai"&&route.selected===false}
            aria-label={def.label+": маршрут"} aria-pressed={route.selected??undefined} aria-busy={command?.op===def.op}
            disabled={route.nextAction===null} title={def.label+": "+(route.selected===null?"Состояние неизвестно":text)+(route.degraded?" · "+reason:"")+(route.nextAction===null?" · "+reason:route.nextAction?" → Через VPN":def.kind==="ai"?" → Блокировка":" → Напрямую")}
            onClick={()=>{if(route.nextAction!==null)void run({op:def.op,enabled:route.nextAction});}}><span className="vpn-dot"/>{command?.op===def.op?"…":text}</button>
        </div>;
      })}
      <Divider orientation="vertical" className="vpn-separator"/>
      {searchOpen?<div className="vpn-search"><input ref={searchRef} data-tag="E05" type="search" aria-label="Поиск сервера" placeholder={scope==="ai"?"Поиск AI":"Поиск VPN"} value={query} onChange={event=>setQuery(event.currentTarget.value)}/></div>:
        <div className="vpn-provider">
          {scope==="general"?<select data-tag="E06" aria-label={"Подписка"} title={list.provider?.name||"Подписка"} value={providerId} disabled={!list.providers.length}
            onChange={event=>{chooseProvider(event.currentTarget.value);setQuery("");}}>
            {!list.providers.length&&<option value="">Подписка</option>}{list.providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>:<span className="vpn-name" title="Все AI-серверы">Все AI</span>}
          <span data-provider-count className="vpn-count" aria-label={"Серверов: "+list.count}>{list.count}</span>
        </div>}
      <ActionButton ref={searchButton} className="vpn-icon" data-tag="E07" aria-label="Поиск" title={searchOpen?"Закрыть поиск":"Поиск"} aria-expanded={searchOpen} onClick={toggleSearch}><Icon name={searchOpen?"close":"search"}/></ActionButton>
      {!searchOpen&&<ActionButton className="vpn-icon" data-tag="E08" aria-label="Пинг" title={scope==="ai"?"Измерение AI-задержки недоступно":"Измерить задержки"} disabled={pingBlocked} actionState={pending==="probe"?"pending":undefined} onClick={()=>run({op:"probe"})}>{pending!=="probe"&&<Icon name="ping"/>}</ActionButton>}
      <ActionButton ref={settingsButton} className="vpn-icon" data-tag="E09" data-warning={warning} aria-label="Настройки" title={warning?"Настройки · маршруты требуют проверки":"Настройки"} onClick={openDiagnostics}><Icon name="settings"/></ActionButton>
    </header>
    <ScrollRegion className="vpn-list" data-tag="Z02" label={scope==="ai"?"AI-серверы":"Обычные серверы"} stableGutter={false}>
      {error&&<div className="vpn-notice" role="alert"><strong>{state?"Данные устарели":"Не удалось получить состояние"}</strong><p>{error}</p><ActionButton variant="accent" className="vpn-detail-action" data-tag="E10" disabled={busy} actionState={pending==="read"?"pending":undefined} onClick={()=>run({op:"read"})}>Обновить</ActionButton></div>}
      {!error&&probeError&&scope==="general"&&<p role="status" className="vpn-notice">Пинг: {probeError} Повторите измерение.</p>}
      {!state&&!error&&<p className="vpn-empty" role="status">Подключение к Mihomo…</p>}
      {state&&<><ul aria-label="Список серверов">
        {list.rows.map(row=>{
          const op=scope==="ai"?"selectAi":"select",key=op+":"+row.name;
          return <li key={row.name}><button className="vpn-node" title={row.name} aria-pressed={row.selected}
            aria-disabled={!row.eligible||stale||busy} aria-busy={pending===key} onClick={()=>selectNode(row)}>
            <span className="vpn-name">{row.name}</span><span className="vpn-ms">{pending===key?"…":latency(row.delay)}</span><span className="vpn-mark" aria-hidden="true">{row.selected?"✓":""}</span>
          </button></li>;
        })}
      </ul>{!list.rows.length&&<p role="status" className="vpn-empty">{query.trim()?"Нет совпадений. Измените запрос.":scope==="ai"?"Нет доступных AI-серверов. Проверьте диагностику.":list.providers.some(p=>p.nodes.length)?"В этой подписке нет доступных серверов. Выберите другую подписку.":"Нет доступных серверов. Проверьте подписки и ручную группу в диагностике."}</p>}</>}
    </ScrollRegion></>}
  </main>;
}
