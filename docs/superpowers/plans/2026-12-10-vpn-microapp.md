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

- [ ] Pure controller use case and tests for mode, group, membership, readback and uncertainty.
- [ ] React panel with shared Vanya UI controls; native bridge with serialized requests and bounded output.
- [ ] Optional build/package/install; explicit local assets, no secrets. Preserve existing installs.
- [ ] Readback, independent architecture/product review, local build/UI pipeline/device smoke. Record actual status in ledger.
