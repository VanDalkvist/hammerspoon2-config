import React,{useLayoutEffect,useRef,useState} from "react";
import {ActionButton,ScrollRegion} from "@vanya/ui";
import {useMarkup} from "@vanya/ui/markup/react";
import {moveBy,moveOrder} from "./order.js";
import {useToolsOrder} from "./useToolsOrder.js";
const address={vpn:"E10.1",pm2:"E10.2",brave:"E10.3",ssd:"E10.4",ram:"E10.5",manager:"E10.6"};
const errors={
  invalid_preference:"Сохранённый порядок повреждён. Настройки не изменены.",
  storage_unavailable:"Хранилище настроек недоступно.",
  unconfirmed:"Сохранение порядка не подтверждено.",
  reload_unavailable:"Порядок сохранён. Reload не запущен — повтори применение.",
  reload_pending:"Перезагрузка уже запрошена.",
  bridge_unavailable:"Связь с Hammerspoon недоступна.",
  invalid_response:"Получен некорректный ответ Hammerspoon.",
  invalid_order:"Список инструментов изменился. Открой окно заново.",
  session_closed:"Окно закрыто. Открой его заново."
};
function Grip(){return <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3.5h.01M10 3.5h.01M6 8h.01M10 8h.01M6 12.5h.01M10 12.5h.01" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none"/></svg>;}
export function ToolsPanel({controller}){
  const [root,setRoot]=useState(null),[markup,setMarkup]=useState(false);
  useMarkup({root,scope:"tools-manager",mode:markup?"addresses":"off"});
  // Review markup is opt-in via the keyboard, without taking space from the tool list.
  function toggleMarkup(event){if(event.metaKey&&event.shiftKey&&event.code==="KeyM"){event.preventDefault();setMarkup(x=>!x);}}
  const {state,reorder,apply,dirty}=useToolsOrder(controller);
  const {phase,order,labels,pending,error}=state;
  const dragRef=useRef(null),handles=useRef(new Map()),focusAfter=useRef(null);
  const [dragging,setDragging]=useState(null),[target,setTarget]=useState(null);
  useLayoutEffect(()=>{if(focusAfter.current){handles.current.get(focusAfter.current)?.focus();focusAfter.current=null;}},[order]);
  function finish(){dragRef.current=null;setDragging(null);setTarget(null);}
  function begin(event,id){
    if(pending){event.preventDefault();return;}
    dragRef.current=id;event.dataTransfer.effectAllowed="move";
    event.dataTransfer.setData("text/plain",id);setDragging(id);
  }
  function over(event,id){
    if(pending||!dragRef.current)return;
    event.preventDefault();event.dataTransfer.dropEffect="move";setTarget(id);
  }
  function drop(event,id){
    if(!dragRef.current)return;
    event.preventDefault();const from=dragRef.current;
    if(!pending)reorder(current=>moveOrder(current,from,id));
    finish();
  }
  function keyboard(event,id){
    if(pending||!["ArrowUp","ArrowDown"].includes(event.key))return;
    event.preventDefault();focusAfter.current=id;
    reorder(current=>moveBy(current,id,event.key==="ArrowUp"?-1:1));
  }
  const status=phase==="ready"&&error&&!pending?(errors[error]||"Не удалось применить порядок."):null;
  return <main className="tools-shell" ref={setRoot} data-tag="Z01" onKeyDown={toggleMarkup}>
    <ScrollRegion label="Инструменты" className="tools-list-region" data-tag="Z02">
      {phase==="loading"?<p className="tools-message" role="status">Загрузка…</p>:phase==="error"?<p className="tools-message" role="alert">{errors[error]||"Не удалось прочитать порядок."}</p>:order.length===0?<p className="tools-message">Нет доступных инструментов</p>:<ol className="tools-list" onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setTarget(null);}}>
        {order.map((id,index)=><li className="tools-row" key={id}
          data-dragging={dragging===id}
          data-insert={target===id&&dragging!==id?(order.indexOf(dragging)<index?"after":"before"):undefined}
          onDragOver={event=>over(event,id)} onDrop={event=>drop(event,id)}>
          <ActionButton className="tools-grip" size="md" title="Перетащи или используй стрелки" aria-label={"Переместить "+labels[id]}
            disabled={pending} draggable={!pending} onDragStart={event=>begin(event,id)} onDragEnd={finish}
            onKeyDown={event=>keyboard(event,id)} ref={node=>{if(node)handles.current.set(id,node);else handles.current.delete(id);}} data-tag={address[id]}>
            <Grip/>
          </ActionButton>
          <span className="tools-label">{id==="manager"&&<span aria-hidden="true" className="tools-gear">⚙ </span>}{labels[id]}</span>
        </li>)}
      </ol>}
    </ScrollRegion>
    <footer className="tools-footer" data-tag="Z03">
      {status&&<div className="tools-status" role="alert">{status}</div>}
      <ActionButton size="md" variant="prominent" className="tools-apply" disabled={!dirty||pending||phase!=="ready"} actionState={pending?"pending":"idle"} statusLabel={pending?(state.reloadScheduled?"Перезагрузка":"Сохранение"):undefined} title="Применить порядок и перезагрузить Hammerspoon. Временная история буфера обмена очистится." onClick={apply} data-tag="E03">Применить</ActionButton>
    </footer>
  </main>;
}
