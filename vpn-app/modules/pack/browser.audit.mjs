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
let selected=names[7], ai=names[4], general='DIRECT', aiGate='REJECT', missing=true, mode='rule', empty=false, offline=false, failWrite=false, failProbe=false, failNode=false, failDirect=false, failSubscription=false, extra=[];
const writes=[], providerWrites=[], groupProbes=[], commands=[], errors=[], nativeActions=[], healthCalls=[], favoriteNames=new Set();
let healthSeq=0;
const selector=(now,all)=>({type:'Selector',now,all});
const node=(name,i)=>({name,type:'Vless',history:[{delay:failNode&&name===selected?0:100+i*43}]});
const server=createServer(async(req,res)=>{
  const path=decodeURIComponent(req.url.split('?')[0]);
  let body='';for await(const chunk of req)body+=chunk;
  if(req.headers.authorization!=='Bearer synthetic-fixture'){res.writeHead(401).end();return}
  if(offline){res.writeHead(503).end();return}
  if(req.method==='PUT'){
    if(path.startsWith('/providers/proxies/')){
      providerWrites.push(path);assert.equal(body,'');
      if(path==='/providers/proxies/other'&&failSubscription){res.writeHead(503).end();return}
      if(path==='/providers/proxies/demo')extra=['🇵🇹 Portugal'];
      else if(path!=='/providers/proxies/other'){res.writeHead(404).end();return}
      res.writeHead(204).end();return;
    }
    const name=JSON.parse(body).name;writes.push({path,name});
    if(failWrite){res.writeHead(503).end();return}
    if(path==='/proxies/PROXY')selected=name;
    else if(path==='/proxies/AI-NODES')ai=name;
    else if(path==='/proxies/GENERAL-GATE')general=name;
    else if(path==='/proxies/AI-GATE')aiGate=name;
    else{res.writeHead(400).end();return}
    res.writeHead(204).end();return;
  }
  if(path.startsWith('/proxies/')&&path.endsWith('/delay')){
    if(path!=='/proxies/DIRECT/delay'){res.writeHead(404).end();return;}
    if(failDirect){res.writeHead(503).end();return;}
    res.setHeader('content-type','application/json');res.end(JSON.stringify({delay:20}));return;
  }
  if(path.startsWith('/providers/proxies/')&&path.endsWith('/healthcheck')){
    const expected='/providers/proxies/'+(other.includes(selected)?'other':'demo')+'/'+selected+'/healthcheck';
    if(path!==expected){res.writeHead(404).end();return;}
    if(failNode){res.writeHead(503).end();return;}
    res.setHeader('content-type','application/json');res.end(JSON.stringify({delay:125}));return;
  }
  if(path==='/group/PROXY/delay'){groupProbes.push(path);if(failProbe){res.writeHead(503).end();return}}
  const all=empty?[]:[...names,...extra,...other];
  const values={'/configs':{mode,tun:{enable:true}},
    '/proxies':{proxies:{PROXY:selector(empty?null:selected,all),...(!missing&&!empty?{'GENERAL-GATE':selector(general,['PROXY','DIRECT']),'AI-GATE':selector(aiGate,['AI-NODES','REJECT']),'AI-NODES':selector(ai,[...names,aiOnly,'DIRECT'])}:{})}},
    '/providers/proxies':{providers:empty?{}:{demo:{name:'Demo subscription',vehicleType:'HTTP',proxies:[...names,...extra,aiOnly].map(node)},other:{name:'Second subscription',vehicleType:'HTTP',proxies:other.map(node)}}},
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
  const invoke=async command=>{
    const {stdout}=await exec(process.execPath,[cli,JSON.stringify(command)],{env:{...process.env,HOME:home,MIHOMO_API_URL:'http://127.0.0.1:'+server.address().port,MIHOMO_API_SECRET:'synthetic-fixture',MIHOMO_PROXY_GROUP:'PROXY'},timeout:15000});
    return JSON.parse(stdout);
  };
  await page.exposeBinding('auditRequest',async(_source,raw)=>{
    const {id,command}=JSON.parse(raw);commands.push(command);
    return {id,result:await invoke(command)};
  });
  await page.exposeBinding('auditHealth',async()=>{
    healthCalls.push({op:'health'});
    const result=await invoke({op:'health'});
    return JSON.stringify({seq:++healthSeq,at:result.ok?Date.now():0,state:result.ok?result.state:null,health:result.ok?result.health:null,error:result.ok?null:result.code});
  });
  let providerChoice='';
  await page.exposeBinding('auditProviderChoice',(_source,raw)=>{const body=JSON.parse(raw);if(body.op==='set')providerChoice=body.id;return JSON.stringify({ok:true,id:providerChoice});});
  let favoritesOnly=false;
  await page.exposeBinding('auditFavorites',(_source,raw)=>{
    const {op,name,only}=JSON.parse(raw);
    if(op==='setMode')favoritesOnly=only;
    if(op==='readMode'||op==='setMode')return JSON.stringify({ok:true,only:favoritesOnly});
    if(op==='toggle'){if(favoriteNames.has(name))favoriteNames.delete(name);else favoriteNames.add(name);}
    return JSON.stringify({ok:true,names:[...favoriteNames]});
  });
  await page.exposeBinding('auditSettings',(_source,raw)=>{const {op}=JSON.parse(raw);nativeActions.push(op);return op==='openConfig'?'opened':'copied';});
  await page.addInitScript(()=>{
    try{localStorage.setItem('vanya_theme','dark');}catch{}
    window.__auditCompleted=0;
    window.webkit={messageHandlers:{
      vpnRequest:{postMessage(raw){
        window.auditRequest(raw).then(({id,result})=>{
          window.__vpnDeliver(id,result);window.__auditCompleted++;
          window.auditHealth().then(value=>window.__vpnHealth(JSON.parse(value)));
        });return Promise.resolve('accepted');
      }},
      vpnHealth:{postMessage(){return window.auditHealth();}},
      vpnFavorites:{postMessage(raw){return window.auditFavorites(raw);}},
      vpnProviderChoice:{postMessage(raw){return window.auditProviderChoice(raw);}},
      vpnSettings:{postMessage(raw){return window.auditSettings(raw);}}
    }};
  });
  const shot=async(name)=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(100);
    const geometry=await page.evaluate(()=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}};
      const rows=[...document.querySelectorAll('ul li.vpn-row')];
      const first=rows[0]; const summary=document.querySelector('summary'); const main=document.querySelector('main');
      const region=document.querySelector('.vpn-list');
      const clip=region?.getBoundingClientRect();
      const pinned=document.querySelector('[data-pinned-selected]');
      const top=clip?Math.max(0,clip.top+region.clientTop,pinned?.getBoundingClientRect().bottom??0):0, bottom=clip?Math.min(innerHeight,clip.top+region.clientTop+region.clientHeight):innerHeight;
      return {viewport:[innerWidth,innerHeight],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],toolbar:rect(document.querySelector('header')),firstRow:first?rect(first):null,listViewport:clip?{top,bottom}:null,visibleRows:rows.filter(e=>{const r=e.getBoundingClientRect();return r.top>=top&&r.bottom<=bottom}).length,totalRows:rows.length,pinned:pinned?rect(pinned):null,summary:summary?rect(summary):null,bodyFont:getComputedStyle(document.body).fontFamily,bodyColor:getComputedStyle(document.body).color,bodyBg:getComputedStyle(document.body).backgroundColor,buttons:[...document.querySelectorAll('button')].slice(0,6).map(e=>({label:e.getAttribute('aria-label')||e.innerText,rect:rect(e),disabled:e.disabled,pressed:e.getAttribute('aria-pressed')})),text:main?.innerText.slice(0,1200)};
    });
    assert.equal(geometry.scroll[0],geometry.viewport[0],'horizontal overflow in '+name);
    assert.ok(geometry.toolbar.h<=48,'toolbar height exceeds 48px');
    if(geometry.listViewport)assert.ok(geometry.listViewport.top>=geometry.toolbar.y+geometry.toolbar.h,'scroll region must start below toolbar');
    if(geometry.pinned)assert.ok(geometry.listViewport.top>=geometry.pinned.y+geometry.pinned.h,'pinned strip must not cover list');
    if(name==='04-scrolled'){assert.ok(geometry.firstRow.y<geometry.listViewport.top,'fixture must scroll and clip first row');assert.ok(geometry.visibleRows<geometry.totalRows,'clipped rows must not count as visible');}
    if(['01-normal-light','05-missing-gates','09-narrow'].includes(name)){assert.ok(geometry.firstRow.y<=55,'first server must start by 55px');assert.ok(geometry.visibleRows>=(name==='09-narrow'?12:14),'server density budget');}
    const data=await page.screenshot({type:'jpeg',quality:68,animations:'disabled'});
    const b64=data.toString('base64'),chunks=b64.match(/.{1,640}/g);
    console.log('AUDIT_GEOMETRY '+name+' '+JSON.stringify(geometry));
    console.log('AUDIT_SHA '+name+' '+createHash('sha256').update(data).digest('hex')+' '+data.length);
    for(let i=0;i<chunks.length;i++)console.log('AUDIT_SHOT '+name+' '+(i+1)+'/'+chunks.length+' '+chunks[i]);
  };
  const button=name=>page.getByRole('button',{name,exact:true});
  const completed=()=>page.evaluate(()=>window.__auditCompleted);
  const awaitResponse=async n=>{await page.waitForFunction(n=>window.__auditCompleted>n,n);await page.waitForFunction(()=>!document.querySelector('.vpn-node[aria-busy="true"]'));};
  const open=async()=>{await page.goto(html);await page.locator('main header').waitFor();await awaitResponse(0);};
  const nodes=()=>page.locator('.vpn-node');
  const choose=async name=>{const n=await completed();await nodes().filter({hasText:name}).first().click();await awaitResponse(n);};
  const starred=name=>button('Избранное: '+name);
  const toggleFavorites=async()=>{const pressed=await button('Избранное').getAttribute('aria-pressed');await button('Избранное').click();await page.waitForFunction(value=>document.querySelector('button[aria-label="Избранное"]')?.getAttribute('aria-pressed')!==value,pressed);};
  const selectProvider=async id=>{const select=page.getByRole('combobox',{name:'Подписка'});await select.selectOption(id);await page.waitForFunction(id=>{const el=document.querySelector('select[aria-label="Подписка"]');return el&&!el.disabled&&el.value===id;},id);};
  const ready=async()=>{await page.waitForFunction(()=>document.querySelector('[data-selected-summary]')?.textContent.endsWith('125 ms'));};
  const assertColor=async (selector,token)=>{
    const colors=await page.evaluate(({selector,token})=>({actual:getComputedStyle(document.querySelector(selector)).color,token:getComputedStyle(document.documentElement).getPropertyValue(token).trim()}),{selector,token});
    assert.match(colors.token,/^#[0-9a-f]{6}$/i,'expected VPN semantic color token');
    const rgb=colors.token.slice(1).match(/.{2}/g).map(part=>parseInt(part,16));
    const expected='rgb('+rgb.join(', ')+')';
    // Shared controls animate color; wait for the real computed color to settle.
    await page.waitForFunction(({selector,expected})=>getComputedStyle(document.querySelector(selector)).color===expected,{selector,expected},{timeout:3000});
    assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).color),expected,'rendered status color '+selector);
  };
  const refresh=async()=>{await button('Настройки').click();const n=await completed();await button('Обновить').click();await awaitResponse(n);await button('Назад').click();};
  await open();await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');await ready();
  assert.equal(await page.locator('[data-selected-flag]').textContent(),'🇪🇺');
  assert.equal(await page.locator('select option:checked').textContent(),'Все подписки (18)');assert.equal(await nodes().count(),18);
  assert.equal(await page.locator('.vpn-mark').count(),0);
  assert.equal(await page.locator('[data-pinned-selected]').count(),0);
  assert.equal(await starred(names[4]).evaluate(el=>getComputedStyle(el).opacity),'0');
  await nodes().filter({hasText:'Finland'}).hover();await page.waitForFunction(()=>getComputedStyle(document.querySelector('button[aria-label="Избранное: 🇫🇮 Finland"]')).opacity==='1');
  await page.mouse.move(1,1);await page.waitForFunction(()=>getComputedStyle(document.querySelector('button[aria-label="Избранное: 🇫🇮 Finland"]')).opacity==='0');
  await nodes().filter({hasText:'Finland'}).focus();await page.keyboard.press('Tab');
  assert.equal(await starred(names[4]).evaluate(el=>el===document.activeElement),true);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('button[aria-label="Избранное: 🇫🇮 Finland"]')).opacity==='1');
  await page.mouse.click(1,1);
  assert.equal(await page.locator('button[data-route],input[type=search]').count(),0);
  assert.equal(await button('Проверить интернет').getAttribute('data-health'),'ok');
  await assertColor('button[aria-label="Проверить интернет"] svg','--vpn-green');await assertColor('[data-selected-summary]','--vpn-green');
  await shot('01-normal-light');
  await starred(names[4]).click();await page.waitForFunction(name=>[...document.querySelectorAll('button')].some(b=>b.getAttribute('aria-label')==='Избранное: '+name&&b.getAttribute('aria-pressed')==='true'),names[4]);
  await page.mouse.move(1,1);
  await page.waitForFunction(name=>{const el=[...document.querySelectorAll('.vpn-row-star')].find(b=>b.getAttribute('aria-label')==='Избранное: '+name);return el?.getAttribute('aria-pressed')==='true'&&getComputedStyle(el).opacity==='1'&&getComputedStyle(el.querySelector('svg')).fill!=='none';},names[4]);
  await starred(other[0]).click();await page.waitForFunction(name=>[...document.querySelectorAll('button')].some(b=>b.getAttribute('aria-label')==='Избранное: '+name&&b.getAttribute('aria-pressed')==='true'),other[0]);
  const startWrites=writes.length,startCommands=commands.length;
  await toggleFavorites();assert.equal(await nodes().count(),3);assert.equal(await nodes().first().getAttribute('title'),names[7]);
  assert.equal(await page.locator('[data-provider-count]').textContent(),'Избранное (3)');
  assert.equal(writes.length,startWrites);assert.equal(commands.length,startCommands);
  await shot('02-favorites');
  await open();await ready();await page.waitForFunction(()=>document.querySelector('button[aria-label="Избранное"]')?.getAttribute('aria-pressed')==='true');
  assert.equal(await nodes().count(),3);
  await choose('Switzerland');await page.waitForFunction(()=>document.querySelector('[data-selected-flag]')?.textContent==='🇨🇭');await ready();
  assert.equal(selected,other[0]);assert.deepEqual(writes.slice(startWrites),[{path:'/proxies/PROXY',name:other[0]}]);
  assert.equal(await nodes().first().getAttribute('title'),other[0]);
  await starred(other[0]).click();await page.waitForFunction(name=>[...document.querySelectorAll('button')].some(b=>b.getAttribute('aria-label')==='Избранное: '+name&&b.getAttribute('aria-pressed')==='false'),other[0]);
  assert.equal(await nodes().first().getAttribute('title'),other[0]);assert.equal(await starred(other[0]).getAttribute('aria-pressed'),'false');
  await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');await shot('03-favorites-dark');
  await toggleFavorites();await selectProvider('demo');assert.equal(await nodes().count(),16);
  assert.equal(await page.locator('select option:checked').textContent(),'Demo subscription (16)');assert.equal(await page.locator('[data-pinned-selected]').count(),0);
  await toggleFavorites();assert.equal(await nodes().count(),2);assert.equal(await nodes().first().getAttribute('title'),other[0]);
  await toggleFavorites();assert.equal(await page.getByRole('combobox',{name:'Подписка'}).inputValue(),'demo');
  await selectProvider('');
  const pin=page.locator('[data-pinned-selected]');
  const scrollTop=()=>page.locator('.vpn-list').evaluate(el=>{el.scrollTop=0;});
  const scrollBottom=()=>page.locator('.vpn-list').evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await scrollTop();await pin.waitFor({state:'visible'});assert.equal(await pin.getAttribute('title'),other[0]);
  assert.equal(await pin.evaluate(el=>Math.round(el.getBoundingClientRect().top)),43);
  await shot('04a-pinned-below');
  await page.setViewportSize({width:370,height:650});await pin.waitFor({state:'detached'});
  await page.setViewportSize({width:370,height:540});await pin.waitFor({state:'visible'});
  assert.ok(await page.locator('.vpn-list').evaluate(el=>el.getBoundingClientRect().top>=el.parentElement.querySelector('[data-pinned-selected]').getBoundingClientRect().bottom));
  await pin.click();await pin.waitFor({state:'detached'});
  await nodes().last().scrollIntoViewIfNeeded();await shot('04-scrolled');
  await selectProvider('demo');await open();await ready();
  await page.waitForFunction(()=>document.querySelector('select[aria-label="Подписка"]')?.value==='demo');
  assert.equal(await nodes().count(),16);await selectProvider('');await open();await ready();
  assert.equal(await page.getByRole('combobox',{name:'Подписка'}).inputValue(),'');
  await page.waitForFunction(name=>[...document.querySelectorAll('button')].some(b=>b.getAttribute('aria-label')==='Избранное: '+name&&b.getAttribute('aria-pressed')==='true'),names[4]);
  assert.equal(await starred(other[0]).getAttribute('aria-pressed'),'false');
  await page.mouse.move(1,1);
  await page.waitForFunction(name=>{const el=[...document.querySelectorAll('.vpn-row-star')].find(b=>b.getAttribute('aria-label')==='Избранное: '+name);return el&&getComputedStyle(el).opacity==='1';},names[4]);
  assert.equal(await starred(other[0]).evaluate(el=>getComputedStyle(el).opacity),'0');
  await pin.waitFor({state:'visible'});assert.equal(await pin.getAttribute('title'),other[0]);
  // Regression: first ordinary row must be clickable even while the selected node is pinned below.
  await choose('Germany');await page.waitForFunction(()=>document.querySelector('[data-selected-flag]')?.textContent==='🇩🇪');await ready();
  assert.equal(general,'DIRECT');assert.equal(aiGate,'REJECT');assert.equal(await nodes().count(),18);
  await scrollTop();await pin.waitFor({state:'detached'});
  await page.mouse.move(1,1);await page.waitForFunction(()=>getComputedStyle(document.querySelector('button[aria-label="Избранное: 🇩🇪 Germany"]')).opacity==='0');
  await shot('05-missing-gates');
  await scrollBottom();await pin.waitFor({state:'visible'});assert.equal(await pin.getAttribute('title'),names[0]);await shot('05a-pinned-above');
  await pin.click();await pin.waitFor({state:'detached'});
  failNode=true;await button('Проверить интернет').click();
  await page.waitForFunction(()=>document.querySelector('[data-selected-summary]')?.dataset.health==='failed');
  assert.equal(await button('Проверить интернет').getAttribute('data-health'),'ok');
  assert.ok((await page.locator('[data-selected-summary]').textContent()).endsWith('—'));
  assert.equal(await nodes().filter({hasText:'Germany'}).locator('.vpn-ms').textContent(),'100 ms');
  assert.equal(await nodes().filter({hasText:'Germany'}).locator('.vpn-ms').getAttribute('data-latency-source'),'lastKnown');await assertColor('[data-selected-summary]','--vpn-red');await assertColor('button[aria-label="Проверить интернет"] svg','--vpn-green');await shot('05b-node-failed');
  failNode=false;failDirect=true;await button('Проверить интернет').click();
  await page.waitForFunction(()=>document.querySelector('button[aria-label="Проверить интернет"]')?.dataset.health==='failed');await ready();await assertColor('button[aria-label="Проверить интернет"] svg','--vpn-red');
  failDirect=false;await button('Проверить интернет').click();await page.waitForFunction(()=>document.querySelector('button[aria-label="Проверить интернет"]')?.dataset.health==='ok');
  await button('Настройки').click();const beforeSettings=commands.length;
  await button('Скопировать команду запуска').click();await page.getByRole('status').filter({hasText:'Команда запуска скопирована'}).waitFor();
  await button('Скопировать команду остановки').click();await page.getByRole('status').filter({hasText:'Команда остановки скопирована'}).waitFor();
  await button('Открыть конфиг Mihomo ↗').click();await page.getByRole('status').filter({hasText:'Запрос на открытие отправлен'}).waitFor();
  assert.deepEqual(nativeActions,['copyStart','copyStop','openConfig']);assert.equal(commands.length,beforeSettings);await shot('06-settings');
  await page.keyboard.press('Escape');assert.equal(await button('Настройки').evaluate(el=>el===document.activeElement),true);
  failWrite=true;await choose('Netherlands #2');const selectionNotice=page.locator('[data-operation="select"]');await selectionNotice.waitFor();
  await page.getByRole('alert').waitFor({state:'hidden'});assert.ok(await nodes().first().isEnabled());assert.equal(selected,names[0]);await shot('07-write-error');
  await selectionNotice.getByRole('button',{name:'Закрыть'}).click();await selectionNotice.waitFor({state:'detached'});
  failWrite=false;await refresh();await ready();
  const priorWrites=writes.length;
  let n=await completed();await button('Пинг серверов').click();await awaitResponse(n);
  await page.waitForFunction(()=>[...document.querySelectorAll('.vpn-node')].find(el=>el.title==='🇫🇮 Finland')?.querySelector('.vpn-ms').textContent==='160 ms');
  assert.equal(groupProbes.length,1);assert.equal(writes.length,priorWrites);
  failProbe=true;n=await completed();await button('Пинг серверов').click();await awaitResponse(n);
  const probeNotice=page.locator('[data-operation="probe"]');await probeNotice.waitFor();
  assert.ok(await nodes().first().isEnabled());await probeNotice.getByRole('button',{name:'Закрыть'}).click();failProbe=false;
  await selectProvider('demo');await scrollTop();
  const listGeometry=()=>page.locator('.vpn-list').evaluate(el=>({top:el.getBoundingClientRect().top,height:el.clientHeight,first:el.querySelector('.vpn-row')?.getBoundingClientRect().top}));
  const beforeNotice=await listGeometry();n=await completed();await button('Обновить подписки').click();await awaitResponse(n);
  const refreshNotice=page.locator('[data-operation="refreshSubscriptions"]');await refreshNotice.waitFor();
  assert.deepEqual(providerWrites,['/providers/proxies/demo']);assert.equal(await nodes().count(),17);
  assert.equal(await page.locator('select option:checked').textContent(),'Demo subscription (17)');
  assert.equal(await nodes().filter({hasText:'Finland'}).locator('.vpn-ms').getAttribute('data-latency-source'),'provider');
  assert.match(await refreshNotice.textContent(),/1 из 1 обновлено/);
  assert.deepEqual(await listGeometry(),beforeNotice,'operation receipt must not shift list');
  assert.equal(await refreshNotice.evaluate(el=>getComputedStyle(el.closest('.vpn-notifications')).position),'absolute');
  await shot('07a-refresh-success');
  await refreshNotice.getByRole('button',{name:'Закрыть'}).click();await ready();
  await toggleFavorites();failSubscription=true;n=await completed();await button('Обновить подписки').click();await awaitResponse(n);
  await refreshNotice.waitFor();assert.match(await refreshNotice.textContent(),/1 из 2 обновлено/);
  assert.deepEqual(providerWrites.slice(1).sort(),['/providers/proxies/demo','/providers/proxies/other']);
  assert.equal(writes.length,priorWrites);assert.equal(selected,names[0]);
  assert.equal(await starred(names[4]).getAttribute('aria-pressed'),'true');
  await shot('07b-refresh-partial');await refreshNotice.getByRole('button',{name:'Закрыть'}).click();
  failSubscription=false;await toggleFavorites();await selectProvider('');extra=[];await refresh();await ready();
  empty=true;await refresh();await page.getByText(/Нет доступных серверов\. Проверьте подписки/).waitFor();await shot('08-empty');
  offline=true;await open();await page.getByRole('alert').waitFor();assert.ok((await page.getByRole('alert').innerText()).includes('Не удалось получить состояние'));await shot('08b-cold-error');
  offline=false;empty=false;await refresh();await page.getByRole('alert').waitFor({state:'hidden'});await ready();
  await page.setViewportSize({width:320,height:480});await shot('09-narrow');
  await button('Настройки').click();await button('Адреса интерфейса').click();await page.locator('[data-vui-markup-layer]').waitFor({state:'attached'});await button('Адреса интерфейса').click();await button('Назад').click();
  assert.ok(commands.every(c=>['read','select','probe','refreshSubscriptions'].includes(c.op)));
  assert.ok(writes.every(w=>w.path==='/proxies/PROXY'));
  console.log('AUDIT_RESULT '+JSON.stringify({happy:true,empty:true,recovery:true,favorites:true,health:true,ping:true,refresh:true,pin:true,writes,providerWrites,groupProbes:groupProbes.length,commands:commands.length,healthCalls:healthCalls.length,nativeActions,errors}));
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();server.closeAllConnections();server.close();await rm(home,{recursive:true,force:true});
}
