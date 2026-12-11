import React,{useRef,useState} from "react";
import {ActionButton} from "@vanya/ui";

const actions=[
  {op:"copyStart",label:"Скопировать команду запуска",success:"Команда запуска скопирована"},
  {op:"copyStop",label:"Скопировать команду остановки",success:"Команда остановки скопирована"},
  {op:"openConfig",label:"Открыть конфиг Mihomo ↗",success:"Запрос на открытие отправлен"}
];
export function DaemonSettings({controller}){
  const [result,setResult]=useState(null);
  const locked=useRef(false);
  async function run(action){
    if(locked.current)return;
    locked.current=true;setResult({op:action.op,state:"pending",label:"Выполняется"});
    try{
      const status=await controller.settings(action.op);
      const ok=action.op==="openConfig"?status==="opened":status==="copied";
      setResult({op:action.op,state:ok?"success":"error",label:ok?action.success:status==="missing"?"Файл конфигурации не найден":"Действие недоступно"});
    }catch{setResult({op:action.op,state:"error",label:"Действие недоступно"});}
    finally{locked.current=false;}
  }
  return <section className="vpn-detail" aria-label="Демон Mihomo">
    <h2>Mihomo</h2>
    <div className="vpn-daemon-actions">{actions.map(action=><ActionButton key={action.op} variant="accent" disabled={result?.state==="pending"&&result.op!==action.op} actionState={result?.op===action.op?result.state:undefined} statusLabel={result?.op===action.op?result.label:undefined} onClick={()=>run(action)}>{action.label}</ActionButton>)}</div>
    <p>Команды копируются для терминала. Конфиг открывается в системном приложении.</p>
    {result&&result.state!=="pending"&&<p aria-hidden="true">{result.label}</p>}
  </section>;
}
