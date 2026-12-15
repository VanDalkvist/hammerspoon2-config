// PM2 presentation groups. Pure projection; no task, filesystem or PM2 calls.
// Extend this list with another service group or inject a dedicated projector.
const groups=[
 {id:"ferma",title:"Ferma",services:[["ferma-import","Import"],["ferma-enrich","Enrichment"],["ferma-publish","Publish"]]},
 {id:"telegram",title:"Telegram",services:[["telegram-mcp","Telegram MCP"],["telegram-headless","Headless"]]},
 {id:"data-pipes",title:"Data Pipes",services:[["data-pipes-wake","Wake clock"]]},
 {id:"brain",title:"Brain",services:[["gbrain-serve","GBrain"]]},
 {id:"backup",title:"Backup",services:[["varc-backup","GitHub → GitLab"]]},
 {id:"local-backup",title:"Local Backup",services:[["local-backup","Mac → iCloud"]]},
 {id:"maintenance",title:"Maintenance",services:[["pm2-logrotate","Logrotate"]]},
];
function wakeRow(label,receipt,now){
 const unknown="Collection / publication result unknown";
 if(!receipt||receipt.nextAt>now+390000)return {label,value:"Wake unknown",tone:"unknown",detail:unknown};
 const detail="Collect "+receipt.collect+" · Publish "+receipt.publish+" · "+unknown;
 if(now>receipt.nextAt+90000)return {label,value:"Wake stale",tone:"warning",detail};
 const next=new Date(receipt.nextAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
 const unconfirmed=receipt.collect!=="accepted"||receipt.publish!=="accepted";
 return {label,value:unconfirmed?"Wake unconfirmed":"Requests accepted",tone:unconfirmed?"warning":"unknown",detail:detail+" · Next "+next};
}
function serviceRow(name,label,processes,fresh,now){
 const p=processes.find(x=>x.name===name);
 if(name==="data-pipes-wake"&&fresh&&p?.status==="online")return wakeRow(label,p.wakeReceipt,now);
 const value=!fresh?"Unknown":!p?"Not installed":p.status==="online"?"Process online":p.status;
 const tone=!fresh||!p?"unknown":p.status==="online"?"normal":"warning";
 const detail=p&&fresh?(p.status!=="online"?"Restarts "+(p.restarts??"—"):"Availability unverified"):null;
 return {label,value,tone,detail};
}
function projectSections(processes,fresh,projectors={},definitions=groups,now=Date.now()){
 const used=new Set(),ids=new Set();
 const sections=definitions.map(g=>{
  if(ids.has(g.id))throw Error("Duplicate service group");
  ids.add(g.id);
  const names=g.services.map(([name])=>name);
  for(const name of names){if(used.has(name))throw Error("Duplicate service membership");used.add(name);}
  const members=processes.filter(p=>names.includes(p.name));
  const online=names.filter(name=>members.some(p=>p.name===name&&p.status==="online")).length;
  const own=projectors[g.id];
  const projected=typeof own==="function"?own(members,fresh):null;
  const rows=projected?projected.rows:g.services.map(([name,label])=>serviceRow(name,label,members,fresh,now));
  return {id:g.id,title:g.title,headingStatus:projected?.headingStatus??(fresh?online+"/"+names.length:"—"),headingTone:projected?.headingTone??(!fresh?"unknown":online===names.length?"normal":"warning"),...(projected?.expectedIdle?{expectedIdle:projected.expectedIdle}:{}),rows};
 });
 const unassigned=processes.filter(p=>!used.has(p.name));
 if(unassigned.length)sections.push({id:"other",title:"Other",headingStatus:String(unassigned.length),headingTone:"warning",rows:unassigned.map(p=>serviceRow(p.name,p.name,unassigned,fresh,now))});
 return sections;
}
// Aggregate only observed job outcomes and supervisor status.
function serviceState(processes,fresh,known,sections){
 const idle=new Set(sections.flatMap(s=>s.expectedIdle||[]));
 const rows=sections.flatMap(s=>s.rows||[]);
 const result=(label,tone,icon)=>({state:{label,tone},icon,idle});
 if(!fresh)return result(known?"Stale":"Unavailable","unknown","questionmark.circle");
 if(!processes.length)return result("Empty","unknown","minus.circle");
 if(processes.some(p=>p.status!=="online"&&!idle.has(p.name))||rows.some(r=>r.tone==="critical"||r.tone==="warning"||r.action?.attention===true))
  return result("Attention","warning","exclamationmark.triangle");
 if(rows.some(r=>r.tone==="unknown"))return result("Status unknown","unknown","questionmark.circle");
 return result("No alerts","normal","server.rack");
}
module.exports={groups,projectSections,serviceState};
