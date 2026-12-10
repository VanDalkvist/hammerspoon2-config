import {loadConnection,MihomoClient} from "mihomo-daemon";
import {createVpnController,parseCommand} from "./index.mjs";

async function main(argv) {
  let result={ok:false,code:"invalid"};
  try {
    if (argv.length!==1 || argv[0].length>4096) throw Error("invalid command");
    const command=parseCommand(JSON.parse(argv[0]));
    if (!command) throw Error("invalid command");
    result={ok:false,code:"unavailable"};
    const connection=await loadConnection();
    const client=new MihomoClient(connection,globalThis.fetch,2500);
    const controller=createVpnController({ruleGroup:connection.group,request:client.request.bind(client)});
    result=await controller.execute(command,new AbortController().signal);
  } catch {}
  process.stdout.write(JSON.stringify(result));
}
await main(process.argv.slice(2));
