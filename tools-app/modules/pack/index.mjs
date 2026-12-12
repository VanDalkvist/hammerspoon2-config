import {readFile,mkdir,writeFile,rename,rm,mkdtemp} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import protocol from "../../../modules/tools-manager/protocol.js";
const marker="<!doctype html><!-- tools-manager:"+protocol+" -->";
const hash=text=>createHash("sha256").update(text).digest("base64");
export async function pack({dist}){
  const js=(await readFile(join(dist,"tools.js"),"utf8")).replace(/<\/script/gi,"<\\/script");
  const css=await readFile(join(dist,"tools.css"),"utf8");
  if(/<\/style/i.test(css))throw Error("Unsafe style terminator");
  const csp="default-src 'none'; script-src 'sha256-"+hash(js)+"'; style-src 'sha256-"+hash(css)+"'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'";
  const html=marker+"<!-- self-capture:1 -->"+'<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><title>Tools Manager</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>';
  await writeFile(join(dist,"panel.html"),html);
}
export async function install({dist,target}){
  const html=await readFile(join(dist,"panel.html"),"utf8");
  if(!html.startsWith(marker))throw Error("Tools Manager protocol mismatch");
  await mkdir(target,{recursive:true,mode:0o700});
  const generation=await mkdtemp(join(target,"stage-"));
  try{
    const staged=join(generation,"panel.html");
    await writeFile(staged,html,{mode:0o600,flag:"wx"});
    await rename(staged,join(target,"panel.html"));
  }finally{await rm(generation,{recursive:true,force:true});}
}
