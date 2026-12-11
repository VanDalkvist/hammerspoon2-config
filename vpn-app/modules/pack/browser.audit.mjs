// Review-only browser probe of the shipped HTML + helper. All data synthetic.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const {chromium}=await import(pathToFileURL(join(process.env.VPN_AUDIT_TOOLS,'node_modules/playwright/index.mjs')).href);
const exec=promisify(execFile), home=await mkdtemp(join(tmpdir(),'vpn-browser-audit-'));
const cli=fileURLToPath(new URL('../../dist/vpn-helper.mjs',import.meta.url));
const html=new URL('../../dist/panel.html',import.meta.url).href;
const names=['🇩🇪 Germany','🇳🇱 Netherlands','🇳🇱 Netherlands #2','🇱🇻 Latvia','🇫🇮 Finland','🇸🇪 Sweden','🇪🇪 Estonia','🇪🇺 Demo EU #4','🇵🇱 Poland','🇫🇷 France','🇬🇧 United Kingdom','🇺🇸 United States','🇨🇦 Canada','🇯🇵 Japan','🇸🇬 Singapore','🇦🇺 Australia'];
const other=['🇨🇭 Switzerland','🇳🇴 Norway'];
const aiOnly='AI-only — long independent subscription node '+ '日本語'.repeat(18);
let selected=names[7], ai=names[4], general='DIRECT', aiGate='REJECT', missing=false, mode='rule', empty=false, offline=false, failWrite=false, failProbe=false;
const writes=[], commands=[], errors=[], nativeActions=[];
const selector=(now,all)=>({type:'Selector',now,all});
const node=(name,i)=>({name,type:'Vless',history:[{delay:i===0?0:100+i*43}]});
const server=createServer(async(req,res)=>{
  const path=decodeURIComponent(req.url.split('?')[0]);
  let body='';for await(const chunk of req)body+=chunk;
  if(req.headers.authorization!=='Bearer synthetic-fixture'){res.writeHead(401).end();return}
  if(offline){res.writeHead(503).end();return}
  if(req.method==='PUT'){
    const name=JSON.parse(body).name;writes.push({path,name});
    if(failWrite){res.writeHead(503).end();return}
    if(path==='/proxies/PROXY')selected=name;
    else if(path==='/proxies/AI-NODES')ai=name;
    else if(path==='/proxies/GENERAL-GATE')general=name;
    else if(path==='/proxies/AI-GATE')aiGate=name;
    else{res.writeHead(400).end();return}
    res.writeHead(204).end();return;
  }
  if(path==='/group/PROXY/delay'&&failProbe){res.writeHead(503).end();return}
  const all=empty?[]:[...names,...other];
  const values={'/configs':{mode,tun:{enable:true}},
    '/proxies':{proxies:{PROXY:selector(empty?null:selected,all),...(!missing&&!empty?{'GENERAL-GATE':selector(general,['PROXY','DIRECT']),'AI-GATE':selector(aiGate,['AI-NODES','REJECT']),'AI-NODES':selector(ai,[...names,aiOnly,'DIRECT'])}:{})}},
    '/providers/proxies':{providers:empty?{}:{demo:{name:'Demo subscription',vehicleType:'HTTP',proxies:[...names,aiOnly].map(node)},other:{name:'Second subscription',vehicleType:'HTTP',proxies:other.map(node)}}},
    '/group/PROXY/delay':Object.fromEntries(all.map((n,i)=>[n,80+i*20]))};
  if(!Object.hasOwn(values,path)){res.writeHead(404).end();return}
  res.setHeader('content-type','application/json');res.end(JSON.stringify(values[path]));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;
try{
  await mkdir(join(home,'Projects'));
  await writeFile(join(home,'Projects','.env'), 'MIHOMO_API_URL=http://127.0.0.1:'+server.address().port+'\nMIHOMO_API_SECRET=synthetic-fixture\n',{mode:0o600});
  const {createRequire}=await import('node:module');
  const require=createRequire(join(process.env.VPN_AUDIT_TOOLS,'package.json'));
  const serverless=(await import(pathToFileURL(require.resolve('@sparticuz/chromium')).href)).default;
  console.log('AUDIT_BROWSER_UNPACK_START');
  const executablePath=await serverless.executablePath();
  console.log('AUDIT_BROWSER_UNPACK_DONE');
  browser=await chromium.launch({headless:true,executablePath,args:serverless.args});
  console.log('AUDIT_BROWSER '+browser.version());
  const page=await browser.newPage({viewport:{width:370,height:540},deviceScaleFactor:1,colorScheme:'light'});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  await page.exposeBinding('auditRequest',async(_source,raw)=>{
    const {id,command}=JSON.parse(raw);commands.push(command);
    const {stdout}=await exec(process.execPath,[cli,JSON.stringify(command)],{env:{...process.env,HOME:home,MIHOMO_API_URL:'http://127.0.0.1:'+server.address().port,MIHOMO_API_SECRET:'synthetic-fixture',MIHOMO_PROXY_GROUP:'PROXY'},timeout:15000});
    return {id,result:JSON.parse(stdout)};
  });
  await page.exposeBinding('auditSettings',(_source,raw)=>{const {op}=JSON.parse(raw);nativeActions.push(op);return op==='openConfig'?'opened':'copied';});
  await page.addInitScript(()=>{try{localStorage.setItem('vanya_theme','dark');}catch{}window.__auditCompleted=0;window.webkit={messageHandlers:{vpnRequest:{postMessage(raw){
    window.auditRequest(raw).then(({id,result})=>{window.__vpnDeliver(id,result);window.__auditCompleted++;});return Promise.resolve('accepted');
  }},vpnSettings:{postMessage(raw){return window.auditSettings(raw);}}}}});
  const shot=async(name)=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(100);
    const geometry=await page.evaluate(()=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}};
      const rows=[...document.querySelectorAll('ul li button')];
      const first=rows[0]; const summary=document.querySelector('summary'); const main=document.querySelector('main');
      const region=document.querySelector('.vpn-list');
      const clip=region?.getBoundingClientRect();
      const top=clip?Math.max(0,clip.top+region.clientTop):0, bottom=clip?Math.min(innerHeight,clip.top+region.clientTop+region.clientHeight):innerHeight;
      return {viewport:[innerWidth,innerHeight],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],toolbar:rect(document.querySelector('header')),firstRow:first?rect(first):null,listViewport:clip?{top,bottom}:null,visibleRows:rows.filter(e=>{const r=e.getBoundingClientRect();return r.top>=top&&r.bottom<=bottom}).length,totalRows:rows.length,summary:summary?rect(summary):null,bodyFont:getComputedStyle(document.body).fontFamily,bodyColor:getComputedStyle(document.body).color,bodyBg:getComputedStyle(document.body).backgroundColor,buttons:[...document.querySelectorAll('button')].slice(0,6).map(e=>({label:e.getAttribute('aria-label')||e.innerText,rect:rect(e),disabled:e.disabled,pressed:e.getAttribute('aria-pressed')})),text:main?.innerText.slice(0,1200)};
    });
    assert.equal(geometry.scroll[0],geometry.viewport[0],'horizontal overflow in '+name);
    assert.ok(geometry.toolbar.h<=48,'toolbar height exceeds 48px');
    if(geometry.listViewport)assert.ok(geometry.listViewport.top>=geometry.toolbar.y+geometry.toolbar.h,'scroll region must start below toolbar');
    if(name==='04-ai-selection'){assert.ok(geometry.firstRow.y<geometry.listViewport.top,'fixture must scroll and clip first row');assert.ok(geometry.visibleRows<geometry.totalRows,'clipped rows must not count as visible');}
    if(['01-normal-light','05-missing-gates','09-narrow'].includes(name)){assert.ok(geometry.firstRow.y<=55,'first server must start by 55px');assert.ok(geometry.visibleRows>=(name==='09-narrow'?12:14),'server density budget');}
    const data=await page.screenshot({type:'jpeg',quality:68,animations:'disabled'});
    const b64=data.toString('base64'),chunks=b64.match(/.{1,640}/g);
    console.log('AUDIT_GEOMETRY '+name+' '+JSON.stringify(geometry));
    console.log('AUDIT_SHA '+name+' '+createHash('sha256').update(data).digest('hex')+' '+data.length);
    for(let i=0;i<chunks.length;i++)console.log('AUDIT_SHOT '+name+' '+(i+1)+'/'+chunks.length+' '+chunks[i]);
  };
  const button=(name)=>page.getByRole('button',{name,exact:true});
  const completed=()=>page.evaluate(()=>window.__auditCompleted);
  const awaitResponse=async n=>{await page.waitForFunction(n=>window.__auditCompleted>n,n);await page.waitForFunction(()=>!document.querySelector('button[aria-busy="true"]'));};
  const refresh=async()=>{await button('Настройки').click();const n=await completed();await button('Обновить').click();await awaitResponse(n);await button('Назад').click();};
  const open=async()=>{await page.goto(html);await page.locator('main header').waitFor();await awaitResponse(0);};
  const choose=async name=>{const n=await completed();await page.locator('ul button').filter({hasText:name}).first().click();await awaitResponse(n);};
  const toggle=async name=>{const n=await completed();await button(name).click();await awaitResponse(n);};
  await open();await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');await page.getByRole('button',{name:/Demo EU/}).waitFor();assert.equal(await page.locator('[data-selected-flag="general"]').textContent(),'🇪🇺');assert.equal(await page.locator('[data-provider-count]').textContent(),'16');await shot('01-normal-light');
  const start=writes.length;
  await button('Поиск').click();await page.getByRole('searchbox').fill('Finland');await page.getByRole('button',{name:/Finland/}).waitFor();await shot('02-search');
  await choose('Finland');assert.equal(await page.locator('[data-selected-flag="general"]').textContent(),'🇫🇮');assert.equal(selected,names[4]);assert.deepEqual(writes.slice(start),[{path:'/proxies/PROXY',name:names[4]}]);assert.equal(general,'DIRECT');assert.equal(aiGate,'REJECT');
  await page.keyboard.press('Escape');assert.equal(await button('Поиск').evaluate(el=>el===document.activeElement),true);
  await toggle('Обычный VPN: маршрут');assert.equal(general,'PROXY');assert.equal(aiGate,'REJECT');
  await toggle('AI VPN: маршрут');assert.equal(aiGate,'AI-NODES');assert.equal(general,'PROXY');
  await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');await shot('03-enabled-dark');
  await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
  const beforeAi=writes.length, beforeScope=commands.length;
  await button('AI-серверы').click();await page.getByRole('button',{name:/AI-only/}).waitFor();
  assert.equal(commands.length,beforeScope);assert.equal(await page.locator('[data-selected-flag="ai"]').textContent(),'🇫🇮');assert.equal(await page.locator('[data-selected-flag="general"]').count(),0);assert.equal(await button('Пинг').isDisabled(),true);
  assert.equal(await page.locator('ul button .vpn-ms').filter({hasText:/мс/}).count(),0);
  await choose('AI-only');assert.equal(await page.locator('[data-selected-flag]').count(),0);assert.equal(ai,aiOnly);assert.equal(selected,names[4]);assert.deepEqual(writes.slice(beforeAi),[{path:'/proxies/AI-NODES',name:aiOnly}]);await shot('04-ai-selection');
  await button('Настройки').click();const beforeSettings=commands.length;
  await button('Скопировать команду запуска').click();await page.getByRole('status',{name:''}).filter({hasText:'Команда запуска скопирована'}).waitFor();
  await button('Скопировать команду остановки').click();await page.getByRole('status').filter({hasText:'Команда остановки скопирована'}).waitFor();
  await button('Открыть конфиг Mihomo ↗').click();await page.getByRole('status').filter({hasText:'Запрос на открытие отправлен'}).waitFor();
  assert.deepEqual(nativeActions,['copyStart','copyStop','openConfig']);assert.equal(commands.length,beforeSettings);
  await shot('04b-diagnostics');await page.keyboard.press('Escape');assert.equal(await button('Настройки').evaluate(el=>el===document.activeElement),true);
  await button('Обычные серверы').click();assert.equal(await page.getByRole('combobox',{name:'Подписка'}).inputValue(),'demo');
  ai='DIRECT';await refresh();assert.equal(await button('AI VPN: маршрут').getAttribute('data-degraded'),'true');assert.equal(await button('AI VPN: маршрут').getAttribute('data-on'),'false');assert.ok(await button('AI VPN: маршрут').isEnabled());
  await toggle('AI VPN: маршрут');assert.equal(aiGate,'REJECT');ai=aiOnly;await refresh();
  missing=true;await refresh();assert.equal(await page.locator('button[data-route]:disabled').count(),2);await shot('05-missing-gates');
  await choose('Germany');assert.equal(selected,names[0]);
  failProbe=true;await toggle('Пинг');await page.getByText(/Пинг: Mihomo/).waitFor();assert.equal(await page.getByRole('button',{name:/Germany/}).isEnabled(),true);
  failProbe=false;await toggle('Пинг');await page.getByText(/Пинг: Mihomo/).waitFor({state:'hidden'});
  failWrite=true;await choose('Netherlands #2');await page.getByRole('alert').waitFor();assert.equal(await page.locator('[data-selected-flag]').count(),0);assert.equal(await page.getByRole('button',{name:/Germany/}).isDisabled(),true);await shot('06-write-error');failWrite=false;await refresh();await page.getByRole('alert').waitFor({state:'hidden'});
  empty=true;await refresh();await page.getByText(/Нет доступных серверов\. Проверьте подписки/).waitFor();await shot('07-empty');
  offline=true;await open();await page.getByRole('alert').waitFor();assert.ok((await page.getByRole('alert').innerText()).includes('Не удалось получить состояние'));await shot('08-cold-error');
  offline=false;empty=false;missing=false;await refresh();await page.getByRole('alert').waitFor({state:'hidden'});
  await page.setViewportSize({width:320,height:480});await shot('09-narrow');
  mode='direct';await refresh();assert.equal(await page.locator('button[data-route]:disabled').count(),2);
  mode='rule';general=null;await refresh();assert.ok(await button('Обычный VPN: маршрут').isDisabled());
  await button('Настройки').click();const n=await completed();await button('Обычный VPN: Напрямую').click();await awaitResponse(n);assert.equal(general,'DIRECT');
  await button('Адреса интерфейса').click();await page.locator('[data-vui-markup-layer]').waitFor({state:'attached'});await button('Адреса интерфейса').click();
  await button('Назад').click();assert.equal(await button('Обычный VPN: маршрут').getAttribute('aria-pressed'),'false');
  console.log('AUDIT_RESULT '+JSON.stringify({happy:true,empty:true,recovery:true,writes,commands:commands.length,nativeActions,errors}));
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();server.closeAllConnections();server.close();await rm(home,{recursive:true,force:true});
}
