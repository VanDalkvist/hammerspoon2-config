const config=hs.fs.homeDirectory()+"/.config/Hammerspoon2/";
const panel=require("./menu-ui.js").createPanel(hs);
for(const name of ["memory-monitor","clipboard-history","pm2-status","browser-url"]){
    try{
        const flag=config+name+".disabled";
        const disabled=typeof hs.fs.exists==="function"?hs.fs.exists(flag):!!hs.fs.attributes(flag);
        if(disabled){console.log("[Desktop utilities] "+name+" DISABLED");continue;}
        const start=require("./"+name+".js");
        if(name==="memory-monitor"||name==="pm2-status")start(hs,undefined,panel);
        else start(hs);
        console.log("[Desktop utilities] "+name+" LOADED");
    }catch(error){console.error("[Desktop utilities] "+name+" FAILED: "+String(error));}
}
