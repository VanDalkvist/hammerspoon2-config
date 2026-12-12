import {fileURLToPath} from "node:url";
import {homedir} from "node:os";
import {join} from "node:path";
import {pack,install} from "./index.mjs";
const dist=fileURLToPath(new URL("../../dist",import.meta.url));
if(process.argv[2]==="build")await pack({dist});
else if(process.argv[2]==="install")await install({dist,target:join(homedir(),".config","Hammerspoon2","tools-manager")});
else throw Error("Expected build or install");
