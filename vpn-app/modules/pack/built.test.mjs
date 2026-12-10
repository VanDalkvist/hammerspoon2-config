import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dist=new URL("../../dist/",import.meta.url);
const sha=value=>createHash("sha256").update(value).digest("base64");
test("production HTML contains the exact CSP-authorized script and stylesheet; font assets are local inline data",async()=>{
  const html=await readFile(new URL("panel.html",dist),"utf8");
  const script=html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];
  const css=html.match(/<style>([\s\S]*?)<\/style>/i)?.[1];
  assert.ok(script&&css,"packed bundle must contain both assets");
  assert.ok(html.includes("script-src 'sha256-"+sha(script)+"'"));
  assert.ok(html.includes("style-src 'sha256-"+sha(css)+"'"));
  assert.ok(html.includes("default-src 'none'"));
  assert.ok(html.includes("font-src data:"));
  assert.ok(css.includes("Manrope"),"Manrope CSS is absent");
  assert.match(css,/url\(["']?data:(?:font\/|application\/)/i);
  for(const match of css.matchAll(/url\(\s*["']?([^\s)"']+)/gi))
    assert.ok(match[1].startsWith("data:")||match[1].startsWith("#"),"non-inline stylesheet asset");
  assert.doesNotMatch(html,/<script\b[^>]+src\s*=/i);
});
