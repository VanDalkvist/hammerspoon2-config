# VPN-11 browser product and design review — 2026-12-10

Target: VPN 0.5.0 / mihomo-daemon 0.5.0; production code b526c76cda4370cc08dcd780591b16bb082d0c38, review harness 7d73a86b95dbe9be867f4fa9ce7becbe6d8f2b34. Cloudflare build a501ec2a-3824-4f9a-9bf2-3a8f6f4f3bd0 stopped/success, Chromium 143.0.7499.0, Playwright 1.58.2, serverless Chromium 143.0.4. Browser viewport 370×540 CSS px, DPR 1; synthetic fixture, no real VPN data. Actual packed HTML with CSP and actual bundled helper subprocess against loopback synthetic HTTP controller; emulated WebKit message delivery, no native macOS host. 14 commands, six attempted PUTs (five successful, one deliberately rejected), zero browser page/console errors. Ordinary selection, independent route toggles, AI selection, missing gates, isolated measurement failure, successful measurement, uncertain write and refresh, empty and cold 503 recovery passed. Design lint/production build passed; earlier VPN-10 full suite 40/40, not rerun by this audit command. Audit-only dependency installed in temporary directory; normal CI command restored and read back. No deployment.

## Screenshot evidence
The following JPEGs are exact bytes captured in this run, reconstructed from CI logs, displayed and inspected before committing. Country flag glyphs appear as missing-glyph boxes in this Linux browser; macOS flag rendering is outside the verified scope. Screenshot hashes below are emitted by the browser audit.

### 01-normal-light
Healthy read, both routes off, selected ordinary node visible; 11/16 full rows. Subscription text/count clipped.

![01-normal-light](01-normal-light.jpg)

SHA-256: `178569fa7c7614a9934fc2b8ed155e26a2e5b2d60a91be4b329b6094d821f87b`

### 02-search
Search opens, visible focus ring, filtered Finland row; exact selection confirmed through helper.

![02-search](02-search.jpg)

SHA-256: `e403ea913e8a54307dc5e370691e98a490bdb8c24943a29784079a1a5a9d15cb`

### 03-enabled-dark
Both independent route operations confirmed. Accent state exists; action affordance and state-column alignment weak. AI-selected node is not visible.

![03-enabled-dark](03-enabled-dark.jpg)

SHA-256: `cb67bff3f987739889bcc5a7ad310d321ce725ba8d4a513327fb92bd2225063c`

### 04-routing-settings
AI selection confirmed at synthetic HTTP endpoint. Primary AI server selector buried under technical diagnostics; expanded section consumes extra 130px; 7/16 full ordinary rows.

![04-routing-settings](04-routing-settings.jpg)

SHA-256: `980dcbd79af32c39c21c05bd2410f293ce05efd36c1f06c74daba43c983e9afa`

### 05-missing-gates
Missing route groups visible; ordinary nodes remain interactive and actual selection succeeds. Two generic 'Нет группы' labels provide weak remediation.

![05-missing-gates](05-missing-gates.jpg)

SHA-256: `240ff355b6286585ef7ffefa2cc3caa94de06bb8276ecffdbe8a2eec8c636837`

### 06-write-error
Rejected write, uncertain message and stale disabled controls; previous state retained, refresh recovers. Disabled list difficult to read in dark theme.

![06-write-error](06-write-error.jpg)

SHA-256: `d2f84296be50072c05244ce609518445062a62d4532fbef4c7abac605d9d8d1b`

### 07-empty
Empty state renders with duplicate explanatory text; no concrete next step beyond generic refresh.

![07-empty](07-empty.jpg)

SHA-256: `026b2c8210caeb6b6872d5c4f879d4e7b594ae97f76c318380ea99e2dfaadb17`

### 08-cold-error
HTTP 503 during initial read. Message visible and retry succeeds; header says node not selected although state is unknown.

![08-cold-error](08-cold-error.jpg)

SHA-256: `8b5c883979a01e24b7aebd64cad0e8507029c078f09029d652a2a634fc8d4886`

## Measured layout
| State | First row y | Fully visible rows | Horizontal overflow |
|---|---:|---:|---|
| Normal / enabled | 206 px | 11 of 16 | 0 |
| Search | 250 px | 1 of 1 | 0 |
| Routing settings | 336 px | 7 of 16 | 0 |
| Missing groups | 195 px | 12 of 16 | 0 |
| Failed write | 239 px | 10 of 16 | 0 |

Row height 28 px, route/action buttons 24 px, routing disclosure 17 px. Search input focus visible. Native keyboard navigation, measured contrast, zoom/reflow beyond this viewport, assistive technology and actual WebKit geometry not independently verified. Focus/target size observations are risk notes, not a WCAG compliance claim.

## Product/design findings
- **P2 VPN-11-01:** Route state appears as flat text when off, and selected states use low-salience accent text/row background. State labels align inconsistently between ordinary and AI rows, and jump to far right in missing-gate state. Evidence 01, 03, 05. Use one stable label/action/state grid, supported DS control with clear persistent state and keyboard focus; avoid claiming traffic protection from gate state. 
- **P2 VPN-11-02:** AI server is a primary independent user operation hidden below technical details. Screens 03/04: selected AI server absent from default view; disclosure consumes 130 additional pixels. Put AI current selection and change action alongside AI route; technical details secondary. Avoid an additional service or modal unless actual usability demonstrates need.
- **P2 VPN-11-03:** Subscription native select is clipped in ordinary 370px viewport, hides server count and part of name. Evidence 01–06; no page-level horizontal overflow, which does not establish text fit. Shorten/reflow toolbar, provide full selected label/count and accessible name; icon actions via DS only where discoverable.
- **P2 VPN-11-04:** Missing gates/empty state give repeated generic “Нет группы”, or two nearly identical empty messages. Evidence 05/07. Provide distinct unavailable/empty reasons and actionable next step, preserve working server selection. Actual installed topology is still unverified; no automatic YAML/global mode mutation.
- **P2 VPN-11-05:** Error state uses low-emphasis gray text with stale rows almost illegible; header on cold read failure says “Сервер не выбран” although no observation succeeded. Evidence 06/08. Preserve last known state with clear stale/unknown indicator, a focused error/retry action, readable disabled data, separate read/write/measurement feedback. Existing readback and no-retry invariants remain.
- **P3:** Density improved: 11 fully visible rows, 28 px height. Top chrome 206px / 38.1% of panel; target 130–160px while retaining clear route controls and DS tokens; measure before changing. Search is discoverable via text button and has clear focus, selection highlighted. Avoid compressing below accessible interaction sizes.

## Architecture follow-up (source-derived, not exercised by browser)
- P2 candidate: MihomoAdapter read gates ordinary route availability on valid manual selector; valid general gate with missing ordinary selector disables even switching to direct. Domain policy otherwise allows disable independent of eligible node. Confirm desired safe semantics and reproduce using fixture before changing; actual topology may make this combination impossible. No auto-mode switch. 
- P2 candidate: whole snapshot read still has a shared dependency on successful /providers/proxies response and decoding every subscription. Missing/malformed unrelated provider can prevent route-off operations. Existing fail-closed readback contract is deliberate; verify with targeted fault injection and determine whether independent degraded observation is justified before broadening. Do not mask errors or write without confirmed observations.
- Prior boundaries remain: composition, pure policy, port and physical mapping retained. No production source changed during this audit. Actual user network, native host and independent reviewer remain blocked; full S9 architecture/product acceptance FAIL while P2 findings remain. 
- Test harness failures are not product defects: initial Chromium zip download finished but extraction stalled, build 8b75aca5 cancelled; 2ca8b72d failed ETARGET for nonexistent Chromium 145 package (npm published versions verified); 46b5cd19 captured three screens, failed AI selector assertion before actual completion because the selector had no aria-busy button. Harness changed to wait for delivered helper response, final build succeeds. No hidden deployment, no additional production dependency. 
