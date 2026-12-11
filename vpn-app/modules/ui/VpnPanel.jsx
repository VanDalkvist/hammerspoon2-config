import React,{useEffect,useRef,useState} from "react";
import {ActionButton,Divider,ScrollRegion,useTheme} from "@vanya/ui";
import {useMarkup} from "@vanya/ui/markup/react";
import {defaultProvider,deriveList,deriveRoute} from "./presentation.js";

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
    {name==="search"?<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></>:name==="ping"?<path d="M2 12h4l3-7 5 14 3-7h5"/>:name==="settings"?<><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>:name==="back"?<path d="m15 5-7 7 7 7"/>:name==="refresh"?<><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></>:<path d="m6 6 12 12M18 6 6 18"/>}
  </svg>;
}
function latency(value){return typeof value==="number"&&value>0?Math.round(value)+" мс":"—";}
function routeText(route,definition){return route.selected===null?"—":route.selected?"Вкл":definition.off;}
export function VpnPanel({controller}){
  useTheme();
  const [root,setRoot]=useState(null),[markup,setMarkup]=useState("off");
  useMarkup({root,scope:"vpn",mode:markup});
  const [state,setState]=useState(null),[scope,setScope]=useState("general"),[providerId,setProviderId]=useState(""),[query,setQuery]=useState("");
  const [searchOpen,setSearchOpen]=useState(false),[diagnostics,setDiagnostics]=useState(false);
  const [delays,setDelays]=useState(null),[pending,setPending]=useState(""),[error,setError]=useState(""),[probeError,setProbeError]=useState("");
  const locked=useRef(false),searchRef=useRef(null),searchButton=useRef(null),settingsButton=useRef(null),backButton=useRef(null),focusTarget=useRef("");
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
    void run({op,name:row.name},op+":"+row.name);
  }
  return <main className="vpn-shell" ref={setRoot} onKeyDown={keyboard}>
    {diagnostics?<><header className="vpn-toolbar" data-tag="Z03">
      <ActionButton ref={backButton} className="vpn-icon" data-tag="E11" aria-label="Назад" title="Назад" onClick={closeDiagnostics}><Icon name="back"/></ActionButton>
      <h1 className="vpn-title">Диагностика</h1>
      <ActionButton className="vpn-icon" data-tag="E12" aria-label="Обновить" title="Обновить" disabled={busy} actionState={pending==="read"?"pending":undefined} onClick={()=>run({op:"read"},"read")}>{pending!=="read"&&<Icon name="refresh"/>}</ActionButton>
    </header><ScrollRegion className="vpn-diagnostics" label="Диагностика маршрутов" stableGutter={false}>
      {error&&<p role="alert">{state?"Данные устарели. ":"Не удалось получить состояние. "}{error}</p>}
      <dl><div><dt>Контроллер</dt><dd>{stale?"Состояние неизвестно":state?"Доступен":"Подключение"}</dd></div>
        {state&&<><div><dt>Режим</dt><dd>{state.mode} · TUN {state.tunEnabled==null?"—":state.tunEnabled?"вкл.":"выкл."}</dd></div><div><dt>Ручная группа</dt><dd>{state.group}</dd></div></>}
      </dl>
      {status.map(({def,route,observed})=><section key={def.kind} className="vpn-detail">
        <h2>{def.label}</h2><p>{observed?.label||"Маршрут"} · {route.selected===null?"Состояние неизвестно":route.selected?"Через VPN":def.kind==="ai"?"Блокировка":"Напрямую"}</p>
        {observed?.reason&&<p>{reasonText[observed.reason]}</p>}
        <p className="vpn-full-name">{(def.kind==="ai"?state?.aiSelection.selected:state?.activeProxy)||"Сервер неизвестен"}</p>
        <div className="vpn-actions">{[true,false].map(enabled=><ActionButton key={String(enabled)} disabled={!(enabled?route.canEnable:route.canDisable)||route.selected===enabled}
          actionState={pending===def.op?"pending":undefined} aria-label={def.label+": "+(enabled?"Через VPN":def.kind==="ai"?"Блокировка":"Напрямую")} onClick={()=>run({op:def.op,enabled},def.op)}>{enabled?"Через VPN":def.kind==="ai"?"Блокировка":"Напрямую"}</ActionButton>)}</div>
      </section>)}
      <p>Показаны настройки маршрутов. Фактический сетевой трафик не проверяется.</p>
      <ActionButton className="vpn-detail-action" data-tag="E13" aria-pressed={markup!=="off"} onClick={()=>setMarkup(m=>m==="off"?"addresses":"off")}>Адреса интерфейса</ActionButton>
    </ScrollRegion></>:<>
    <header className="vpn-toolbar" data-tag="Z01" aria-label="Управление VPN">
      {status.map(({def,route,observed})=>{
        const chosen=def.kind==="ai"?state?.aiSelection.selected:state?.activeProxy;
        const text=routeText(route,def);
        const reason=observed?.reason?reasonText[observed.reason]:"Откройте диагностику";
        return <div className="vpn-route" key={def.kind}>
          <button className="vpn-scope" data-tag={def.tag} aria-label={def.scopeLabel} aria-pressed={scope===def.kind} title={def.label+": "+(chosen||"Сервер неизвестен")} onClick={()=>changeScope(def.kind)}>{def.short}</button>
          <button className="vpn-state" data-tag={def.pillTag} data-route={def.kind} data-on={route.selected===true} data-block={def.kind==="ai"&&route.selected===false}
            aria-label={def.label+": маршрут"} aria-pressed={route.selected??undefined} aria-busy={pending===def.op}
            disabled={route.nextAction===null} title={def.label+": "+(route.selected===null?"Состояние неизвестно":text)+(route.nextAction===null?" · "+reason:route.nextAction?" → Через VPN":def.kind==="ai"?" → Блокировка":" → Напрямую")}
            onClick={()=>{if(route.nextAction!==null)void run({op:def.op,enabled:route.nextAction},def.op);}}><span className="vpn-dot"/>{pending===def.op?"…":text}</button>
        </div>;
      })}
      <Divider orientation="vertical" className="vpn-separator"/>
      {searchOpen?<div className="vpn-search"><input ref={searchRef} data-tag="E05" type="search" aria-label="Поиск сервера" placeholder={scope==="ai"?"Поиск AI":"Поиск VPN"} value={query} onChange={event=>setQuery(event.currentTarget.value)}/></div>:
        <div className="vpn-provider">
          {scope==="general"?<select data-tag="E06" aria-label={"Подписка"} title={list.provider?.name||"Подписка"} value={providerId} disabled={!list.providers.length}
            onChange={event=>{setProviderId(event.currentTarget.value);setQuery("");}}>
            {!list.providers.length&&<option value="">Подписка</option>}{list.providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>:<span className="vpn-name" title="Все AI-серверы">Все AI</span>}
          <span data-provider-count className="vpn-count" aria-label={"Серверов: "+list.count}>{list.count}</span>
        </div>}
      <ActionButton ref={searchButton} className="vpn-icon" data-tag="E07" aria-label="Поиск" title={searchOpen?"Закрыть поиск":"Поиск"} aria-expanded={searchOpen} onClick={toggleSearch}><Icon name={searchOpen?"close":"search"}/></ActionButton>
      {!searchOpen&&<ActionButton className="vpn-icon" data-tag="E08" aria-label="Пинг" title={scope==="ai"?"Измерение AI-задержки недоступно":"Измерить задержки"} disabled={pingBlocked} actionState={pending==="probe"?"pending":undefined} onClick={()=>run({op:"probe"},"probe")}>{pending!=="probe"&&<Icon name="ping"/>}</ActionButton>}
      <ActionButton ref={settingsButton} className="vpn-icon" data-tag="E09" data-warning={warning} aria-label="Диагностика" title={warning?"Маршруты или состояние требуют проверки":"Диагностика и обновление"} onClick={openDiagnostics}><Icon name="settings"/></ActionButton>
    </header>
    <ScrollRegion className="vpn-list" data-tag="Z02" label={scope==="ai"?"AI-серверы":"Обычные серверы"} stableGutter={false}>
      {error&&<div className="vpn-notice" role="alert"><strong>{state?"Данные устарели":"Не удалось получить состояние"}</strong><p>{error}</p><ActionButton variant="accent" className="vpn-detail-action" data-tag="E10" disabled={busy} actionState={pending==="read"?"pending":undefined} onClick={()=>run({op:"read"},"read")}>Обновить</ActionButton></div>}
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
      </ul>{!list.rows.length&&<p role="status" className="vpn-empty">{query.trim()?"Нет совпадений. Измените запрос.":scope==="ai"?"Нет доступных AI-серверов. Проверьте диагностику.":"Нет доступных серверов. Проверьте подписки и ручную группу в диагностике."}</p>}</>}
    </ScrollRegion></>}
  </main>;
}
