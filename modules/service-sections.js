// PM2 presentation groups. Pure projection; no task, filesystem or PM2 calls.
// Extend this list with another service group or inject a dedicated projector.
const groups=[
 {id:"telegram",title:"Telegram",services:[["telegram-mcp","Telegram MCP"],["telegram-headless","Headless"]]},
 {id:"data-pipes",title:"Data Pipes",services:[["data-pipes-wake","Wake clock"]]},
 {id:"brain",title:"Brain",services:[["gbrain-serve","GBrain"]]},
 {id:"backup",title:"Backup",services:[["varc-backup","GitHub → GitLab"]]},
 {id:"local-backup",title:"Local Backup",services:[["local-backup","Mac → iCloud"]]},
 {id:"maintenance",title:"Maintenance",services:[["pm2-logrotate","Logrotate"]]},
];
function serviceRow(name,label,processes,fresh){
 const p=processes.find(x=>x.name===name);
 const value=!fresh?"Unknown":!p?"Not installed":p.status==="online"?"Online":p.status;
 const tone=!fresh||!p?"unknown":p.status==="online"?"normal":"warning";
 const detail=p&&fresh?"PM2 "+p.status+" · Restarts "+(p.restarts??"—"):null;
 return {label,value,tone,detail,compactDetail:p&&fresh&&p.status!=="online"?"Restarts "+(p.restarts??"—"):""};
}
function projectSections(processes,fresh,projectors={},definitions=groups){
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
  const rows=projected?projected.rows:g.services.map(([name,label])=>serviceRow(name,label,members,fresh));
  return {id:g.id,title:g.title,headingStatus:projected?.headingStatus??(fresh?online+"/"+names.length:"—"),headingTone:projected?.headingTone??(!fresh?"unknown":online===names.length?"normal":"warning"),...(projected?.expectedIdle?{expectedIdle:projected.expectedIdle}:{}),...(projected?.note?{note:projected.note}:{}),rows};
 });
 const unassigned=processes.filter(p=>!used.has(p.name));
 if(unassigned.length)sections.push({id:"other",title:"Other",headingStatus:String(unassigned.length),headingTone:"warning",rows:unassigned.map(p=>serviceRow(p.name,p.name,unassigned,fresh))});
 return sections;
}
// Aggregate only observed job outcomes and supervisor status.
function serviceState(processes,fresh,known,sections){
 const expectedIdle=new Set(sections.flatMap(s=>s.expectedIdle||[]));
 const isIdle=p=>fresh&&p.status==="stopped"&&expectedIdle.has(p.name);
 const ready=fresh?processes.filter(p=>p.status==="online"||isIdle(p)).length:null;
 const rows=sections.flatMap(s=>s.rows||[]);
 const result=(label,tone,icon)=>({state:{label,tone},icon,isIdle,ready,total:fresh?processes.length:null});
 if(!fresh)return result(known?"Stale":"Unavailable","unknown","questionmark.circle");
 if(!processes.length)return result("Empty","unknown","minus.circle");
 if(ready!==processes.length||rows.some(r=>r.tone==="critical"||r.tone==="warning"||r.action?.attention===true))
  return result("Attention","warning","exclamationmark.triangle");
 if(rows.some(r=>r.tone==="unknown"))return result("Status unknown","unknown","questionmark.circle");
 return result("No alerts","normal","server.rack");
}
module.exports={groups,projectSections,serviceState};
