# VPN microapp — bounded WIP plan

Baseline hammerspoon2-config `67102ce99b084a251b287d6b003b685e0367da96`. Workspace `8e53f197b8adae8641b7375acab989db203a9085`; skills `88c85cb3b3d408d63399696429b9d1b610aab917`; arch-loop `50163b148b9850c14be1db0ae70f2f412d1f66bb`; UI `fe096a5497d82d31294fd179f5168492d32643e0`; daemon `caec9b69256b5523ff3d0b1b9eeeb8ef60e50bad`.

## Context and scope decision

Development stage, MAIN-001, MOD-001, DEP-001, SemVer. Existing Hammerspoon menu-ui uses native WebView, onMessage, evalJSResult; existing Mihomo package owns loopback client and credential resolution. Official API: https://wiki.metacubex.one/en/api/. Fowler: https://martinfowler.com/articles/injection.html and https://martinfowler.com/bliki/MonolithFirst.html. Separate configuration and use; one local composition; no permanent HTTP service.

- P1: credentials must stay host-only; fixed operation allowlist and private env via existing client.
- P1: avoid stale selection and false success; fresh read before mutation, verify after, no automatic retry.
- P2: panel layout must keep long lists accessible and controls visible; Vanya UI shared components, normal document scroll, search.
- P2: preserve unrelated panels/install; explicit optional asset setup, no idle process.
- Blocker: Mihomo package version 0.1.0 lacks observed v0.1.0 tag; release range cannot be verified in this host. UI v5.0.3 tag is accessible. No network npm install, device or independent reviewer execution available. Scope READY for isolated source WIP only; runtime acceptance BLOCKED. No daemon restart, config/profile rewrite, TUN mutation, new persistent service, or old dashboard removal.
- Plan review: bounded to observable state and manual selection/mode; transport owns timeout, UI owns state, root wires dependencies. Keep existing menu code unaffected. Do not activate native module without installed assets.

## Slices

- [x] Pure controller use case and tests for mode, group, membership, readback and uncertainty.
- [x] React panel with shared Vanya UI controls; native bridge with serialized requests and bounded output.
- [x] Optional build/package/install source; explicit local assets, no secrets. Preserve existing installs. Actual dependency install remains blocked.
- [ ] Readback, independent architecture/product review, local build/UI pipeline/device smoke. Record actual status in ledger.

## Checkpoint

Source WIP commits: `451c02049aa80e317128e5607c0359ed47e060f8`, `e8415bb812e2ef7f093c2c56ca553899b160972f`, `8c3f81bd8e4f9b4ded518e67178ec9fa9cf2cc91`. Root version 0.3.0; optional app 0.1.1. Synthetic test outcome: 13/13 PASS on exact six read-back blobs (shared panelFrame extracted from existing source; Hammerspoon API simulated). S9 independent architecture/product and UI pipeline remain NOT_VERIFIED. No live daemon or device mutation. Next gate: published provider tag, authenticated Mac npm install/build, design verification and native read/selection/mode smoke. See review log.

## VPN-02 corrected scope after self-review

Owner requested existing VPN-client subscription and server semantics. Supersedes the original one-flat-selector / Global mutation assumptions; see [review log](../../arch-improvement/review-log.md), VPN-02. Preserve native Hammerspoon delivery and React/Vanya UI. Public API behavior only; private client source stays private.

- [ ] Resolve common owner and public contract for subscription discovery and selection, preferably an explicit module in the existing daemon integration package; validate the two actual consumers.
- [ ] Port and independently test live provider projection: GET /proxies plus GET /providers/proxies, configured Selector membership, supported leaf proxies, unknown/history latency, verbatim Unicode names, configured ungrouped nodes. Never return subscription URLs or raw configuration.
- [ ] Preserve selection in Direct, explicit server choice enables Rule, and Power changes runtime Rule/Direct only. Preserve observed Global mode on select; keep mode and selector distinct. Confirm actual writes with readback; test partial and unknown outcomes. No service/config/TUN mutation, subscription importer or background polling added by this slice.
- [ ] Replace Hammerspoon duplicated REST/business logic with the shared public capability; render subscription picker and server list in Vanya UI. Do not import existing host-specific UI.
- [ ] Fix helper bundling, generation installation, dependency publication/resolution and UI adoption; run actual build, Vanya UI gates and device read-only smoke. Use a scripted controller for mutations.
- [ ] Convert RED review probes into real green contract tests; run both consumers' relevant checks and independent architecture/product review. Keep existing VPN working until acceptance.

## VPN-03 — revised source-owner scope (2026-12-10)

Reference refreshed: public Ultimate extension `VanDalkvist/ultimate-extensions@c9a1b24b38ea653d1781de764baa43991c359f26`, extensions/vpn/{README,contracts,adapter,service,controller}. Current public extension supports independent GENERAL-GATE, AI-GATE and AI-NODES and explicitly restores rule mode on gate action. Earlier reference had rule/direct toggle. **Do not implement global Direct or Global commands in the new panel**: they can bypass AI routing rules. Live configuration is not observable in this environment. Missing gate configuration will be reported; no installer/rewrite/restart invoked.

Architecture baseline ai-meatbags/arch-rules 1.1.1 @ 7071d05cb9c099e42f3923111700401cc0dbfe65; local workspace MAIN-001, MOD-001, DEP-001, SemVer. AP-010/011/014/018/020/021/025/074: shared module in existing provider, narrow injected VpnPort, host composition and UI stay separate; AP-012/017/026/042/043/044: bounded validated inputs and projections, no credentials or arbitrary REST in UI; AP-032/034: explicit commands and host-owned serialization; AP-075/076: actual loopback contract test before runtime acceptance. UI state and design gates AP-051/052/054/068/069 remain required. Full catalog disposition and independent reviewer execution are incomplete; acceptance blocked. Relevant primary sources: https://martinfowler.com/articles/refactoring-dependencies.html and https://martinfowler.com/articles/injection.html; split presentation/domain/data and configure dependencies outside the use cases. A permanent local service adds an unnecessary lifecycle.

Scope filter: READY for bounded source changes and synthetic/local HTTP checks; real deployment and independent acceptance BLOCKED. Current public extension is a real consumer of the same provider; share common logic and update its dependency and imports, preserving host UI and settings. The older private standalone client's active runtime is unconfirmed; its different rule/direct contract must be migrated only with explicit evidence of intended gate behavior; do not silently change its live contract. Existing BB untouched.

- [x] Provider: public vpn-control API; projection and gate-aware service on injected port; scripted HTTP contract tests PASS.
- [x] Consumer: Hammerspoon helper uses public API, React subscription and node selection, independent ordinary/AI toggles, no global mode mutations; keep stale data explicit; actual native build remains gated.
- [x] Current Ultimate public source: consume shared logic, no duplicated provider projection/use case; preserve UI/host queue. Gitlink readback PASS; SDK typecheck and suite pending.
- [x] Delivery source: ESM-consistent Node artifact, single atomic generation pointer, strict Vanya UI config and published provider v0.2.1 tag; no unverified fallback.
- [ ] Actual package install, build, compiled CSS, browser and native acceptance.
- [x] Record exact source readback and 21 executed checks (8 provider, 13 Hammerspoon including CLI/HTTP). No live VPN mutations.
- [ ] Independent architecture and product review, full catalog disposition, SDK typecheck and full target suites.

## VPN-04 — Cloudflare CI and re-review

- [x] Add source-owned `npm run ci:vpn`, public HTTPS dependency resolution scoped to ephemeral build, actual bundle smoke and packed asset verification.
- [x] Distinguish observed route selection and degraded node, label AI REJECT explicitly.
- [ ] Owner creates isolated `hammerspoon-vpn-ci` Worker/Builds target; agent verifies nondeploying settings and triggers exact main SHA once. Existing production resources unchanged.
- [ ] Read actual build logs, test/build status and dependency receipt; fix observed deterministic failures. Preserve Mac native acceptance as a separate gate.
- [ ] Review cross-host concurrent mutations, real browser/Ultimate SDK and independent S9 evidence before accepting.

## Owner correction — native one-off CI
Use the existing provider build infrastructure and ordinary package commands directly. Remove the dedicated CI orchestration script. Keep the actual artifact tests and all product build commands. No new worker/application, no deployed VPN surface.

## VPN-05 — blank native WebView
Mac owner screenshot: native VPN window visible, background painted, no React content. Mac install 0.2.4 completed design lint, Vite and helper build. CI 33b1b01c had static CSP and helper assertions, no UI execution. P1 blank UI; P2 missing executable UI bootstrap check. Fix-now scope: build config and UI startup evidence only; keep native bridge, provider, layout, routes and CSP. No new service or CI orchestration. Vite 8 library mode preserves process.env (https://vite.dev/guide/build#environment-variables); JSX automatic transform via oxc (https://vite.dev/guide/migration.html). Root cause hypothesis: browser-only globals absent and/or classic JSX in DS source. Actual native exception not yet captured. Scope READY for isolated reproduction and minimal fix; real native acceptance blocked pending owner smoke. Arch workflow 50163b148b9850c14be1db0ae70f2f412d1f66bb, existing context map and AGENTS unchanged; Vanya UI v5.0.3 useTheme and components inspected. No visual redesign.
- [ ] Add regression test executing exact packed HTML in a browser-like DOM without Node globals, with injected synthetic bridge. Capture red evidence on baseline native CI. jsdom is already used by DS; dev-only dependency. CSP checked independently by existing test; jsdom cannot prove native CSP or geometry.
- [ ] Fix confirmed configuration cause; explicitly set React JSX runtime when required. Re-run same test and native CI, no runtime polyfill or weakened CSP.
- [ ] Record outcome, user native smoke, residual browser/native gaps. No real VPN operations.

## VPN-06 — capability isolation and compact menu (approved)
Baseline: Hammerspoon 8279eca, provider 86dc958 (v0.2.1), Ultimate public f3a9d26 pinned old provider, private standalone 686de78 old Rule/Direct contract; active live gate topology unknown. Native screenshots after v0.2.5 show successful read, blocked selectors and oversized UI. No private screenshot or node data in git. Scope READY: P1 independent capability policy and selector-only action for partial layout; P2 compact React consumer using Vanya UI sm ActionButton/toolbar SelectField/SearchField, no design-system fork. Architecture map previous AP-010/011/014/018/020/021/025/074 + AP-032/034/075/076, MOD-001; Fowler DI and presentation-domain separation. Domain owns capabilities, reasons, observed route state; adapter maps controller DTO; UI only consumes semantic state and dispatches fixed commands. Preserve existing coordinated selection behavior for fully configured gate layout. For partial layout, select updates only manual selector, preserves mode and gate selections; no implicit global Direct/Global, YAML changes, daemon lifecycle or speculative legacy semantics. Route toggles individually validated; restore Rule only with full known layout, otherwise require already-Rule. AI disable allowed when AI gate is valid even without an eligible node; enabling requires valid selected subscription. Unknown route state remains explicit. Verify readback and preserved other routes. No change to private Ultimate; public pinned consumer migration separate (new provider minor). Existing cross-host race remains open. Plan review: bounded to provider and Hammerspoon; no new runtime services or new CI machinery. Live layout evidence required before enabling unsupported gate controls.
- [x] Red: real packed helper on synthetic missing-gates controller should select node, preserve Rule, never mutate gates/mode. Assert capabilities. Existing full-layout scenario retained.
- [x] Provider v0.3.0: domain capability projection + per-operation checks, exact HTTP tests including one missing gate, invalid AI selection, non-Rule partial, full layout preserved. Publish semver tag and verify actual installed version; no compatibility fallback. Hammerspoon consumes new contract.
- [x] Compact UI: one current node row, one compact action per available route, explicit unavailable state with concise reason, diagnostics disclosure, native toolbar subscription, search on demand, aligned list and feedback. Keep read/probe/errors usable; maintain focus/keyboard and no overlay. Actual packed startup and interactions with synthetic bridge including partial capabilities, plus existing CSP/CLI/unit tests. Existing UI baseline supplied by owner, native geometry still requires smoke.
- [x] Native Cloudflare CI red/green, monitor terminal state, record logs and exact version; no deploy. Full independent/macOS acceptance remains open until verified.

## VPN-08 — single supported client, explicit operations, deletion research
Owner decision: Ultimate VPN support retired (both former consumers are frozen; no repo deletion or live uninstall authorized). Active target Hammerspoon only. BB and unrelated desktop modules unchanged. Source baseline Hammerspoon 85292c5; mihomo-daemon ea36b59 / 0.3.0. Workspace f4cfa2278e7d6a3aa6246cca8b53d56b5da2954e (MAIN-001, Development-first, MOD-001, NATIVE-001); workflow arch-loop 50163b148b9850c14be1db0ae70f2f412d1f66bb. Prior context/ledger and actual trees/manifests/entrypoints reviewed. Native live topology and independent S9 reviewer unavailable, do not claim native acceptance. Existing native host serializes requests per instance; external processes cannot be serialized by this app. Reduce each mutation to one native PUT; no new lock daemon. 
Research: native API https://wiki.metacubex.one/en/api/ (GET configs/proxies/providers, PUT selected proxy, group delay); Mihomo owns state/latency. Fowler https://martinfowler.com/bliki/PresentationDomainDataLayering.html and https://martinfowler.com/articles/refactoring-dependencies.html: service owns domain policy, adapter translates facts; no redundant adapter logic. Legacy discovery source inventory and production references (Knip unavailable, no install). Three candidates:
1. Delete setMode/restoreRule/coordinatedLayout, effect-array orchestration and implicit AI mirror/gate activation. Explicit independent selection (ordinary and AI) and route commands, one native mutation, mode preserved. Route changes require Rule and individually valid gate; no global mode changes in any layout. AI node selection retained as explicit separate operation in collapsed diagnostics, eligible subscription only. Preserve ack reconciliation, no retry.
2. Delete redundant enabled/aiEnabled/issue/version/aiProxy and raw gates from public snapshot, policy application in adapter and route-state presentation wrapper. ObservedVpnState is port facts; service projects a single public Snapshot with route intent/capability and eligible AI selection. No /version request for each panel read; existing runtime readiness remains separate. Reserved selector aliases rejected at domain boundary. Malformed optional groups do not disable independent manual selection. Narrow typed gate targets.
3. Remove current Ultimate support claims/consumer compatibility constraints in active docs; preserve old repos/history and BB. No automatic migration or live configuration writes. Keep bridge/atomic artifact installation, native selector operations, latency and independent errors; these are exercised by tests.
Scope READY bounded to provider+Hammerspoon and existing CI. Live route topology, actual native render/write, external writer and independent acceptance remain blocked. No custom infrastructure. Product decision made in scope: explicit manual select preserves mode/gates in all layouts; explicit AI choice in diagnostics; no automatic enable after select. 
- [x] Red at exact prior provider: packed helper selection changes only PROXY and preserves AI/gates/mode even full configuration. Existing red/green evidence retained.
- [x] Provider 0.4.0: split facts/public projection, single mutation service and per-command policy; tests for all independent actions, direct/global no writes on route toggle, invalid/alias and malformed optional groups, ack uncertainty. Verify tag.
- [x] Hammerspoon: update contract and native whitelist, remove route-state.js and tests (replace with actual packed interaction), explicit route actions/labels, separate probe error, no bogus stale after isolated probe failure, AI selector in diagnostics. Test actual click/pending/recovery, filtered search, selection, route actions. 
- [x] Cloudflare terminal red/green, installed provider tests, design lint and packed interactions. Review diff, retain audit/deletion evidence, update docs. No deployment.

VPN-08 terminal CI: 35/35 product checks PASS at b1c0fb3; native and independent review remain open; see VPN-08 ledger. Ultimate support retired, registry updated.
