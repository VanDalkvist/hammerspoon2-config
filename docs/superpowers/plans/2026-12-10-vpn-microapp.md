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
