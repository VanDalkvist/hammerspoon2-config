import React,{useEffect,useRef,useState} from "react";
import {ActionButton} from "@vanya/ui";
const errors={empty:"Добавь мысль или ссылку.",too_long:"До 4096 символов на сообщение.",secret:"Похоже на секрет. Отправка остановлена.",invalid_input:"Проверь текст.",already_dispatched:"Запрос уже отправлен.",session_closed:"Окно закрыто."};
export function SelfCapturePanel({send}){
 const [context,setContext]=useState(null),[note,setNote]=useState(""),[phase,setPhase]=useState("loading"),[error,setError]=useState("");
 const input=useRef(null),locked=useRef(false),uiFailure=useRef("none");
 const [copyState,setCopyState]=useState(""),[report,setReport]=useState("");
 const reportRef=useRef(null);
 async function request(q){const r=JSON.parse(await send(q));if(!r||typeof r.ok!=="boolean")throw Error("bridge");return r;}
 useEffect(()=>{
  let live=true;
  request({op:"read"}).then(r=>{if(!live)return;if(!r.ok||typeof r.selection!=="string"||typeof r.url!=="string"||typeof r.warning!=="string"||r.phase!=="ready")throw Error("bridge");setContext(r);setPhase("ready");}).catch(()=>{if(live){uiFailure.current="read_failed";setError("Связь с Hammerspoon недоступна.");setPhase("unconfirmed");}});
  return ()=>{live=false;};
 },[]);
 useEffect(()=>{if(phase==="ready")input.current?.focus();},[phase]);
 const close=()=>{request({op:"close"}).catch(()=>{uiFailure.current="close_failed";setError("Закрой окно вручную.");});};
 async function copyLogs(){
  const reason=uiFailure.current==="none"&&phase==="unconfirmed"?"host_unconfirmed":uiFailure.current;
  try{const r=await request({op:"copyLogs",ui:reason});if(!r.ok||typeof r.copied!=="boolean")throw Error("bridge");if(r.copied){setCopyState("Скопировано");setReport("");return;}if(typeof r.report!=="string")throw Error("bridge");setReport(r.report);setCopyState("Выдели и скопируй отчёт");}
  catch{setReport(JSON.stringify({component:"self-capture-ui",phase,reason,hostLog:"unavailable; see Hammerspoon console [Self]"},null,2));setCopyState("Связь недоступна · скопируй отчёт");}
 }
 useEffect(()=>{if(report){reportRef.current?.focus();reportRef.current?.select();}},[report]);
 useEffect(()=>{
  if(phase!=="pending")return;
  let live=true,inFlight=false;
  const tick=async()=>{
   if(inFlight)return;inFlight=true;
   try{const r=await request({op:"status"});if(!live)return;if(!r.ok||!["pending","sent","submitted","unconfirmed"].includes(r.phase))throw Error("bridge");setPhase(r.phase);}
   catch{if(live){uiFailure.current="status_failed";setError("Отправка не подтверждена. Проверь Self перед повтором.");setPhase("unconfirmed");}}
   finally{inFlight=false;}
  };
  const id=setInterval(tick,250);tick();
  return ()=>{live=false;clearInterval(id);};
 },[phase]);
 useEffect(()=>{if(phase==="sent"||phase==="submitted"){const id=setTimeout(close,450);return ()=>clearTimeout(id);}},[phase]);
 const text=[note.trim(),context?.selection.trim(),context?.url].filter(Boolean).join("\n\n");
 const tooLong=text.length>4096,canSend=phase==="ready"&&!!text&&!tooLong;
 async function submit(){
  if(!canSend||locked.current)return;locked.current=true;setError("");setPhase("submitting");
  try{
   const r=await request({op:"submit",note});
   if(!r.ok){uiFailure.current="validation_failed";if(["empty","too_long","secret","invalid_input"].includes(r.code)){locked.current=false;setPhase("ready");setError(errors[r.code]);}else{setPhase("unconfirmed");setError(errors[r.code]||"Отправка не подтверждена.");}return;}
   if(!["pending","sent","submitted","unconfirmed"].includes(r.phase))throw Error("bridge");
   setPhase(r.phase);
  }catch{uiFailure.current="submit_failed";setPhase("unconfirmed");setError("Отправка не подтверждена. Проверь Self перед повтором.");}
 }
 function key(event){
  if(event.key==="Escape"){event.preventDefault();close();}
  if(event.key==="Enter"&&event.metaKey&&!event.nativeEvent.isComposing){event.preventDefault();submit();}
 }
 const finished=phase==="sent"||phase==="submitted",working=phase==="submitting"||phase==="pending";
 const status=error|| (tooLong?"До 4096 символов на сообщение.":phase==="unconfirmed"?"Отправка не подтверждена. Проверь Self перед повтором.":context?.warning||"");
 return <main className="self-shell" onKeyDown={key} data-tag="Z10">
  <textarea className="self-note" aria-label="Мысль" placeholder={context?.selection||context?.url?"Добавить мысль…":"О чём думаешь?"} ref={input} value={note} onChange={e=>setNote(e.target.value)} readOnly={phase!=="ready"} maxLength={4096} data-tag="E10"/>
  {(context?.selection||context?.url)&&<section className="self-context" aria-label="Захваченный контекст" data-tag="Z11">
   {context.selection&&<div className="self-quote">{context.selection}</div>}
   {context.url&&<div className="self-url"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M5.2 11.6l-1 1a2.5 2.5 0 01-3.5-3.5l3-3a2.5 2.5 0 013.5 0M10.8 4.4l1-1a2.5 2.5 0 013.5 3.5l-3 3a2.5 2.5 0 01-3.5 0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.25"/></svg><span>{context.url}</span></div>}
  </section>}
  <footer className="self-footer" data-tag="Z12">
   {status&&<p className="self-status" role="status">{status}</p>}
   {report&&<textarea ref={reportRef} className="self-note" aria-label="Диагностический отчёт" readOnly value={report}/>}
   {(phase==="unconfirmed"||!!error||working)&&<div className="self-actions"><ActionButton size="sm" onClick={copyLogs} data-tag="E13">Скопировать логи</ActionButton>{copyState&&<span className="self-status" role="status">{copyState}</span>}</div>}
   <div className="self-actions">
    <ActionButton size="md" onClick={close} data-tag="E11">{phase==="unconfirmed"||finished?"Закрыть":"Отмена"}</ActionButton>
    <div className="self-submit">
     <span className="self-shortcut" aria-hidden="true">⌘ ↵</span>
     <ActionButton size="md" variant="prominent" disabled={!canSend&&!working&&!finished} actionState={working?"pending":finished?"success":"idle"} onClick={submit} data-tag="E12">{phase==="sent"?"Отправлено":phase==="submitted"?"Принято":"Отправить"}</ActionButton>
    </div>
   </div>
  </footer>
 </main>;
}
