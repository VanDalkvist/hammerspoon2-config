import {loadConnection,MihomoClient} from "mihomo-daemon";
import {MihomoAdapter,VpnService} from "mihomo-daemon/vpn-control";
import {createCommandHandler,parseCommand} from "./index.mjs";

async function main(argv) {
  let result={ok:false,code:"invalid"};
  try {
    if(argv.length!==1||argv[0].length>32768)throw Error("invalid command");
    const command=parseCommand(JSON.parse(argv[0]));
    if(!command)throw Error("invalid command");
    result={ok:false,code:"config"};
    const connection=await loadConnection();
    const client=new MihomoClient(connection,globalThis.fetch,5000);
    const execute=createCommandHandler(new VpnService(new MihomoAdapter(client)));
    result=await execute(command,AbortSignal.timeout(33000));
  }catch{}
  process.stdout.write(JSON.stringify(result));
}
await main(process.argv.slice(2));
