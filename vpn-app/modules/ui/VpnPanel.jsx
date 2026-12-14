import React,{useEffect,useRef,useState} from "react";
import {ActionButton,Divider,ScrollRegion} from "@vanya/ui";
import {useMarkup} from "@vanya/ui/markup/react";
import {deriveDailyList,deriveHealth,subscriptionLabel,refreshScope,rowMeasurement} from "./presentation.js";
import {commandKey} from "./model.js";
import {useVpnModel} from "./useVpnModel.js";
import {useFavorites,useFavoritesMode} from "./useFavorites.js";
import {DaemonSettings} from "./DaemonSettings.jsx";
import {usePinnedSelection} from "./usePinnedSelection.js";

const messages={
  unavailable:"Контроллер недоступен. Проверьте запуск Mihomo.",
  offline:"Нет связи с Mihomo. Проверьте запуск контроллера.",
  auth:"Проверьте авторизацию Mihomo.",
  config:"Проверьте локальные настройки подключения Mihomo.",
  api:"Mihomo отклонил запрос.",
  unconfirmed:"Переключение не подтверждено.",
  busy:"Предыдущий запрос ещё выполняется.",
  invalid:"Сервер недоступен для текущего селектора."
};
const statusText={ok:"Доступен",failed:"Сбой теста",unknown:"Неизвестно"};
const healthReasons={endpoint:"API узла недоступен",auth:"Ошибка авторизации",offline:"Нет ответа контроллера",api:"Ошибка API",invalid:"Некорректный ответ",ambiguous:"Неоднозначный узел",unavailable:"Проверка недоступна",test:"HTTPS-тест не прошёл"};
const describeHealth=(status,reason)=>statusText[status]+(healthReasons[reason]?" · "+healthReasons[reason]:"");
function Icon({name}){
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {name==="globe"?<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>:name==="ping"?<path d="M2 12h5l3-7 4 14 3-7h5"/>:name==="star"?<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9L12 3z"/>:name==="settings"?<><path d="M10 2h4l.6 3.1 1.6.9 3-1 2 3.5-2.4 2.1v1.8l2.4 2.1-2 3.5-3-1-1.6.9L14 22h-4l-.6-3.1-1.6-.9-3 1-2-3.5 2.4-2.1v-1.8L2.8 9.5l2-3.5 3 1 1.6-.9L10 2z"/><circle cx="12" cy="12" r="3"/></>:name==="back"?<path d="m15 5-7 7 7 7"/>:<><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></>}
  </svg>;
}
function OperationNotice({op,result,dismiss,children}){
  const close=useRef(dismiss);close.current=dismiss;
  useEffect(()=>{
    if(!result.ok||!result.readback)return;
    const timer=setTimeout(()=>close.current(op),5000);
    return ()=>clearTimeout(timer);
  },[op,result]);
  return <div className="vpn-notice vpn-operation-notice" role="status" data-operation={op} data-success={result.ok&&result.readback}>
    <div className="vpn-notice-content">{children}</div>
    <ActionButton className="vpn-icon vpn-notice-close" aria-label="Закрыть" title="Закрыть" onClick={()=>dismiss(op)}>×</ActionButton>
  </div>;
}
function latency(value){return typeof value==="number"&&value>0?Math.round(value)+" ms":"—";}
export function VpnPanel({controller}){
  const [root,setRoot]=useState(null),[markup,setMarkup]=useState("off");
  useMarkup({root,scope:"vpn",mode:markup});
  const {snapshot:state,pending:command,error:errorCode,receipt,providerId,chooseProvider,preference,reloadPreference,run,delays,lastKnown,outcomes,dismiss}=useVpnModel(controller);
  const favorites=useFavorites(controller);
  const favoritesMode=useFavoritesMode(controller),favoritesOnly=favoritesMode.only;
  const [diagnostics,setDiagnostics]=useState(false);
  const settingsButton=useRef(null),backButton=useRef(null),focusTarget=useRef("");
  const pending=commandKey(command);
  const error=errorCode?(messages[errorCode]||messages.unavailable):"";
  const stale=Boolean(error),busy=Boolean(pending);
  const list=deriveDailyList(state,providerId,favoritesOnly,favorites.names);
  const health=deriveHealth(state,receipt,stale,command);
  const refresh=refreshScope(state,providerId,favoritesOnly,stale);
  const selectedText=health.name||"Сервер неизвестен";
  const activeRow=list.rows.find(row=>row.selected&&!stale);
  const pinned=usePinnedSelection(root,activeRow?.name,JSON.stringify([diagnostics,list.rows.map(row=>row.name)]));
  function jumpToSelected(){root?.querySelector('.vpn-list .vpn-row[data-current="true"]')?.scrollIntoView({block:"center"});}
  const measureRow=row=>rowMeasurement(row,health,delays,lastKnown);
  const latencyTitles={live:"Текущий тест",manual:"Последний массовый пинг",provider:"Последнее измерение провайдера",lastKnown:"Последняя известная задержка · свежий тест не подтвердил",unknown:"Нет измерения"};
  useEffect(()=>{void run({op:"read"});},[]);
  useEffect(()=>{
    const target=focusTarget.current;
    if(target){focusTarget.current="";({settingsButton,backButton}[target])?.current?.focus();}
  },[diagnostics]);
  const openDiagnostics=()=>{focusTarget.current="backButton";setDiagnostics(true);};
  const closeDiagnostics=()=>{focusTarget.current="settingsButton";setDiagnostics(false);};
  function keyboard(event){if(event.key==="Escape"&&diagnostics){event.preventDefault();closeDiagnostics();}}
  function selectNode(row){if(!row.eligible||stale||busy||row.selected)return;void run({op:"select",name:row.name});}
  return <main className="vpn-shell" ref={setRoot} onKeyDown={keyboard}>
    {diagnostics?<><header className="vpn-toolbar" data-tag="Z03">
      <ActionButton ref={backButton} className="vpn-icon" data-tag="E11" aria-label="Назад" title="Назад" onClick={closeDiagnostics}><Icon name="back"/></ActionButton>
      <h1 className="vpn-title">Настройки</h1>
      <ActionButton className="vpn-icon" data-tag="E12" aria-label="Обновить" title="Обновить" disabled={busy&&pending!=="read"} actionState={pending==="read"?"pending":undefined} onClick={()=>run({op:"read"})}>{pending!=="read"&&<Icon name="refresh"/>}</ActionButton>
    </header><ScrollRegion className="vpn-diagnostics" label="Настройки и диагностика" stableGutter={false}>
      {error&&<p role="alert">{state?"Данные устарели. ":"Не удалось получить состояние. "}{error}</p>}
      <dl><div><dt>Контроллер</dt><dd>{stale?"Состояние неизвестно":state?"Доступен":"Подключение"}</dd></div>
        {state&&<><div><dt>Режим</dt><dd>{state.mode} · TUN {state.tunEnabled==null?"—":state.tunEnabled?"вкл.":"выкл."}</dd></div><div><dt>Ручная группа</dt><dd>{state.group}</dd></div></>}
        <div><dt>Прямой тест</dt><dd data-health={health.direct}>{describeHealth(health.direct,health.directReason)}</dd></div>
        <div><dt>Выбранный узел</dt><dd>{selectedText}</dd></div>
        <div><dt>Тест узла</dt><dd data-health={health.node}>{describeHealth(health.node,health.nodeReason)}{health.delay!==null?" · "+latency(health.delay):""}</dd></div>
      </dl>
      <p>Проверки HTTPS через DIRECT и выбранный узел Mihomo. Доступность остальных сайтов и фактическая маршрутизация зависят от правил.</p>
      <DaemonSettings controller={controller}/>
      <ActionButton className="vpn-detail-action" data-tag="E13" aria-pressed={markup!=="off"} onClick={()=>setMarkup(m=>m==="off"?"addresses":"off")}>Адреса интерфейса</ActionButton>
    </ScrollRegion></>:<>
    <header className="vpn-toolbar" data-tag="Z01" aria-label="Управление серверами">
      <ActionButton className="vpn-icon" data-tag="E01" data-health={health.direct} aria-label="Проверить интернет" title={"Прямой тест через Mihomo: "+describeHealth(health.direct,health.directReason)+". Нажмите для проверки."} onClick={()=>controller.refreshHealth()}><Icon name="globe"/></ActionButton>
      <div className="vpn-summary" data-selected-summary title={selectedText+" · "+describeHealth(health.node,health.nodeReason)} data-health={health.delay!==null?"ok":health.node==="failed"?"failed":"unknown"}>
        <span className="vpn-flag" data-selected-flag aria-hidden="true">{health.flag||(health.name?"●":"—")}</span><span>{latency(health.delay)}</span>
      </div>
      <Divider orientation="vertical" className="vpn-separator"/>
      <div className="vpn-provider">
        {favoritesOnly?<span className="vpn-name vpn-list-mode" data-provider-count>{subscriptionLabel("Избранное",list.count)}</span>:<select data-tag="E06" data-provider-count aria-label="Подписка" title={subscriptionLabel(list.provider?.name||"Все подписки",list.count)} value={providerId} disabled={!preference.ready||preference.pending||!list.providers.length} onChange={event=>chooseProvider(event.currentTarget.value)}>
          <option value="">{subscriptionLabel("Все подписки",deriveDailyList(state,"",false,[]).count)}</option>{list.providers.map(p=><option key={p.id} value={p.id}>{subscriptionLabel(p.name,deriveDailyList(state,p.id,false,[]).count)}</option>)}
        </select>}

      </div>
      <ActionButton className="vpn-icon" data-tag="E14" aria-label="Обновить подписки" title={refresh.available?(refresh.id?"Обновить выбранную подписку":"Обновить все HTTP-подписки"):"Нет доступных HTTP-подписок"} disabled={!refresh.available||!preference.ready||preference.pending||busy&&pending!=="refreshSubscriptions"} actionState={pending==="refreshSubscriptions"?"pending":undefined} onClick={()=>run({op:"refreshSubscriptions",id:refresh.id})}>{pending!=="refreshSubscriptions"&&<Icon name="refresh"/>}</ActionButton>
      <ActionButton className="vpn-icon" data-tag="E15" aria-label="Пинг серверов" title="Измерить задержки всех серверов ручной группы" disabled={!state?.controls.select||stale||busy&&pending!=="probe"} actionState={pending==="probe"?"pending":undefined} onClick={()=>run({op:"probe"})}>{pending!=="probe"&&<Icon name="ping"/>}</ActionButton>
      <ActionButton className="vpn-icon vpn-star" data-tag="E07" aria-label="Избранное" title={favoritesOnly?"Все серверы":"Только избранные"} aria-pressed={favoritesOnly} disabled={!favoritesMode.ready||favoritesMode.pending} onClick={favoritesMode.toggle}><Icon name="star"/></ActionButton>
      <ActionButton ref={settingsButton} className="vpn-icon" data-tag="E09" data-warning={stale} aria-label="Настройки" title="Настройки" onClick={openDiagnostics}><Icon name="settings"/></ActionButton>
    </header>
    <div className="vpn-list-frame">
    {pinned&&activeRow&&<button className="vpn-pinned" data-pinned-selected aria-label={"Перейти к выбранному серверу: "+activeRow.name} title={activeRow.name} onClick={jumpToSelected}><span className="vpn-name">{activeRow.name}</span><span className="vpn-ms" title={latencyTitles[measureRow(activeRow).source]} data-latency-source={measureRow(activeRow).source}>{latency(measureRow(activeRow).delay)}</span></button>}
    <ScrollRegion className="vpn-list" data-tag="Z02" label="Серверы" stableGutter={false}>
      {!state&&!error&&<p className="vpn-empty" role="status">Подключение к Mihomo…</p>}
      {state&&<><ul aria-label="Список серверов">
        {list.rows.map(row=>{
          const key="select:"+row.name;
          const current=row.selected&&!stale;
          const measurement=measureRow(row);
          return <li key={row.name} className="vpn-row" data-current={current}>
            <button className="vpn-node" title={row.name} aria-pressed={current} aria-disabled={!row.eligible||stale||busy} aria-busy={pending===key} onClick={()=>selectNode(row)}>
              <span className="vpn-name">{row.name}</span><span className="vpn-ms" title={latencyTitles[measurement.source]} data-latency-source={measurement.source}>{pending===key?"…":latency(measurement.delay)}</span>
            </button>
            <ActionButton className="vpn-icon vpn-star vpn-row-star" aria-label={"Избранное: "+row.name} title={row.favorite?"Убрать из избранного":"Добавить в избранное"} aria-pressed={row.favorite} disabled={!favorites.available} aria-disabled={favorites.pending} onClick={()=>favorites.toggle(row.name)}><Icon name="star"/></ActionButton>
          </li>;
        })}
      </ul>{!list.rows.length&&<p role="status" className="vpn-empty">{favoritesOnly?"Нет избранных доступных серверов. Добавьте серверы в полном списке.":list.providers.some(p=>p.nodes.length)?"В этой подписке нет доступных серверов. Выберите другую подписку.":"Нет доступных серверов. Проверьте подписки и ручную группу в настройках."}</p>}</>}
    </ScrollRegion></div>
    {(error||Object.keys(outcomes).length>0||preference.error||favorites.error||favoritesMode.error)&&<aside className="vpn-notifications" aria-label="Уведомления">
      {error&&<div className="vpn-notice" role="alert"><strong>{state?"Данные устарели":"Не удалось получить состояние"}</strong><p>{error}</p><ActionButton variant="accent" className="vpn-detail-action" data-tag="E10" disabled={busy&&pending!=="read"} actionState={pending==="read"?"pending":undefined} onClick={()=>run({op:"read"})}>Обновить</ActionButton></div>}
      {Object.entries(outcomes).map(([op,result])=><OperationNotice key={op} op={op} result={result} dismiss={dismiss}>
        <strong>{op==="refreshSubscriptions"?"Подписки: "+result.items.filter(x=>x.status==="updated").length+" из "+result.items.length+" обновлено":op==="probe"?"Пинг серверов не завершён":"Переключение не подтверждено"}</strong>
        {(!result.ok||!result.readback)&&<p>{op==="refreshSubscriptions"?(result.items.length?result.items.filter(x=>x.status!=="updated").map(x=>list.providers.find(p=>p.id===x.id)?.name||x.id).join(", ")+" · обновление не подтверждено.":"Обновление подписок не подтверждено."):(messages[result.code]||messages.unavailable)}{!result.readback?" Состояние требует проверки.":""}</p>}
      </OperationNotice>)}
      {preference.error&&<div className="vpn-notice" role="status">Выбор подписки не сохранён или недоступен. <ActionButton variant="accent" disabled={preference.pending} onClick={reloadPreference}>Повторить</ActionButton></div>}
      {favoritesMode.error&&<div className="vpn-notice" role="status">Режим избранного не сохранён или недоступен. <ActionButton variant="accent" disabled={favoritesMode.pending} onClick={favoritesMode.reload}>Повторить</ActionButton></div>}
      {favorites.error&&<div className="vpn-notice" role="status">Избранное недоступно. <ActionButton variant="accent" disabled={favorites.pending} onClick={favorites.reload}>Повторить</ActionButton></div>}
    </aside>}
    </>}
  </main>;
}
