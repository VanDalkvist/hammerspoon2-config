# VPN-12 — browser verification
App 0.6.1, root 0.8.1 at e70e466f269cecda08daec5e4f1d1822f6b44340, provider v0.5.1 at 38a6b933946f67b77faee4693c861e064990260a. Cloudflare f9bda56f-e432-4b75-844f-1d9990b405ea stopped/success, 21 provider + 5 native + 11 unit + 4 built = 41 tests; 4 additional DS harness self-tests, zero source lint findings. Chromium 143.0.7499.0; actual packed HTML and helper with synthetic loopback controller and emulated WebKit bridge. Paginated CI logs include AUDIT_RESULT happy/empty/recovery true, 14 commands, six attempted PUTs (one intentionally rejected), zero console/page errors. No deployment. 
Baseline VPN-11 first row y206 / 11 visible. First candidate 0.6.0 y314 / 8 visible was rejected for density, despite green behavior; compact 0.6.1 y249 / 10 visible, row height 28, viewport 370×540, no horizontal overflow in all nine captures. Added actual geometry gate <=250 and >=10 rows. Tradeoff: 43px more top space than original to show independent AI selection and explicit choices; native AI selected text may clip long names in compact column (full option/title available), keyboard/contrast/native WebKit not fully verified. Linux missing flag glyphs are environment-specific. Source-only dependency mapping still adapter-owned; no runtime dependency additions, new service, direct UI HTTP, or live config changes.
 
## 01-normal-light
Explicit route choices, count visible; 10/16 full ordinary rows.

![01-normal-light](01-normal-light.jpg)

SHA-256: `39838556bdaa85bf15b50e362cce43c3af63c29585fa11d8317dd2ff6d5ff75d`

## 02-search
Search and focus.

![02-search](02-search.jpg)

SHA-256: `10d9bdcd9b6bf04eb8bb42598b40a2971ef8651350a1beafe1ebed74d4973ba8`

## 03-enabled-dark
Independent selected route states.

![03-enabled-dark](03-enabled-dark.jpg)

SHA-256: `4e4e391764e7ba5253954cc4364420083027576c4bbf9eb4fb5612119269f21c`

## 04-ai-selection
AI selector works without disclosure. Narrow native selector can clip long name; full title/native menu retained.

![04-ai-selection](04-ai-selection.jpg)

SHA-256: `a1c0e47b9f31a18942b61534e5df098e5083192b3e141bb1cffb2fb5bd520a89`

## 04b-diagnostics
Secondary technical information and explicit live-traffic limitation.

![04b-diagnostics](04b-diagnostics.jpg)

SHA-256: `99d33cfeae2516e597641bbb4ff27da5637f5327a2c3231c871a25eb27d0f5db`

## 05-missing-gates
Manual selection remains available; missing route hints.

![05-missing-gates](05-missing-gates.jpg)

SHA-256: `4c80dbde86cde6c2e61ba525d0f49e04c3cb322833cd5ce3031f0041284b80ff`

## 06-write-error
Explicit stale alert and prominent refresh; aria-disabled read-only rows retain greater readability (no contrast compliance claim).

![06-write-error](06-write-error.jpg)

SHA-256: `978824de093f255b8a16b419af7ce8d7501042bfcbc75f3ff0e732837ea9f672`

## 07-empty
Actionable empty state.

![07-empty](07-empty.jpg)

SHA-256: `c161e943e8d7b0c56779362f6134990a27ab097a4b3efb5daffe6958c937be22`

## 08-cold-error
Unknown state, retry; no fabricated selected server.

![08-cold-error](08-cold-error.jpg)

SHA-256: `a5eead7428f63dd490de8381b3b1f31b36f30454391496e3eaaed6e70ef576d6`

