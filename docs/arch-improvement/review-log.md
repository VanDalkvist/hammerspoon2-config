# Architecture improvement ledger

## Cycle VPN-01 — 2026-12-10 — local React panel

### Context
- Source baseline `67102ce99b084a251b287d6b003b685e0367da96`, main. Plan: [VPN microapp](../superpowers/plans/2026-12-10-vpn-microapp.md).
- Workspace MAIN-001, MOD-001, DEP-001, Development-first and SemVer. Exact workflow and provider source revisions in plan. Existing native panels and existing Mihomo daemon preserved.
- Fowler (Dependency Injection, Monolith First): separate configuration from use, keep composition local. Existing public client and credential loader injected into controller. Alternative permanent local web server rejected: additional lifecycle without a demonstrated requirement.
- User intent: convenient VPN selection from Hammerspoon. First slice chosen: current selector, search, Rule / Global / Direct, TUN observation. No latency probes, profile import, TUN mutation, service lifecycle or dashboard retirement.
- Scope-filter decision: isolated source WIP READY; runtime/UI acceptance BLOCKED. Context recovery from Git; complete local workspace and independent executor unavailable.

### Findings and decisions
- P1 credentials crossing WebView boundary — fix-now. Existing server-only package; fixed read/mode/select command allowlist; sanitized projection; inline local bundle, CSP, no remote web resources.
- P1 stale or uncertain selection — fix-now. Validate fresh mode, group, membership; reconcile write acknowledgement by readback, no retry. Disable mutation after uncertain/stale result until refresh. No-op same selection.
- P1 concurrency across close/reopen or timeouts — fix-now. Native retains ownership until task exits, reply bound to original window, UI correlates request ID and serializes.
- P2 inaccessible list / state flicker — fix-now source. SearchField, Badge, ActionButton, Divider, shared theme/tokens; normal document flow, wrap long names, no overlay; pending/focus state separated. Actual rendering NOT_VERIFIED.
- P2 provider distribution — blocked. Package version 0.1.0 at `caec9b69256b5523ff3d0b1b9eeeb8ef60e50bad`; `v0.1.0` fetch returned 404. Vanya UI `v5.0.3` package fetch succeeded. Declared major Git SemVer ranges; no unapproved SHA override or fabricated lockfile. No compatible provider tag confirmed.
- P2 native build and device — blocked: remote container cannot resolve github.com; Node 22.16.0, no npm cache or macOS/WebKit Hammerspoon. Gitleaks unavailable; source inspection only. No package installation, compiled CSS, browser/design receipts, actual Mihomo call, or independent reviewer run.
- Logged only: no automatic latency probing; no process restart; no extra server/daemon; no broad refactor of existing menu renderer. Optional isolated package leaves current install path intact.

### Verification
- Source readback from `8c3f81bd8e4f9b4ded518e67178ec9fa9cf2cc91`. Local copies matched Git blob SHAs for controller `0193902d1c47646add732a1001258d54ef7b5f51`, controller test `4cd67b498a5200642dd3c5c1b212dfd1bdc7c488`, native `565bd8cbe6379c0a9dc774a6ab738fb1b6a74440`, native test `726121bfb08a4cee2c146618ffafb295820ddfae`, bridge `52b49b9674e29c5f8e6093c6565be4e6f953c8be`, bridge test `63a963950c24d21686e4781431982c1c4022e628`. Existing panelFrame copied verbatim as isolated dependency; native APIs mocked.
- `node --test index.test.mjs tests/vpn-panel.test.js ui/bridge.test.js` in isolated local test directory: **13 passed / 0 failed** (6 controller, 4 native, 3 browser bridge). Synthetic evidence only; not full repo execution.
- UI component exports checked against Vanya UI source; CSS build, font rendering, theme, scrolling, 320px and keyboard smoke NOT_RUN. Baseline is new surface; existing shared panels preserved in source, runtime regression NOT_VERIFIED.
- S9 architecture independent circuit NOT_RUN; product independent circuit NOT_RUN; UI-13 NOT_VERIFIED. Overall acceptance **BLOCKED / source WIP**. Native module only registers after both local generated artifacts exist. No deployment, no device changes or VPN mutations.

### Residual risks
- Need provider release tag, exact installed dependency lock, full build and UI gate, actual Hammerspoon message delivery and mode/selector acceptance. Existing native panel test surface not rerun as a full checkout.
- Installation of an updated asset pair requires closing the panel. Future independent release evidence should address atomic asset replacement if update interruption becomes a real failure mode.
- No claims about internet connectivity from controller status.

### Learning
- Verify provider SemVer tags before adding a consumer and distinguish synthetic bridge tests from actual WebKit/device evidence. Do not silently adopt an unreleased provider commit as a version range.

## Cycle VPN-02 — 2026-12-10 — author self-review, reference client parity

### Scope and context
Review-only of main `b3a3b6020610185d6e01ff59501b2a15d6053df6`. Owner requested reuse of an existing client's source-backed subscription/server behavior; retain React and Vanya UI. Reference source was read via authenticated GitHub at its exact revision, including contract, adapter, service and HTTP tests. Private source code and references are not reproduced in this public ledger. Public protocol: https://wiki.metacubex.one/en/api/ . Workflow arch-loop `50163b148b9850c14be1db0ae70f2f412d1f66bb`; workspace MOD-001, MAIN-001, DEP-001, development-first. The source-owned provider is `mihomo-daemon`. No live mutations, no production or runtime code changes in this review.

### Findings
- [P1] V02-01 Missing subscription projection. Evidence: controller/index.mjs:29–42 never requests /providers/proxies; returns raw selector names without provider membership or latency. Actual RED test: provider endpoint not queried. Impact: no subscription selection, potential synthetic DIRECT/REJECT or group entries presented as servers. Fix-now: share provider projection, filter against manual configured selector, exclude system pseudo-proxies and synthetic Compatible providers, include configured leaf nodes, preserve original names and history latency (unknown = null).
- [P1] V02-02 Direct hides all servers. Evidence: controller/index.mjs:35 and UI main.jsx:79. Actual RED: selector disappeared. Existing client keeps subscriptions when disabled; explicit selection enables rule only from direct. Fix-now: use established select/power contract and test partial writes.
- [P1] V02-03 Wrong selector in global mode. Evidence: controller/index.mjs:36. RED: GLOBAL !== PROXY. Existing client reads the configured selector consistently and preserves observed global mode on selection. Fix-now: keep configured group, distinguish selected configured node from actual routing, avoid adding a new Global mutation without need.
- [P2] V02-04 First choice disabled. Evidence: controller/index.mjs:23–24. RED: valid Selector with candidates and null now is not selectable. Fix-now: validate membership on mutation; handle no selected node and empty provider list separately.
- [P1] V02-05 Deterministic bundle incompatibility. Evidence: vpn-app/package.json:11 chooses esbuild --format=cjs; controller/cli.mjs:18 uses top-level await. Official esbuild docs https://esbuild.github.io/content-types/#javascript confirm bundling top-level await requires ESM. Fix-now: make helper entry async without top-level await or choose a consistent ESM artifact and update every consumer; run actual build. Local build NOT_RUN.
- [P1] V02-06 Dependency delivery remains blocked. The expected daemon v0.1.0 tag was missing in prior checkpoint. This host's git ls-remote --tags fails to resolve github.com; other matching tags and actual npm resolution remain UNKNOWN. Fix: source-owner normal SemVer publication, verify tag and install; no arbitrary SHA fallback.
- [P1] V02-07 MOD-001 consumer port violation and duplicated behavior. Evidence: controller/index.mjs:27–69 directly constructs REST paths/verbs and parses upstream DTOs inside application use case; existing client already has separate adapter, use-case and domain port. Two concrete UI consumers justify a common provider-facing VPN-control module. Fix-now: promote existing protocol mapping and use-case semantics to one host-neutral public package/module; preferred owner mihomo-daemon subject to ownership/source review, keep host-specific queues, UI and composition outside it. Use explicit typed/injected use-case port. Do not copy private source into public repos or create an additional service. Change Ultimate's existing consumer only within a verified integration slice.
- [P2] V02-08 Asset pair replacement can be interrupted between helper and HTML renames (pack/index.mjs:16–24), leaving mixed versions. Fix-now: install a complete generation and switch a single pointer, validate old/new failure cases. Keep an install command with explicit failure reporting.
- [P2] V02-09 Incomplete UI contract and misleading stale status. UI main.jsx:23 clears error before refresh succeeds while showing last state as available; absent actual browser/keyboard/layout/theme/font evidence and no adopted Vanya UI receipt. Fix-now: separate stale data, availability and pending actions; verify visual and compiled CSS gates. Full product journey not executed.
- [P2] V02-10 Prior verification receipt not independently recoverable here. Corrected fresh scope below; don't equate synthetic checks with completed UI. Remaining native/bridge suites NOT_RUN in this review. Independent review circuits remain NOT_RUN.

### Fresh execution
- Node v22.16.0. Reconstructed controller and original tests from exact Git blobs; git hash-object matched `0193902d1c47646add732a1001258d54ef7b5f51` and `4cd67b498a5200642dd3c5c1b212dfd1bdc7c488`.
- `node --test index.test.mjs`: 6 PASS, 0 FAIL. The first existing test explicitly enforces removal of group in Direct, contradicting the corrected requirement.
- `node --test review.test.mjs`: 0 PASS, 4 FAIL. RED repro retained as [vpn-02-parity.review.mjs](vpn-02-parity.review.mjs) with repository-relative import. It is intentionally excluded from the default green suite until remediation changes the contract; replace with normal acceptance tests in repair slice.
- Local GitHub DNS resolution failed, package install/build and actual native/WebKit journey NOT_RUN. The prior 13/13 is a historical reported result; this cycle independently establishes only the six original tests and four new failures.
- S9 architecture verdict FAIL; product gate NOT_RUN, acceptance FAIL. No independent reviewer available. No remediation claimed.

## Cycle VPN-03 — 2026-12-10 — shared service repair

### Scope and architecture
Public reference Ultimate extensions at `c9a1b24b38ea653d1781de764baa43991c359f26` establishes independent GENERAL-GATE and AI-GATE semantics. Fowler: https://martinfowler.com/articles/refactoring-dependencies.html and https://martinfowler.com/articles/injection.html . Presentation/domain/data separation and explicit composition; provider owns Mihomo projection and routing use cases. Host queues and delivery stay host-owned. Rules baseline ai-meatbags/arch-rules 1.1.1 at `7071d05cb9c099e42f3923111700401cc0dbfe65`; AP-010/011/012/014/017/018/020/021/025/074 bodies reviewed. Full rule disposition remains incomplete. Earlier VPN-02 global-mode assumptions superseded by current public gate contract. No global Direct/Global write, no new daemon, no YAML/TUN/service changes. Private standalone legacy client remains unchanged pending confirmation of its active runtime contract.

### Source delivery
- mihomo-daemon: `ee741e2fbe9bddde8fdb44a2eb61d0824ce427ad`, `86dc95814a08dccd5a092cb9eae8dc15c7fcad2d` (0.2.1). Shared vpn-control public capability; typed injected port; exact gate validation; distinguish subscription and configured nodes; authoritative enabled/aiEnabled/controlsReady; stop partial writes, confirm observed outcome. Source published through existing SemVer publisher: tag v0.2.1 package and service/adapter/contracts blobs match main.
- Hammerspoon: `a450c1a9603f75ba62322cdc0ab21a799f11bdda`, `178cb62ba050c5931581a60f2b48c640d523ab3f`, `d589e4acebaa0fff915cc2e29db2020fe86f094b` (root 0.4.2, app 0.2.2). Thin helper, subscriptions/search/pings, separate toggles, explicit stale state, ESM, atomic generation pointer, strict Vanya UI config, local fonts and source/compiled CSS build gates.
- Ultimate public: `de184e3ee4d009f487b3d31e84132d6c6fd28b62`, `a562a8079d025259931ad0ec83f1af961bedea6a`, `f3a9d26598692ed7df7284babf50b589b70fc674` (0.2.2). Existing public client consumes provider gitlink at 86dc958; duplicated adapter/service removed; host queue and Solid UI retained; authoritative route flags and disabled mutations for invalid configuration.

### VPN-02 disposition
- V02-01/02/03/04: source fixed; real HTTP contract tests PASS, including Direct with empty selection, subscription filtering and Rule restoration after gate preparation.
- V02-05: ESM source corrected; actual bundle NOT_RUN.
- V02-06: release tag exists and exact source blobs checked; native npm resolution NOT_RUN (container DNS).
- V02-07: shared public module and both public host consumers wired; source CLI walking skeleton PASS; Ultimate SDK typecheck and full suite NOT_RUN.
- V02-08: atomic asset generation install tested on local filesystem PASS.
- V02-09: stale state and design build gates wired; actual lint/build/visual/browser/native acceptance NOT_RUN.
- V02-10: exact fresh source/HTTP evidence below; independent circuits NOT_RUN. Historical failing probes remain available at `dec073a05c1d130f834294a092632546f4306387`, replaced by regular tests in current source.

### Executed verification
Node 22.16.0, isolated reconstructed trees with file contents checked by Git blob hashes; not full repository checkouts and not Node 26 target.
- Provider: `node --experimental-strip-types --test --test-timeout=30000 modules/vpn-control/control.test.ts` — 8 PASS. Real local HTTP, scripted controller, no live Mihomo.
- Hammerspoon: `node --test tests/vpn-panel.test.js vpn-app/modules/controller/index.test.mjs vpn-app/modules/pack/index.test.mjs vpn-app/modules/ui/bridge.test.js` — 12 PASS. Native/JS bridge mocked; installation filesystem real; existing panelFrame copied verbatim as isolated dependency.
- Hammerspoon CLI: `NODE_OPTIONS=--experimental-strip-types node --test vpn-app/modules/controller/cli.integration.test.mjs` — 1 PASS, actual child process, provider public entry, synthetic HOME/.env, bearer auth, GET read, confirmed selector writes, no exported secret or URL, reject arbitrary operation. Uses exact published provider source via local test symlink; npm resolution not exercised.
- Total 21 passed / 0 failed on executed slices. No claims for full repo suites.
- Actual package install blocked by GitHub DNS and unavailable package cache. React compilation, strict design lint, compiled CSS, font rendering, browser and Mac smoke NOT_RUN. Native installed Ultimate SDK unavailable. Gitleaks and independent S9 reviewer circuits NOT_RUN. No live deployment or VPN changes.

### Verdict
Source remediation delivered on main. S9 acceptance **BLOCKED / NOT_VERIFIED** until target Node 26+ install/build, design receipts, actual host smoke and independent architecture/product review. The previous missing release tag blocker is resolved. No unapproved SHA override or fabricated lockfile.

## Cycle VPN-04 — 2026-12-10 — independent evidence gaps / Cloudflare CI

Scope: main `08bd7e8fc4f246094f7463917e98146ddee30d36`, provider 86dc958, Ultimate public f3a9d26. Author self-review only. Canonical arch-loop review `50163b148b9850c14be1db0ae70f2f412d1f66bb`; workspace MAIN-001, Development-first, DEP-001, AUTO-001. User requests Cloudflare CI; provider configuration stays in cloudflare-deploy. No changes to live VPN or other Cloudflare projects.

- [P1] V04-01 CLI walking skeleton only exercises source, not shipped artifact (vpn-app/modules/controller/cli.integration.test.mjs:12; package.json build). A missing or malformed bundle can pass prior tests. Fix-now source: run the same real synthetic HTTP journey using dist/vpn-helper.mjs after production build. Added explicit packed HTML/CSP/font asset test. Actual provider run pending.
- [P1] V04-02 Build runner cannot depend on personal SSH credentials. Source Git ranges use SSH under DEP-001; all direct VPN packages and nested brand package are public (GitHub metadata readback). Root app also has an unrelated SDK dependency. Fix-now source: isolated npm install in vpn-app; command-scoped Git HTTPS rewrite and explicit Git dependency opt-in with lifecycle scripts disabled; skip Cloudflare's auto root install. Preserve declarations and print version/commit plus generated lock digest. No fabricated lockfile or SSH keys.
- [P1] V04-03 UI conflates route selection with operational readiness (main.jsx generalOn/aiOn). An invalid selected proxy produces false enabled and previously highlighted off, even though selectors still target VPN. AI off also actually means REJECT, not direct traffic. Fix-now source: separate presentation of observed selector intent and degraded state; explicit labels, unknown mode no selection. Added pure state tests.
- [P1] V04-04 Shared service uses preflight and final readback but no shared cross-process lock/CAS. Simultaneous clients can partially change selectors and another process may change configuration between stages. Existing per-host serialization bounds same-host work, no retries. Multi-client race remains; log-only until observed concurrency contract is specified; never claim atomic remote routing. 
- [P2] V04-05 No real React browser exercise, installed Ultimate SDK typecheck, actual macOS WebKit/TUN journey, or independent reviewer. Target Node 26 build and lint remain NOT_RUN here. S9 FAIL/BLOCKED. Previous test counts are historical; this environment starts with an empty isolated /tmp, no earlier execution artifacts and GitHub DNS unavailable.
- [P2] V04-06 CI target missing. Cloudflare account readback listed 43 Workers and no Hammerspoon/VPN/CI target; build-minute limit not reached. Existing lib-validation is bound to Library and deploys migrations, so it remains untouched. Workspace owner-create default applies. Native Workers Builds setup requested as separate isolated target, manual exact-main-SHA build and nondeploying custom command; no public routes, previews or VPN credentials. Build setup and provider receipt pending; see cloudflare-deploy docs/operations/hammerspoon-vpn-ci.md.

Review decision: keep shared owner and DI boundaries; avoid new runner service, deployment, GitHub Actions or changes to unrelated Workers. Cloudflare official docs: https://developers.cloudflare.com/workers/ci-cd/builds/build-image/ and https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/; Cloudflare Nimbus public contributing guide demonstrates echo-only deploy command. CF-001/002 not applicable (no new runtime fetch/bindings), quota preflight applied. Source changes are WIP; real CI, browser/native and independent review remain open.

### VPN-04 fresh verification and handoff
- Node v22.16.0 isolated local run: reconstructed route-state.js and route-state.test.js from exact readback; Git blob hashes matched `90f596c0dc9cb9091d1425cbd7a827423d5aa4ca` and `cc2696c10325a07c6abf2f8f3a677da6a3aff3f8`. `node --test route-state.test.js`: **2 PASS / 0 FAIL**. These verify state projection only; actual React UI NOT_RUN.
- Native Git command `git ls-remote --get-url` with the CI's exact two GIT_CONFIG rewrite settings produced anonymous https://github.com/VanDalkvist/mihomo-daemon.git and https://github.com/VanDalkvist/vanya-ui.git, without network access. Actual install remains NOT_RUN. New CI command intentionally requires Node 26.
- CI source checkpoint `a871ef93f6b5784a82085fdd5708f9ca26401a33`. Cloudflare setup documentation committed in cloudflare-deploy `41758246500c1416cabf216b7a7440dac404455b`; provider account quota available, resource absent, native owner-create pending. No new resource, deployment, build run, or production mutation performed.
- Additional consumer review: public Ultimate's toggle still derives action from boolean availability; its existing UI may present degraded configured routes as inactive. Review/repair alongside target SDK evidence (not part of this bounded CI slice). Cross-process race remains unresolved. S9 FAIL / BLOCKED. 

### VPN-04 — native Cloudflare checkpoint (2026-12-10)
- Owner requested direct native CI. Removed wrapper in 4807cc9; native build-only target created and verified, no VPN deployment. Infra receipt: https://github.com/VanDalkvist/cloudflare-deploy/blob/main/docs/operations/hammerspoon-vpn-ci.md.
- Build bb57b3aa-0149-4684-bd0c-0f6d7b523e78 at 4807cc9 FAIL ERESOLVE (Vite 8.3.6 requires esbuild ^0.27.0 || ^0.28.0); fixed esbuild 0.28.2 at 8096522.
- Build ef912b8d-2801-4c2d-9dee-bcb15cdc8120 at 8096522: Node 26.15.0 / npm 11.21.3; installation PASS (50 packages), native tests 4/4 PASS, app tests 10/11 PASS. CLI source subprocess failed ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING on installed mihomo-daemon/index.ts. Prior symlink-based source execution did not represent npm installation. Production compiles this TS import with esbuild. Repair at cc51e97: keep all unit tests, execute the entire existing HTTP integration scenario exclusively on the shipped bundled JS under test:built. Remove source/built environment switch. No disabled assertions or runtime workaround; require both build and built tests for CI. Native build 33b1b01c-edee-4fae-90c3-52af3c54c8e3 accepted on exact SHA cc51e978f655377273a031598ed43a41696b762d. GitHub write initially blocked by internal errors, later succeeded and readback confirmed. Outcome pending. S9 remains FAIL/BLOCKED until actual build/test results and native acceptance.

### VPN-04 — native CI PASS
Cloudflare build 33b1b01c-edee-4fae-90c3-52af3c54c8e3 stopped/success at cc51e978f655377273a031598ed43a41696b762d. Native bridge 4/4, app unit 10/10, built artifact integration 2/2 (16/16 product tests). Vanya UI lint 0 shadcn/Stylelint findings, Impeccable CLEAN, compiled CSS PASS. Vite 8.3.6 production build PASS; bundled helper 20.4 kB; JS 701.79 kB, CSS 735.42 kB. Nonblocking lucide-react module directive warnings; bundle size remains a potential optimization item. No deployment: echo-only command confirmed. CI PASS, full Arch Loop acceptance remains open for real browser/macOS, Ultimate and concurrent writer findings.

### VPN-05 — blank WebView reproduction
Owner Mac screenshot: window and CSS background present, no React content; 0.2.4 installed successfully. Cloudflare red build a006e08e-719c-4766-88ee-fdf99c22a793 at cc20d3e executed exact packed HTML with jsdom; startup test failed `process is not defined`, prior built tests 2/2 pass. Source: https://vite.dev/guide/build#environment-variables (library mode preserves process.env). Repair: define production NODE_ENV at bundle time; select automatic JSX transform explicitly for React/DS source. CSP and native bridge unchanged. Green build pending; jsdom does not prove native WebKit rendering or CSP. No live VPN mutation.
