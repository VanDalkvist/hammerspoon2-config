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
