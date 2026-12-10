# AI Gate: intended behavior and live verification

Source: [historical installer](https://github.com/VanDalkvist/ultimate-extensions/blob/f3a9d26598692ed7df7284babf50b589b70fc674/extensions/vpn/scripts/install-ai-gate.sh) and [documentation](https://github.com/VanDalkvist/ultimate-extensions/blob/f3a9d26598692ed7df7284babf50b589b70fc674/extensions/vpn/README.md). Historical code only; Ultimate support remains retired. Current [adapter](https://github.com/VanDalkvist/mihomo-daemon/blob/38a6b933946f67b77faee4693c861e064990260a/modules/vpn-control/adapter.ts) changes one existing selector and does not install rules. 
- Installer creates AI-NODES from PROXY.use subscription providers, with empty-fallback REJECT and no explicit DIRECT/static nodes; AI-GATE = AI-NODES / REJECT. Rule mode and first RULE-SET,ultimate-ai-services,AI-GATE; 16 domain entries (OpenAI/ChatGPT/Codex, Claude/Anthropic, Gemini/AI Studio, Perplexity and OpenRouter). Exact list in installer. Matching traffic in Rule mode through functioning Mihomo/TUN is directed to selected AI node or rejected.
- GENERAL-GATE = PROXY / DIRECT. Installer prepends the AI rule and preserves all other rules; it does not rewrite existing ordinary rule targets to GENERAL-GATE. A gate existing in /proxies alone does not establish that active rules use it. If ordinary traffic still targets PROXY directly, switching GENERAL-GATE may have no effect on that traffic. Actual local YAML and loaded rules unknown.
- This is rule-level blocking, no OS-level firewall fail-closed guarantee on daemon crash, TUN failure or direct/global mode. Unlisted domains, DNS/IP routing, previously established connections and rule/provider loading require live checks. No proof of leakage prevention or egress IP from selector confirmation.
 
## Read-only local check
From a checkout of mihomo-daemon, with Node 26 (uses existing public connection/client exports and local .env, does not output secret or subscription URLs):

```bash
(
  cd "$HOME/Projects/mihomo-daemon" || exit 1
  node --input-type=module <<'JS'
import {loadConnection} from 'mihomo-daemon/connection'
import {MihomoClient} from 'mihomo-daemon/client'
const c = new MihomoClient(await loadConnection(), fetch)
const signal = AbortSignal.timeout(10000)
const [cfg,p,r] = await Promise.all(
  ['/configs','/proxies','/rules'].map(path=>c.request(path,signal))
)
const g=p.proxies
const active=(r.rules||[]).filter(rule=>rule.extra?.disabled!==true)
const describe=name=>g[name]?{type:g[name].type,now:g[name].now,options:g[name].all}:null
const aiRule=active.find(rule=>rule.payload==='ultimate-ai-services'&&rule.proxy==='AI-GATE')
console.log(JSON.stringify({
  mode:cfg.mode,tun:cfg.tun?.enable,
  aiGate:describe('AI-GATE'),generalGate:describe('GENERAL-GATE'),
  aiNodeCount:g['AI-NODES']?.all?.length??null,
  aiHasDirect:g['AI-NODES']?.all?.includes('DIRECT')??null,
  aiRuleIndex:aiRule?.index??(aiRule?active.indexOf(aiRule):null),
  generalGateDirectRuleCount:active.filter(rule=>rule.proxy==='GENERAL-GATE').length
},null,2))
JS
)
```

This checks loaded rule/selector facts; no mutation. If aiRuleIndex is null, expected installer rule is absent or disabled; other possible AI rules need inspection. A zero ordinary direct-reference count warrants checking indirect groups/subrules and original rule targets. Source: [Mihomo REST API](https://wiki.metacubex.one/en/api/). This command is supplied for Mac execution; not executed on user's machine.

## Controlled traffic test
Only after checking topology, save original AI state, finish active AI requests, and test fresh unauthenticated HTTPS connections. Select AI Block in panel, use `curl --noproxy '*' -sS -o /dev/null -w 'HTTP %{http_code}\n' --connect-timeout 5 --max-time 10 https://api.openai.com/v1/models` and same for https://example.com. AI should fail (no HTTP response) while ordinary site remains reachable; return to prior AI state and repeat, AI endpoint should return HTTP (401 without key is normal). Use Dashboard Connections/logs to confirm matching rule and chain. Do not send an API key or confidential request. This is a sampled connectivity test, not a proof for all traffic; no daemon shutdown or live changes performed remotely.
