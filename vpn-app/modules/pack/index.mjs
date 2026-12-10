import {readFile,mkdir,writeFile,copyFile,rename,rm,mkdtemp} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";

const hash=text=>createHash("sha256").update(text).digest("base64");

export async function pack({dist}) {
  const js=(await readFile(join(dist,"vpn.js"),"utf8")).replace(/<\/script/gi,"<\\/script");
  const css=await readFile(join(dist,"vpn.css"),"utf8");
  if (/<\/style/i.test(css)) throw Error("Unsafe style terminator");
  const csp="default-src 'none'; script-src 'sha256-"+hash(js)+"'; style-src 'sha256-"+hash(css)+"'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'";
  const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><title>VPN</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>';
  await writeFile(join(dist,"panel.html"),html);
}

export async function install({dist,target}) {
  await mkdir(target,{recursive:true,mode:0o700});
  const staging=await mkdtemp(join(target,"stage-"));
  try {
    for(const file of ["panel.html","vpn-helper.cjs"])await copyFile(join(dist,file),join(staging,file));
    // Native panel is activated only after both artifacts exist. The helper is backwards
    // safe within this first release; install while the panel is closed.
    for(const file of ["vpn-helper.cjs","panel.html"])await rename(join(staging,file),join(target,file));
  } finally {await rm(staging,{recursive:true,force:true});}
}
