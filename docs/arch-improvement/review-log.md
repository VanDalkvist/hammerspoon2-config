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
