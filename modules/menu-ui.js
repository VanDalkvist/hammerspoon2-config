// Shared view-only renderer and window lifecycle. Domain modules own samples and risk.
const escape=value=>String(value??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tone=value=>["normal","warning","critical","unknown"].includes(value)?value:"unknown";
const percent=value=>Number.isFinite(value)?Math.round(Math.max(0,Math.min(1,value))*100):null;
function prepareActions(model,enabled,start=0){
    const actions=new Map();
    const sections=(model.sections||[]).map(s=>({...s,rows:(s.rows||[]).map(r=>{
        const {action,...view}=r;
        if(typeof action?.label!=="string")return view;
        if(!enabled||typeof action.run!=="function")return {...view,actionLabel:action.label,actionUnavailable:action.reason||"WebView actions unavailable · use right-click menu"};
        const key="a"+(start+actions.size);actions.set(key,action.run);
        return {...view,actionKey:key,actionLabel:action.label};
    })}));
    return {model:{...model,sections},actions};
}
const actionScript='document.addEventListener("click",async function(e){const b=e.target.closest("button[data-action]");if(!b||!e.isTrusted||b.disabled)return;b.disabled=true;try{const reply=await window.webkit.messageHandlers.panelAction.postMessage(b.dataset.action);b.title=String(reply);b.textContent="·";}catch(_){b.title="Action unavailable";b.textContent="!";}});';
function renderPanel(model){
    const e=escape;
    const interactive=(model.sections||[]).some(s=>(s.rows||[]).some(r=>/^a\d+$/.test(r.actionKey||"")));
    const state=model.state?'<span class="state '+tone(model.state.tone)+'"><i></i>'+e(model.state.label)+'</span>':"";
    const metric=m=>'<div class="metric"><div class="label">'+e(m.label)+'</div><div class="number">'+e(m.value)+'</div></div>';
    const row=r=>{
        const width=percent(r.ratio);
        return '<div class="row"><div class="line"><span class="name">'+(r.tone?'<i class="dot '+tone(r.tone)+'"></i>':"")+e(r.label)+'</span><span class="value">'+e(r.value)+'</span>'+(r.actionLabel?'<button type="button" class="row-action" '+(r.actionUnavailable?'disabled aria-disabled="true"':'data-action="'+e(r.actionKey)+'"')+' aria-label="'+e(r.actionLabel)+'" title="'+e(r.actionUnavailable||r.actionLabel)+'">×</button>':'')+'</div>'+
            (width===null?"":'<div class="track"><div class="fill '+tone(r.tone||"normal")+'" style="width:'+width+'%"></div></div>')+
            (r.detail||r.actionUnavailable?'<div class="detail">'+e([r.detail,r.actionUnavailable].filter(Boolean).join(" · "))+'</div>':"")+'</div>';
    };
    const section=s=>'<section><div class="section-title">'+e(s.title)+'</div>'+(s.note?'<div class="note">'+e(s.note)+'</div>':"")+
        (s.rows||[]).map(row).join("")+'</section>';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; '+(interactive?'script-src \'nonce-panel-actions\'; ':'')+'base-uri \'none\'; form-action \'none\'"><style>'+
        ':root{color-scheme:light dark;--paper:#f7f7f5;--card:#fff;--ink:#222622;--muted:#606861;--line:#e2e5df;--track:#e5e9e3;--normal:#547b60;--warning:#986a21;--critical:#aa4541;--unknown:#727b73}'+
        '@media(prefers-color-scheme:dark){:root{--paper:#222624;--card:#2d3230;--ink:#f0f2ef;--muted:#acb6af;--line:#404842;--track:#414a43;--normal:#8db79a;--warning:#dbb171;--critical:#e49a94;--unknown:#a3afa6}}'+
        '*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--paper);color:var(--ink);font:13px -apple-system,BlinkMacSystemFont,sans-serif;font-variant-numeric:tabular-nums}body{padding:16px}header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}h1{font-size:20px;font-weight:650;margin:0;letter-spacing:-.5px}.state{font-size:11px;font-weight:600;display:flex;align-items:center;gap:5px;white-space:nowrap}.state i,.dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}.normal{color:var(--normal)}.warning{color:var(--warning)}.critical{color:var(--critical)}.unknown{color:var(--unknown)}'+
        '.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:6px;margin-bottom:12px}.metric{background:var(--card);border:1px solid var(--line);border-radius:9px;padding:9px 10px;min-width:0}.label{color:var(--muted);font-size:11px;line-height:1.3}.number{font-size:19px;line-height:1.25;font-weight:620;letter-spacing:-.5px;margin-top:5px;overflow-wrap:anywhere}section{margin:10px 0;border:1px solid var(--line);border-radius:10px;background:var(--card);padding:11px 12px}.section-title{font-weight:600;font-size:12px}.note,.detail,footer{color:var(--muted);font-size:11px;line-height:1.4}.note{margin-top:3px}.row{padding:8px 0;border-bottom:1px solid var(--line)}.row:last-child{border-bottom:0;padding-bottom:1px}.line{display:flex;align-items:center;justify-content:space-between;gap:8px}.name{display:flex;align-items:center;gap:6px;min-width:0;overflow-wrap:anywhere}.value{font-weight:600;white-space:nowrap}.track{height:4px;border-radius:8px;background:var(--track);margin-top:6px;overflow:hidden}.fill{height:100%;border-radius:8px;background:currentColor}.detail{margin-top:4px}footer{margin-top:10px}'+
        '.row-action{flex:none;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--critical);font:18px -apple-system,sans-serif;width:24px;height:24px;line-height:20px;cursor:pointer;padding:0}.row-action:hover,.row-action:focus-visible{color:var(--critical);border-color:var(--critical)}.row-action:disabled{cursor:default;color:var(--muted);opacity:.65}'+'</style></head><body><header><h1>'+e(model.title)+'</h1>'+state+'</header><div class="summary">'+(model.summary||[]).map(metric).join("")+'</div>'+
        (model.sections||[]).map(section).join("")+'<footer>'+e(model.footer||"Snapshot at open · click again to close")+'</footer>'+(interactive?'<script nonce="panel-actions">'+actionScript+'</script>':'')+'</body></html>';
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
    function paint(session,model){
        const signature=renderPanel(prepareActions(model,session.enabled).model);
        if(signature===session.signature)return false;
        const prepared=prepareActions(model,session.enabled,nextAction);
        nextAction+=prepared.actions.size;
        session.actions=prepared.actions;
        try{session.wv.loadHTML(renderPanel(prepared.model));session.signature=signature;return true;}
        catch(error){session.actions.clear();throw error;}
    }
    function update(item){
        const session=active;
        if(!session||session.item!==item)return false;
        try{return paint(session,session.getModel());}catch(_){close();return false;}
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
                    const session={item,window:null,wv,getModel,actions:new Map(),signature:null,enabled:typeof wv.onMessage==="function"};
                    if(session.enabled){
                        wv.onMessage("panelAction",key=>{
                            if(active!==session||typeof key!=="string"||!session.actions.has(key))return "Action unavailable";
                            const run=session.actions.get(key);session.actions.delete(key);
                            try{return String(run()||"Action requested");}catch(_){return "Action unavailable";}
                        });
                    }
                    paint(session,model);
                    win=hs.ui.window(frame).titled(true).windowTitle(model.title).closable(true).miniaturizable(false).allowResize(false).level("floating");
                    win.webview(wv);attached=true;
                    session.window=win;active=session;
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
