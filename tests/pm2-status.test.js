const assert=require("node:assert/strict");
const start=require("../modules/pm2-status.js");
function verify(start,assert){
    const commands=[],timers=[],item={setTooltip(){},setMenu(rows){this.rows=rows}};
    const hs={menubar:{create:()=>item},timer:{doAfter:()=>({stop(){}}),doEvery:(n,fn)=>timers.push(fn)},task:{create(bin,args,finish,unused,stream){
        commands.push(args[1]);
        return {start(){stream("stdout","2\n");finish(0)},closeInput(){},kill9(){},isRunning:false};
    }}};
    start(hs);
    assert.equal(commands.length,1);
    assert.ok(!commands[0].includes("jlist"));
    assert.ok(commands[0].includes("/bin/ps"));
    assert.equal(item.title,"PM2 2");
    timers[0]();
    assert.ok(!commands[1].includes("jlist"));
    assert.equal(item.title,"PM2 2");
}
verify(start,assert);
console.log("PM2 passive menu checks PASS");
