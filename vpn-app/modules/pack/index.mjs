import {readFile,mkdir,writeFile,copyFile,rename,rm,mkdtemp} from "node:fs/promises";
import {join,basename} from "node:path";
import {createHash} from "node:crypto";
import protocol from "../../../modules/vpn-panel/protocol.js";

const iconFiles=["ok","failed","unknown"].map(status=>"internet-"+status+".png");
const hash=text=>createHash("sha256").update(text).digest("base64");

export async function pack({dist}) {
  const js=(await readFile(join(dist,"vpn.js"),"utf8")).replace(/<\/script/gi,"<\\/script");
  const css=await readFile(join(dist,"vpn.css"),"utf8");
  if (/<\/style/i.test(css)) throw Error("Unsafe style terminator");
  const csp="default-src 'none'; script-src 'sha256-"+hash(js)+"'; style-src 'sha256-"+hash(css)+"'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'";
  const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><title>VPN</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>';
  await writeFile(join(dist,"panel.html"),html);
  for(const name of iconFiles)await copyFile(new URL("./assets/"+name,import.meta.url),join(dist,name));
  await writeFile(join(dist,"protocol"),protocol+"\n");
}

export async function install({dist,target}) {
  if((await readFile(join(dist,"protocol"),"utf8")).trim()!==protocol)throw Error("VPN build protocol mismatch");
  await mkdir(target,{recursive:true,mode:0o700});
  const generation=await mkdtemp(join(target,"gen-"));
  let committed=false;
  try {
    for(const file of ["panel.html","vpn-helper.mjs","protocol",...iconFiles])await copyFile(join(dist,file),join(generation,file));
    // Panel, helper and native icons belong to one immutable generation. A single atomic pointer
    // replacement publishes it; old windows retain their original generation.
    const pointer=join(generation,"pointer.tmp");
    await writeFile(pointer,basename(generation)+"\n",{flag:"wx",mode:0o600});
    await rename(pointer,join(target,"current"));
    committed=true;
    return basename(generation);
  }finally{if(!committed)await rm(generation,{recursive:true,force:true});}
}
