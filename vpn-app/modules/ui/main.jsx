import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {ActionButton,Badge,SearchField,Divider,useTheme} from "@vanya/ui";
import {createBridge} from "./bridge.js";
import "./style.css";

const modes=[["rule","Rule"],["global","Global"],["direct","Direct"]];
const messages={
  unavailable:"Нет связи с контроллером. Обновите состояние.",
  stale:"Состояние изменилось. Обновите список перед действием.",
  unconfirmed:"Результат переключения неизвестен. Обновите состояние.",
  busy:"Предыдущий запрос ещё выполняется. Обновите состояние.",
  invalid:"Команда недоступна."
};

export function VpnPanel({controller}) {
  useTheme();
  const [state,setState]=useState(null),[query,setQuery]=useState("");
  const [pending,setPending]=useState(""),[error,setError]=useState("");
  const locked=useRef(false);
  async function run(command,key) {
    if(locked.current)return;
    locked.current=true;setPending(key);setError("");
    try {
      const result=await controller.request(command);
      if(result?.ok && result.state) {setState(result.state);}
      else setError(messages[result?.code]||messages.unavailable);
    } catch {setError(messages.unavailable);}
    finally {locked.current=false;setPending("");}
  }
  useEffect(()=>{void run({op:"read"},"read");},[]);
  const group=state?.group;
  const candidates=group?.candidates.filter(n=>n.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))||[];
  const disabled=Boolean(!state||error);
  return <main className="min-w-0 p-4 text-ink">
    <header className="flex items-center justify-between gap-2">
      <h1 className="text-xl font-semibold">VPN</h1>
      <ActionButton size="md" actionState={pending==="read"?"pending":"idle"} aria-disabled={Boolean(pending&&pending!=="read")} onClick={()=>run({op:"read"},"read")}>Обновить</ActionButton>
    </header>
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <Badge size="sm" label={error?"Требуется обновление":state?"Контроллер доступен":"Подключение"} tone={error?"warning":state?"success":"pending"}/>
      {state?.tunEnabled!==null&&state?.tunEnabled!==undefined&&<span className="text-meta text-ink-soft">TUN: {state.tunEnabled?"вкл.":"выкл."}</span>}
    </div>
    {error&&<p role="alert" className="mt-2 text-sm text-ink-soft">{error}</p>}
    <Divider orientation="horizontal"/>
    <section aria-label="Режим маршрутизации">
      <h2 className="text-sm font-medium">Режим</h2>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Режим">
        {modes.map(([mode,label])=><ActionButton key={mode} size="md" variant={state?.mode===mode?"accent":"text"} aria-pressed={state?.mode===mode} disabled={disabled} aria-disabled={Boolean(pending&&pending!=="mode:"+mode)}
          actionState={pending==="mode:"+mode?"pending":"idle"}
          onClick={()=>run({op:"mode",mode,expectedMode:state.mode},"mode:"+mode)}>{label}</ActionButton>)}
      </div>
      {state?.mode==="direct"&&<p className="mt-2 text-sm text-ink-soft">Прямая маршрутизация. TUN сохраняет текущее состояние.</p>}
    </section>
    <Divider orientation="horizontal"/>
    <section aria-label="Выбор прокси">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">Серверы</h2>
        {group&&<span className="text-meta text-ink-soft break-all">{group.name} · {group.candidates.length}</span>}
      </div>
      {group?.selected&&<p className="mt-1 text-sm break-words">{error?"Последний подтверждённый выбор:":"Выбран:"} <strong>{group.selected}</strong></p>}
      {state?.groupUnavailable&&<p className="mt-2 text-sm text-ink-soft">Группа недоступна. Можно сменить режим или обновить состояние.</p>}
      {!state&&!error&&<p role="status" className="mt-2 text-sm text-ink-soft">Получаем список…</p>}
      {group&&<>
        <div className="my-3"><SearchField density="toolbar" value={query} onValueChange={setQuery} label="Поиск сервера" placeholder="Поиск сервера"/></div>
        {!group.selectable&&<p className="text-sm text-ink-soft">Ручной выбор в этой группе сейчас недоступен.</p>}
        <ul className="divide-y divide-border" aria-label="Список серверов">
          {candidates.map(name=><li key={name} className="py-2">
            <ActionButton size="md" className="w-full justify-between h-auto! min-h-8 whitespace-normal text-left" variant={name===group.selected?"accent":"text"}
              aria-pressed={name===group.selected} disabled={disabled||!group.selectable} aria-disabled={Boolean(pending&&pending!=="select:"+name)}
              actionState={pending==="select:"+name?"pending":"idle"}
              onClick={()=>run({op:"select",name,group:group.name,expectedMode:state.mode},"select:"+name)}>
              <span className="min-w-0 break-all">{name}</span>{name===group.selected&&<span aria-hidden="true">✓</span>}
            </ActionButton>
          </li>)}
        </ul>
        {!candidates.length&&<p className="text-sm text-ink-soft">Нет подходящих серверов.</p>}
      </>}
      {state?.mode==="direct"&&<p className="mt-2 text-sm text-ink-soft">Выберите Rule или Global для списка серверов.</p>}
    </section>
  </main>;
}

const root=document.getElementById("root");
createRoot(root).render(<VpnPanel controller={createBridge(window)}/>);
