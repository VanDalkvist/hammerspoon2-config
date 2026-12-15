// Bundle private local dependencies as Node source, never execute them in JavaScriptCore.
const {buildSync}=require("esbuild");
const {writeFileSync,renameSync}=require("node:fs");
const {join}=require("node:path");
const root=join(__dirname,"..");
const target=join(root,"modules","pm2-ops.generated.js");
const result=buildSync({absWorkingDir:root,entryPoints:["modules/pm2-ops-reader.cjs"],bundle:true,platform:"node",format:"cjs",target:"node22",write:false});
writeFileSync(target+".tmp","module.exports = "+JSON.stringify(result.outputFiles[0].text)+";\n",{mode:0o600});
renameSync(target+".tmp",target);
