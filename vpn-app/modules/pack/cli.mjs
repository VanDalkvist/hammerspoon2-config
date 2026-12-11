import {fileURLToPath} from "node:url";
import {pack} from "./index.mjs";
const dist=fileURLToPath(new URL("../../dist",import.meta.url));
if(process.argv[2]!=="build")throw Error("Expected build; use root npm run update:vpn for installation");
await pack({dist});
