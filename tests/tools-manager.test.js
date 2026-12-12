const test=require("node:test");
const assert=require("node:assert/strict");
const {createLayout,localPreferences,createManagerHandler,ORDER_KEY}=require("../modules/tools-manager/layout.js");
const {startManager}=require("../modules/tools-manager/index.js");
const catalog=["vpn","pm2","brave","ssd","ram"];
const labels=Object.fromEntries(catalog.map(id=>[id,id.toUpperCase()]));
function fixture(value){
  const store=new Map(value===undefined?[]:[[ORDER_KEY,value]]);
  return {store:{get:key=>store.get(key),set:(key,val)=>store.set(key,[...val])},value:()=>store.get(ORDER_KEY)};
}
function allocate(store,active=catalog){
  const calls=[],reports=[];
  const layout=createLayout({catalog,active,store,createItem:id=>{const item={id,destroy(){calls.push("destroy:"+id)}};calls.push(id);return item;},report:code=>reports.push(code)});
  return {layout,calls,reports};
}
test("creation order reverses the persisted left-to-right order",()=>{
  const desired=["ram","vpn","brave","pm2","ssd"],f=fixture(desired),{layout,calls}=allocate(f.store);
  assert.deepEqual(calls,[...desired].reverse());
  assert.deepEqual(layout.order,desired);
  assert.equal(layout.items.get("ram").id,"ram");
  assert.deepEqual(f.value(),desired);
});
test("disabled tools are omitted without erasing saved identities",()=>{
  const desired=["ssd","vpn","ram","pm2","brave"],f=fixture(desired),{layout,calls}=allocate(f.store,["ssd","ram","brave"]);
  assert.deepEqual(layout.order,["ssd","ram","brave"]);
  assert.deepEqual(calls,["brave","ram","ssd"]);
  assert.deepEqual(f.value(),desired);
});
test("bad preference preserves stored value and ordinary startup",()=>{
  const f=fixture(["ram","ram"]),{layout,calls,reports}=allocate(f.store);
  assert.deepEqual(calls,[...catalog].reverse());assert.deepEqual(layout.order,catalog);
  assert.deepEqual(reports,["invalid_preference"]);assert.deepEqual(f.value(),["ram","ram"]);
});
test("failed item creation is excluded from successful allocation",()=>{
  const f=fixture(),reports=[];
  const layout=createLayout({catalog,active:catalog,store:f.store,createItem:id=>{if(id==="vpn")throw Error("native");return {id};},report:(code,id)=>reports.push([code,id])});
  assert.equal(layout.items.has("vpn"),false);assert.deepEqual(layout.order,["pm2","brave","ssd","ram"]);
  assert.deepEqual(reports,[["item_unavailable","vpn"]]);
});
function commands(f,{boot=catalog,scheduleReload=()=>{}}={}){
  const preferences=localPreferences({catalog,active:catalog,store:f.store});
  const handle=createManagerHandler({preferences,bootOrder:boot,labels,scheduleReload});
  return value=>JSON.parse(handle(JSON.stringify(value)));
}
test("apply commits preference before requesting exactly one reload",()=>{
  const f=fixture(),desired=[...catalog].reverse(),calls=[];
  const send=commands(f,{scheduleReload:()=>calls.push(f.value())});
  assert.deepEqual(send({op:"read"}).order,catalog);
  assert.equal(send({op:"apply",order:desired}).scheduled,true);
  assert.deepEqual(f.value(),desired);assert.deepEqual(calls,[desired]);
  assert.equal(send({op:"apply",order:desired}).code,"reload_pending");
  assert.deepEqual(send({op:"read"}).bootOrder,catalog);assert.equal(send({op:"read"}).pending,true);
});
test("invalid and unconfirmed writes cannot request reload",()=>{
  const f=fixture(catalog);let calls=0;f.store.set=()=>{};
  const send=commands(f,{scheduleReload:()=>calls++});
  for(const payload of [{op:"reload"},{op:"apply",order:["ram"]},{op:"apply",order:catalog,path:"anything"}])assert.equal(send(payload).ok,false);
  assert.equal(send({op:"apply",order:[...catalog].reverse()}).code,"unconfirmed");assert.equal(calls,0);
});
test("saved order survives reload scheduling failure and can retry",()=>{
  const f=fixture(),desired=[...catalog].reverse();let calls=0;
  const send=commands(f,{scheduleReload:()=>{calls++;if(calls===1)throw Error("timer");}});
  const first=send({op:"apply",order:desired});
  assert.equal(first.code,"reload_unavailable");assert.equal(first.saved,true);assert.deepEqual(f.value(),desired);
  assert.equal(send({op:"apply",order:desired}).scheduled,true);assert.equal(calls,2);
});
test("unchanged startup order requires no reload",()=>{
  const f=fixture();let calls=0;const send=commands(f,{scheduleReload:()=>calls++});
  assert.equal(send({op:"apply",order:catalog}).scheduled,false);assert.equal(calls,0);
});
test("native manager requires live session and explicit apply",()=>{
  const f=fixture(),desired=[...catalog].reverse(),timers=[],views=[],items=[];let reloads=0;
  const hs={fs:{homeDirectory:()=>"/fixture",read:()=>"<!doctype html><!-- tools-manager:1 --><html></html>"},menubar:{create(){const item={setIcon(icon){this.icon=icon},setTooltip(){},setClickCallback(fn){this.click=fn},destroy(){},popUpMenu(){}};items.push(item);return item;}},mouse:{getCurrentScreen:()=>({frame:{x:0,y:0,w:1440,h:900}}),absolutePosition:()=>({x:900,y:0})},ui:{webview(){const v={onMessage(key,fn){this.handle=fn},loadHTML(html){this.html=html},destroy(){}};views.push(v);return v;},window(){const w={titled(){return w},windowTitle(){return w},closable(){return w},miniaturizable(){return w},allowResize(){return w},level(){return w},webview(){return w},onHide(fn){w.hide=fn;return w},show(){return w},destroy(){}};return w;}},timer:{doAfter(delay,fn){timers.push(fn);return {stop(){}}}},reload(){reloads++}};
  const preferences=localPreferences({catalog,active:catalog,store:f.store});
  const item=hs.menubar.create(false);
  const image={template:false},symbols=[],Image={fromSymbol(name){symbols.push(name);return image;}};
  const host=startManager(hs,{item,preferences,bootOrder:catalog,labels,report:()=>{},Image});
  assert.deepEqual(symbols,["gearshape"]);assert.equal(item.icon,image);assert.equal(image.template,true);assert.equal(item.title,"");
  assert.equal(items.length,1);items[0].click();assert.equal(views.length,1);
  const old=views[0],send=(v,p)=>JSON.parse(v.handle(JSON.stringify(p)));
  assert.deepEqual(send(old,{op:"read"}).order,catalog);assert.equal(timers.length,0);
  host.close();assert.equal(send(old,{op:"apply",order:desired}).code,"session_closed");assert.equal(timers.length,0);
  items[0].click();const current=views[1];assert.equal(send(current,{op:"apply",order:desired}).scheduled,true);
  assert.deepEqual(f.value(),desired);assert.equal(reloads,0);assert.equal(timers.length,1);
  timers[0]();assert.equal(reloads,1);
});
