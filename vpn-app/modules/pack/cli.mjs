import {homedir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {pack,install} from "./index.mjs";

const dist=fileURLToPath(new URL("../../dist",import.meta.url));
const target=join(homedir(),".config","Hammerspoon2","vpn-panel");
if(process.argv[2]==="build")await pack({dist});
else if(process.argv[2]==="install")await install({dist,target});
else throw Error("Expected build or install");
