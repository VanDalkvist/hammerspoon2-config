# Tools Manager — order control

> **For agentic workers:** use superpowers:executing-plans / arch-improvement-loop; keep each check backed by evidence.

Status: research checkpoint; UI/native acceptance open. User intent 2026-12-12: management interface for Hammerspoon tools, React as in existing project, drag-and-drop ordering in the list. Assumption to verify: desired list order represents left-to-right order of Hammerspoon-owned status items.

## Sources
- Hammerspoon config main at 12624727e7c7c78df6a2ad90bfed1ef30ed35af5: init.js, modules/desktop-utilities.js, modules/memory-monitor.js, modules/pm2-status.js, modules/vpn-panel/index.js, vpn-app package and WebKit bridge, install.sh and scripts/vpn-native-install.js.
- Projects Home 8f15c78ceddf01f43f4088f42811cf9f7e61b567: MAIN-001, Development-first, MOD-001, NATIVE-001, configuration and UI policies; Arch Loop 50163b148b9850c14be1db0ae70f2f412d1f66bb; Arch Rules 1.1.1 at 7071d05cb9c099e42f3923111700401cc0dbfe65 (catalog and index inspected; complete per-rule UI map pending).
- Native Hammerspoon2 1.0.0-beta.4: [HSMenuBarItem.swift](https://github.com/Hammerspoon/Hammerspoon2/blob/c2bdb3413a23161f5882bb511ec2df8abbe832d8/Hammerspoon%202/Modules/hs.menubar/HSMenuBarItem.swift), [HSMenuBarModule.swift](https://github.com/Hammerspoon/Hammerspoon2/blob/c2bdb3413a23161f5882bb511ec2df8abbe832d8/Hammerspoon%202/Modules/hs.menubar/HSMenuBarModule.swift). API exposes create, hide, show, destroy; no public position setter. hide/show changes isVisible on the same NSStatusItem; no proof of reordering. Existing memory-monitor source documents that newly created items appear to the left. Actual installed version and native behavior remain unverified.
- Existing React pattern: vpn-app/modules/ui/main.jsx, VpnPanel.jsx, bridge.js, vite.config.mjs, modules/pack/index.mjs; system theme, local bundled assets, typed allowlisted WebKit messages and host-owned hs.userdefaults. Pulse, Ferma, Vanya UI and Threads Factory manifests inspected; no sortable dependency found in those manifests. Do not invent a shared DnD component. Vanya UI  fe096a5497d82d31294fd179f5168492d32643e0 skill read; actual installed library and UI pipeline unavailable on this host.

## Product scope
- Menu-bar manager lists actual managed status items: RAM, SSD, Brave footprint, PM2, VPN (optional). Clipboard history and browser URL are hotkey tools without status items and remain outside the ordering contract; screenshots and approvals remain unaffected.
- Drag handle, stable item identity, keyboard equivalent, insertion feedback; save desired order on drop, confirm native persistence, show actual apply status separately.
- Initial native application candidate: create existing items in reverse desired left-to-right order at explicit composition root on config reload, inject allocated items into current module owners. Test on a real Mac first; do not assume hidden items/show can move. Avoid simulated global mouse events, private AppKit defaults, mutation of unrelated status items, and automatic reload during drag.
- Store owner-local preference using fixed native key; validate IDs, reject duplicates or incomplete writes; reconcile known absent/new inventory without losing absent saved identities. Existing local defaults and data untouched; no network, server, background task or arbitrary commands.
- No changes to VPN routing, PM2 tasks, screenshot/hotkey or clipboard behavior. Keep unrelated source and historical receipts unchanged.

## Open verification / scope
- [ ] Complete per-rule context, scope decision and executable UI source/pinned dependency verification.
- [ ] Native walking skeleton: on Mac create three temporary labeled status items, record observed order, test hide/show and destroy them. Verify order survives reload creation; verify installed Hammerspoon version. No existing items manipulated in experiment.
- [ ] Implement and test deterministic order model and fixed native preference port (red/green; reopening, duplicates, unknown IDs, unavailable storage, new/temporarily absent items).
- [ ] Implement independent React Tools Manager using the existing native WebView pattern, real Vanya UI components/tokens and Markup; test actual drag, keyboard, save failure, reopen and stable geometry.
- [ ] Wire actual startup ordering via explicit DI. Preserve linked and copied config installation, exact existing VPN install migration, optional VPN and disabled modules. Native tests verify no duplicate/blank items and unchanged callbacks/timers.
- [ ] Run native and product acceptance; ledger, memory, SemVer for changed packages; distinguish desired order, persisted order, actual visual order.

## Current evidence
Remote GitHub source access succeeded. Local container has Node 22, no accessible Git checkout or GitHub DNS, no macOS/Hammerspoon runtime. UI build, real drag and native position are NOT_RUN. S6/S8 for the full feature and S9 remain open. No active config modification in this checkpoint.

## WIP implementation checkpoint — isolated preference contract

- Implemented `modules/tools-order/index.js` and `tests/tools-order.test.js`. Storage is injected; live Hammerspoon composition and React are unchanged.
- Node 22.16.0: 9 tests passed, including save/readback, absent/new tools, invalid input, storage failures and message validation. A partial readback initially falsely confirmed a complete write (8 pass, 1 fail); explicit completeness check fixed this (9 pass, 0 fail).
- Remaining: native fixed-key userdefaults adapter, native status item creation order experiment, React drag-and-drop UI, integration and macOS smoke. Full architecture acceptance remains open. No runtime activation or device claim.
