// Shared view-only renderer and window lifecycle. Domain modules own samples and risk.
const escape=value=>String(value??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tone=value=>["normal","warning","critical","unknown"].includes(value)?value:"unknown";
const percent=value=>Number.isFinite(value)?Math.round(Math.max(0,Math.min(1,value))*100):null;
function prepareActions(model,enabled,start=0){
    const actions=new Map();
    const sections=(model.sections||[]).map(s=>({...s,rows:(s.rows||[]).map(r=>{
        const {action,copyAction,...view}=r;
        function register(value,prefix){
            if(typeof value?.label!=="string")return {};
            const kind=value.kind==="run"?"run":value.kind==="copy"?"copy":"quit",out={[prefix+"Kind"]:kind,[prefix+"Label"]:value.label};
            if(!enabled||typeof value.run!=="function")return {...out,[prefix+"Unavailable"]:value.reason||"WebView actions unavailable · use right-click menu",[prefix+"NeedsAttention"]:value.attention===true||(!enabled&&typeof value.run==="function")};
            const key="a"+(start+actions.size);actions.set(key,value.run);return {...out,[prefix+"Key"]:key};
        }
        return {...view,...register(copyAction,"copyAction"),...register(action,"action")};
    })}));
    return {model:{...model,sections},actions};
}
const actionScript='let noticeTimer;function notice(message,dismiss){const box=document.getElementById("action-feedback");if(!box)return;clearTimeout(noticeTimer);box.textContent=message;if(dismiss)noticeTimer=setTimeout(()=>{box.textContent="";},6000);}document.addEventListener("click",async function(e){const b=e.target.closest?.("button[data-action]");if(!b||!e.isTrusted||b.disabled)return;b.disabled=true;notice(b.getAttribute("aria-label")+" · requesting");try{const reply=await window.webkit.messageHandlers.panelAction.postMessage(b.dataset.action);notice(typeof reply==="string"?reply:"Request sent · inspect row status",true);b.title=String(reply);if(reply==="Action unavailable")b.textContent="!";}catch(_){notice("WebView action unavailable · use right-click menu");b.title="Action unavailable";b.textContent="!";}finally{b.disabled=false;}});try{Promise.resolve(window.webkit.messageHandlers.panelAction.postMessage("__ready")).catch(()=>notice("WebView bridge unavailable · use right-click menu"));}catch(_){notice("WebView bridge unavailable · use right-click menu");}';
function renderContent(model){
    const e=escape;
    const state=model.state?'<span class="state '+tone(model.state.tone)+'"><i></i>'+e(model.state.label)+'</span>':"";
    const metric=m=>'<div class="metric"><div class="label">'+e(m.label)+'</div><div class="number">'+e(m.value)+'</div></div>';
    const row=r=>{
        const width=percent(r.ratio);
        const detail=[...new Set([r.detail,r.actionUnavailable].filter(Boolean).filter((v,i)=>i===0||!r.detail?.includes(v)))].join(" · ");
        const visible=r.compactDetail===undefined?detail:[...new Set([r.compactDetail,r.actionNeedsAttention?r.actionUnavailable:null].filter(Boolean).filter((v,i)=>i===0||!r.compactDetail.includes(v)))].join(" · ");
        const copy=r.copyActionLabel?'<button type="button" class="row-action copy-action" '+(r.copyActionUnavailable?'disabled aria-disabled="true"':'data-action="'+e(r.copyActionKey)+'"')+' aria-label="'+e(r.copyActionLabel)+'" title="'+e(r.copyActionUnavailable||r.copyActionLabel)+'">⧉</button>':"";
        const action=r.actionLabel?'<button type="button" class="row-action '+(r.actionKind==="run"?"run-action":"")+'" '+(r.actionUnavailable?'disabled aria-disabled="true"':'data-action="'+e(r.actionKey)+'"')+' aria-label="'+e(r.actionLabel)+'" title="'+e(r.actionUnavailable||r.actionLabel)+'">'+(r.actionKind==="run"?"▶":"×")+'</button>':"";
        const name='<span class="name">'+(r.tone?'<i class="dot '+tone(r.tone)+'"></i>':"")+e(r.label)+'</span>';
        const track=width===null?"":'<div class="track" role="progressbar" aria-label="'+e(r.label+" progress")+'" aria-valuenow="'+width+'" aria-valuemin="0" aria-valuemax="100"><div class="fill '+tone(r.tone||"normal")+'" style="width:'+width+'%"></div></div>';
        const supporting=visible?'<div class="detail" title="'+e(detail)+'">'+e(visible)+'</div>':"";
        if(model.layout==="services"){
            const metric=typeof r.jobMetric==="string"?'<div class="job-metric"><span class="job-number">'+e(r.jobMetric)+'</span><span class="job-unit">'+e(r.metricSuffix||"")+'</span></div>':"";
            const glyph=r.tone==="normal"?"✓":r.tone==="critical"?"×":r.tone==="warning"?"!":"?";
            const status=r.jobStatus??r.value;
            const statusBadge='<span class="job-state '+tone(r.tone)+'"><span class="status-glyph" aria-hidden="true">'+glyph+'</span>'+e(status)+'</span>';
            if(typeof r.compactPeriod==="string"){
                const amount=typeof r.jobMetric==="string"?'<span class="compact-amount">'+e(r.jobMetric)+' <span>'+e(r.metricSuffix||"")+'</span></span>':"";
                return '<div class="row job-row job-compact" role="group" aria-label="'+e(r.label)+'" title="'+e(detail)+'"><div class="line job-head"><span class="compact-period">'+e(r.compactPeriod)+'</span>'+amount+statusBadge+copy+action+'</div>'+track+supporting+'</div>';
            }
            const metrics=Array.isArray(r.metrics)&&r.metrics.length?'<dl class="job-metrics">'+r.metrics.map(m=>'<div class="job-stat"><dt>'+e(m.label)+'</dt><dd>'+e(m.value)+'</dd></div>').join("")+'</dl>':"";
            const groups=Array.isArray(r.groups)&&r.groups.length?'<dl class="job-groups">'+r.groups.map(g=>'<div><dt>'+e(g.label)+'</dt><dd>'+e(g.value)+' <span>'+e(g.unit)+'</span></dd></div>').join("")+'</dl>':"";
            return '<div class="row job-row" title="'+e(detail)+'"><div class="line job-head"><span class="name">'+e(r.label)+'</span>'+statusBadge+copy+action+'</div>'+metric+metrics+groups+track+supporting+'</div>';
        }
        return '<div class="row"><div class="line">'+name+'<span class="value">'+e(r.value)+'</span>'+copy+action+'</div>'+track+supporting+'</div>';
    };
    const sectionRows=rows=>{
        let html="",group=null;
        for(const r of rows){
            const next=model.layout==="services"&&typeof r.groupTitle==="string"?r.groupTitle:null;
            if(next!==group){
                if(group)html+='</div>';
                if(next)html+='<div class="job-group"><h3>'+e(next)+'</h3>';
                group=next;
            }
            html+=row(r);
        }
        return html+(group?'</div>':"");
    };
    const section=s=>'<section><div class="section-head"><div class="section-title">'+e(s.title)+'</div>'+(s.headingStatus?'<span class="section-count '+tone(s.headingTone)+'">'+e(s.headingStatus)+'</span>':"")+'</div>'+(s.note?'<div class="note">'+e(s.note)+'</div>':"")+
        sectionRows(s.rows||[])+'</section>';
    const heading=model.layout==="services"&&typeof model.headerMemory==="string"?'<h1 class="memory-heading" title="Total memory reported by PM2 processes"><span class="memory-number">'+e(model.headerMemory)+'</span><span class="memory-label">PM2 RAM</span></h1>':'<h1>'+e(model.title)+'</h1>';
    return '<div class="'+(model.layout==="services"?"services-layout":"standard-layout")+'"><header>'+heading+state+'</header>'+(model.summary?.length?'<div class="summary">'+model.summary.map(metric).join("")+'</div>':"")+
        (model.sections||[]).map(section).join("")+'<footer>'+e(model.footer||"Snapshot at open · click again to close")+'</footer></div>';
}
function renderPanel(model,bridge=false){
    const interactive=bridge||(model.sections||[]).some(s=>(s.rows||[]).some(r=>/^a\d+$/.test(r.actionKey||"")||/^a\d+$/.test(r.copyActionKey||"")));
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; '+(interactive?'script-src \'nonce-panel-actions\'; ':'')+'base-uri \'none\'; form-action \'none\'"><style>'+
        ':root{color-scheme:light dark;--paper:#f7f7f5;--card:#fff;--ink:#222622;--muted:#606861;--line:#e2e5df;--track:#e5e9e3;--normal:#547b60;--warning:#986a21;--critical:#aa4541;--unknown:#727b73}'+
        '@media(prefers-color-scheme:dark){:root{--paper:#222624;--card:#2d3230;--ink:#f0f2ef;--muted:#acb6af;--line:#404842;--track:#414a43;--normal:#8db79a;--warning:#dbb171;--critical:#e49a94;--unknown:#a3afa6}}'+
        '*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--paper);color:var(--ink);font:13px -apple-system,BlinkMacSystemFont,sans-serif;font-variant-numeric:tabular-nums}body{padding:16px}header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}h1{font-size:20px;font-weight:650;margin:0;letter-spacing:-.5px}.state{font-size:11px;font-weight:600;display:flex;align-items:center;gap:5px;white-space:nowrap}.state i,.dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}.normal{color:var(--normal)}.warning{color:var(--warning)}.critical{color:var(--critical)}.unknown{color:var(--unknown)}'+
        '.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:6px;margin-bottom:12px}.metric{background:var(--card);border:1px solid var(--line);border-radius:9px;padding:9px 10px;min-width:0}.label{color:var(--muted);font-size:11px;line-height:1.3}.number{font-size:19px;line-height:1.25;font-weight:620;letter-spacing:-.5px;margin-top:5px;overflow-wrap:anywhere}section{margin:10px 0;border:1px solid var(--line);border-radius:10px;background:var(--card);padding:11px 12px}.section-title{font-weight:600;font-size:12px}.note,.detail,footer{color:var(--muted);font-size:11px;line-height:1.4}.note{margin-top:3px}.row{padding:8px 0;border-bottom:1px solid var(--line)}.row:last-child{border-bottom:0;padding-bottom:1px}.line{display:flex;align-items:center;justify-content:space-between;gap:8px}.name{display:flex;align-items:center;gap:6px;min-width:0;overflow-wrap:anywhere}.value{font-weight:600;white-space:nowrap}.track{height:4px;border-radius:8px;background:var(--track);margin-top:6px;overflow:hidden}.fill{height:100%;border-radius:8px;background:currentColor}.detail{margin-top:4px}footer{margin-top:10px}.section-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.section-count{font-size:11px;font-weight:600;font-variant-numeric:tabular-nums}.services-layout{--paper:#f0f0f0;--card:#fafafa;--ink:#252525;--muted:#626262;--line:#e4e4e4;--track:#e5e5e5;--normal:#626262;--warning:#986a21;--critical:#aa4541;--unknown:#737373;--quiet-hover:#ededed;font-size:14px;line-height:1.4;background:var(--paper);min-height:100vh;padding:0 8px 8px;color:var(--ink)}.services-layout h1{font-size:16px;letter-spacing:normal}.services-layout>header{position:sticky;top:0;z-index:2;background:var(--paper);margin:0 0 6px;padding:8px 3px;min-height:43px;border-bottom:1px solid var(--line);gap:8px}.services-layout .memory-heading{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;min-width:0}.services-layout .memory-number{font-size:17px;font-weight:650;white-space:nowrap}.services-layout .memory-label{font-size:12px;font-weight:500;color:var(--muted)}.services-layout .state,.services-layout .section-count{font-size:12px}.services-layout section{margin:0 0 8px;padding:8px 10px 9px;border:0;border-radius:6px;background:var(--card)}.services-layout .section-title{font-size:16px;font-weight:700;letter-spacing:normal}.services-layout .section-head{padding-bottom:4px}.services-layout .row{padding:5px 0;border-bottom:0}.services-layout .row+.row{border-top:1px solid var(--line)}.services-layout .row:last-child{padding-bottom:0}.services-layout .line{gap:6px;flex-wrap:wrap;min-height:24px}.services-layout .name{flex:1 1 95px;font-size:14px;min-width:0}.services-layout .value{font-size:14px;white-space:normal;overflow-wrap:anywhere}.services-layout .detail,.services-layout .note,.services-layout footer{font-size:13px;line-height:1.4;overflow-wrap:anywhere}.services-layout .detail{margin-top:3px}.services-layout .row-action{width:28px;height:28px;border:0;background:transparent;color:var(--muted);border-radius:5px}.services-layout .row-action:is(:hover,:focus-visible):not(:disabled){background:var(--quiet-hover);color:var(--ink)}.services-layout .row-action:focus-visible{outline:2px solid var(--muted);outline-offset:1px}.services-layout .track{height:4px;margin-top:5px}.services-layout .fill.normal{color:var(--muted)}.services-layout .job-head{gap:5px}.services-layout .job-head .name{font-weight:550;flex:1 1 auto}.services-layout .job-state{font-size:12px;font-weight:550;white-space:normal;overflow-wrap:anywhere;display:inline-flex;align-items:center;gap:4px}.services-layout .status-glyph{font-size:13px;font-weight:700}.services-layout .job-metric{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin-top:2px}.services-layout .job-number{font-size:24px;line-height:1.15;font-weight:650;letter-spacing:-.4px;overflow-wrap:anywhere}.services-layout .job-unit{font-size:13px;color:var(--muted)}.services-layout .job-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 12px;margin:5px 0 2px}.services-layout .job-stat dt,.services-layout .job-groups dt{font-size:13px;color:var(--muted);overflow-wrap:anywhere}.services-layout .job-stat dd{margin:1px 0 0;font-size:24px;line-height:1.15;font-weight:650;overflow-wrap:anywhere}.services-layout .job-groups{margin:4px 0 0}.services-layout .job-groups>div{display:flex;gap:8px;justify-content:space-between;align-items:baseline;padding:2px 0}.services-layout .job-groups dd{margin:0;font-size:16px;font-weight:600;white-space:nowrap}.services-layout .job-groups dd span{font-size:12px;font-weight:400;color:var(--muted)}.services-layout .summary{gap:5px;margin-bottom:9px}.services-layout .metric{padding:7px 9px}.services-layout .number{font-size:20px}.services-layout footer{margin:6px 3px 0}.services-layout .job-state.normal{color:var(--muted)}@media(prefers-color-scheme:dark){.services-layout{--paper:#1c1c1c;--card:#292929;--ink:#eeeeee;--muted:#b3b3b3;--line:#383838;--track:#414141;--normal:#b3b3b3;--warning:#e4ba78;--critical:#efaaa0;--unknown:#aaa;--quiet-hover:#383838}}body:has(.services-layout){padding:0;background:#f0f0f0}body:has(.services-layout) .action-feedback{font-size:13px}@media(prefers-color-scheme:dark){body:has(.services-layout){background:#1c1c1c}}'+
        '.services-layout .job-group{padding:0 0 7px;border-bottom:1px solid var(--line);margin-bottom:7px}.services-layout .job-group h3{margin:4px 0;color:var(--ink);font-size:14px;font-weight:650}.services-layout .job-compact{padding:4px 0;min-width:0}.services-layout .job-compact .job-head{gap:5px;flex-wrap:wrap;justify-content:flex-start}.services-layout .compact-period{font-size:13px;font-weight:650;min-width:33px}.services-layout .compact-amount{font-size:15px;font-weight:650;min-width:0;white-space:nowrap;margin-right:auto}.services-layout .compact-amount>span{font-size:11px;font-weight:500;color:var(--muted)}.services-layout .job-compact .job-state{margin-left:auto}.services-layout .job-compact .job-state+button{margin-left:3px}.services-layout .job-compact .track{height:3px;margin-top:3px}.services-layout .job-compact .detail{font-size:13px;overflow-wrap:anywhere;margin-top:2px}' +
        '.row-action{flex:none;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--critical);font:18px -apple-system,sans-serif;width:24px;height:24px;line-height:20px;cursor:pointer;padding:0}.row-action:hover,.row-action:focus-visible{color:var(--critical);border-color:var(--critical)}.row-action.copy-action{color:var(--muted);font-size:16px}.row-action.copy-action:hover,.row-action.copy-action:focus-visible{color:var(--ink);border-color:var(--muted)}.row-action.run-action{color:var(--normal);font-size:13px}.row-action.run-action:hover,.row-action.run-action:focus-visible{border-color:var(--normal)}.action-feedback{position:fixed;z-index:10;inset:auto auto 10px 10px;max-width:min(260px,calc(100vw - 108px));box-sizing:border-box;pointer-events:none;overflow-wrap:anywhere;padding:7px 9px;border:1px solid var(--line);border-radius:7px;color:var(--ink);background:var(--card);box-shadow:0 2px 12px #0003;font-size:11px}.action-feedback:empty{opacity:0}.row-action:disabled{cursor:default;color:var(--muted);opacity:.65}'+'</style></head><body><div id="action-feedback" class="action-feedback" role="status" aria-atomic="true"></div><main id="panel-content">'+renderContent(model)+'</main>'+(interactive?'<script nonce="panel-actions">'+actionScript+'</script>':'')+'</body></html>';
}
function panelFrame(screen,point,height){
    if(!screen||!point||![screen.x,screen.y,screen.w,screen.h,point.x].every(Number.isFinite))return null;
    const w=Math.min(370,screen.w-16),h=Math.min(height||420,screen.h-16);
    if(w<300||h<220)return null;
    return {x:Math.max(screen.x+8,Math.min(point.x-w/2,screen.x+screen.w-w-8)),y:screen.y+8,w,h};
}
function createPanel(hs){
    let active=null,nextAction=0;
    function close(){
        const prior=active;active=null;
        if(prior)try{prior.window.destroy();}catch(_){}
    }
    function prepare(session,model){
        const view=session.live?model:{...model,footer:(model.footer||"")+" · static snapshot (reopen to refresh)"};
        const signature=renderContent(prepareActions(view,session.enabled).model);
        if(signature===session.signature&&!session.dirty)return null;
        const prepared=prepareActions(view,session.enabled,nextAction);
        nextAction+=prepared.actions.size;
        return {...prepared,signature};
    }
    function pump(session){
        if(active!==session||!session.ready||!session.live||session.pending)return false;
        let staged;
        try{staged=prepare(session,session.getModel());}catch(_){return false;}
        if(!staged)return false;
        session.dirty=false;
        session.pending=staged;
        const script="const root=document.getElementById('panel-content');if(!root)return false;root.innerHTML="+JSON.stringify(renderContent(staged.model))+";return true;";
        try{
            session.wv.evalJSResult(script,(result,error)=>{
                if(active!==session||session.pending!==staged)return;
                session.pending=null;
                if(result===true&&!error){session.actions=staged.actions;session.signature=staged.signature;pump(session);}
                else{session.dirty=true;console.error("[Menu UI] Panel patch unavailable");}
            });
        }catch(_){session.pending=null;session.dirty=true;return false;}
        return true;
    }
    function update(item){
        const session=active;
        return !!session&&session.item===item&&pump(session);
    }
    function bind(item,getMenu,getModel){
        if(typeof hs.ui?.window!=="function"||typeof hs.ui?.webview!=="function"||
           typeof hs.mouse?.absolutePosition!=="function"||typeof hs.mouse?.getCurrentScreen!=="function"||
           typeof item.setClickCallback!=="function"||typeof item.popUpMenu!=="function")return false;
        try{
            item.setClickCallback(button=>{
                if(button!=="left"){close();item.popUpMenu(getMenu());return;}
                if(active?.item===item){close();return;}
                close();
                let win=null,wv=null,attached=false;
                try{
                    const model=getModel();
                    const frame=panelFrame(hs.mouse.getCurrentScreen()?.frame,hs.mouse.absolutePosition(),model.height);
                    if(!frame)throw Error("panel frame unavailable");
                    wv=hs.ui.webview();
                    const enabled=typeof wv.onMessage==="function";
                    const session={item,window:null,wv,getModel,actions:new Map(),signature:null,enabled,live:enabled&&typeof wv.evalJSResult==="function",ready:false,pending:null,dirty:false};
                    if(enabled){
                        wv.onMessage("panelAction",key=>{
                            if(active!==session||typeof key!=="string")return "Action unavailable";
                            if(key==="__ready"){session.ready=true;pump(session);return "Ready";}
                            const registry=session.actions.has(key)?session.actions:session.pending?.actions;
                            if(!registry?.has(key))return "Action unavailable";
                            const run=registry.get(key);
                            if(session.live){registry.delete(key);session.dirty=true;}
                            let result;
                            try{result=String(run()||"Action requested");}catch(_){result="Action unavailable";}
                            pump(session);
                            return result;
                        });
                    }
                    const initial=prepare(session,model);
                    session.actions=initial.actions;session.signature=initial.signature;
                    win=hs.ui.window(frame).titled(true).windowTitle(model.title).closable(true).miniaturizable(false).allowResize(false).level("floating");
                    win.webview(wv);attached=true;
                    session.window=win;active=session;
                    wv.loadHTML(renderPanel(initial.model,enabled));
                    win.onHide(()=>{if(active?.window===win)close();}).show();
                }catch(_){
                    if(active?.window===win)close();else if(win)try{win.destroy();}catch(_){}
                    if(wv&&!attached)try{wv.destroy();}catch(_){}
                    item.popUpMenu(getMenu());
                }
            });
            return true;
        }catch(_){return false;}
    }
    return {bind,close,update};
}
module.exports={createPanel,renderPanel,panelFrame};
