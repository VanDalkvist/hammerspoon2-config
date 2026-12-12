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

## Research Loop — explicit apply / reload (owner follow-up 2026-12-12)

Owner clarified that changing the configuration and reloading (automatically or by button) is acceptable. Choose explicit Apply & Reload: config reload clears clipboard history and tears down runtime objects; avoid implicit reload on each drag.

### Competing mechanisms
- H1: Apple status-item position defaults. [Apple NSStatusItem.autosaveName](https://developer.apple.com/documentation/appkit/nsstatusitem/autosavename-swift.property) and [Hammerspoon 1 docs](https://www.hammerspoon.org/docs/hs.menubar.html) describe stable autosave names; [original Hammerspoon issue #3864](https://github.com/Hammerspoon/hammerspoon/issues/3864) describes name/order fragility. [Hammerspoon 2 beta.4 native API](https://github.com/Hammerspoon/Hammerspoon2/blob/c2bdb3413a23161f5882bb511ec2df8abbe832d8/Hammerspoon%202/Modules/hs.menubar/HSMenuBarItem.swift) exports neither autosaveName nor position; AppKit creates unnamed native items. Direct changes to private preferred-position keys lack stable item identity and are fragile (see [CodexBar #3355](https://github.com/steipete/CodexBar/issues/3355)). Reject editing application/system defaults or guessing numeric offsets.
- H2: native hide/show. Swift source sets visibility of existing status item, no ordering contract. Reject as implementation without native proof.
- H3: explicit own configuration + reverse creation order + reload. Existing memory-monitor source documents observed creation direction; [hs.userdefaults beta.4](https://github.com/Hammerspoon/Hammerspoon2/blob/c2bdb3413a23161f5882bb511ec2df8abbe832d8/Hammerspoon%202/Modules/hs.userdefaults/HSUserDefaultsModule.swift) supports persistent arrays, dedicated suite, readback; Hammerspoon supports hs.reload. Select as bounded candidate; actual macOS order and interleaving remain unverified. No system preference writes. Manager remains fixed left of managed items.

### Execution slices
- [ ] Native composition: create known eligible items once in reverse saved left-to-right order, inject into memory/PM2/VPN; optional VPN asset preflight; preserve independent module APIs and shutdown; keep failed items out of manager. Explicit local userdefaults key; failed read preserves actual utilities using declared startup order with visible error and no write. Test creation order and storage/readback/invalid input; no real status-item position claim from fixture.
- [ ] Manager native bridge: fixed read/apply commands, exact active permutation, save/readback before scheduling one reload; no arbitrary commands/paths. Draft changes local until explicit Apply. Read current preference and boot creation order separately. Test rejected save and repeat, stale session, reload schedule failure.
- [ ] React panel: separate tools-app, reuse Vanya UI / React / Vite WebKit pack pattern from vpn-app; native HTML drag handles with insertion feedback and arrow-key equivalent; explicit Apply & Reload, system theme, error feedback, markup opt-in. Bundle locally with CSP hashes and no network. Use installed Vanya UI check/lint and browser gate if available. No prior Tools Manager UI baseline; protect neighboring memory/PM2/VPN panel journeys.
- [ ] Delivery: explicit native composition replaces old split root, migrate exact owned historical desktop/VPN entries on full copy install/link; VPN-only updater preserves independent existing copied host until full tools install, and does not add duplicate VPN to composed host. One update:tools command for linked checkout; full copy installation includes tools assets. Test source syntax, exact migration, no duplicate registrations. Preserve existing unrelated preferences and historical receipts.
- [ ] Mac smoke: on owner device verify 5 actual status items in left-to-right order (swap across module boundary, reload, repeat), all original click actions and no duplicates. Compare startup intent vs actual physical order. If macOS restores unexpected positions, retain explicit NOT_VERIFIED; investigate native upstream capability before any workaround.

### Context and verification limits
Architecture stage active development; same pinned baseline/Arch Loop as above. Relevant decisions AP-011/012/013/016/020/021/022/025/026/032/043/050/051/052/053/054/064/068/069/073/074/076, MOD-001, MAIN-001 and NATIVE-001; no remote persistence, network service, tenant, SQL, auth or privileged system changes. User-selected interaction and reuse constrain scope; full baseline/UI rule-body acceptance remains pending. Remote host cannot resolve GitHub or npm network and has no macOS runtime; source reads through connector and isolated behavioral tests available. Full build, device and independent dual S9 must remain unverified if unavailable.

### Native contract checkpoint
Exact fetched preference tests: 9/9 in V8 isolate. New layout/bridge/native host: 9/9 in V8 isolate with test assertion adapter and injected native fixtures; RED missing module. Node CLI and native macOS not run. Composition and React pending.

### Implementation checkpoint
- Native composition and migration source integrated: two composition tests and four pure migration checks passed in V8 isolate; syntax checked for changed CJS sources. VPN standalone API retained for real old copy-mode update and independent module tests. Existing full install owns migration; linked host uses one composed entrypoint.
- React package `tools-app` reuses Vite, system theme, ActionButton, ScrollRegion and Markup from the existing VPN/DS pattern. Drag handles use native HTML drag/drop, stable identity and ArrowUp/ArrowDown. Explicit Apply persists and reloads. Seven UI pure tests passed in V8 isolate (order, saved versus boot order, bridge). Pending write and confirmed reload request have separate status. New asset pack uses protocol marker, CSP hashes and atomic local publication. Root `npm run update:tools` builds/installs the UI; copy installer and link setup call the same command.
- Old line-wise copy installer emitted blank lines between try/catch. Migration recognizes exact owned entries with blank lines, stages and syntax-checks the new init before replacing runtime modules. Full copy file writes still require actual local verification.
- Build, Vanya UI lint/check, Node package suite, real browser/drag, local installer and macOS physical placement are NOT_RUN until executable evidence is available. WIP source only; do not claim independent S9 acceptance.

### Exact-source verification
- Source candidate: `291c0b2fcceb311e7ada0609595f723619beb28e`.
- Node 22.16.0: 8/8 UI model, bridge and bundle pack/install tests PASS. Seven production/test files materialized from connector source; all seven Git blob hashes match the candidate exactly. Bundle fixture exercises real temporary filesystem, CSP SHA-256 and preservation of prior HTML on protocol mismatch.
- Final candidate preference/native manager/composition: 20/20 tests passed in V8 isolate with injected native fixtures and assertion adapter. Historical blank-line migration syntax and idempotence checked in isolate. These are source/model checks, not real macOS placement or full Node regression suite.
- Full dependency build and visual/drag smoke unavailable on this host (Node 22, no checkout/dependency network and no macOS). Canonical local update command runs native and UI tests and Vite/DS build before publishing. Architecture/product acceptance remains open until those checks and actual physical menu-bar order are observed.

## 2026-12-12 — Compact Tools Manager and sortable gear

Owner requested removal of explanatory text and inclusion of the manager itself in the reorderable list. The composition now allocates the gear alongside other native items, injects its exact handle, and persists the same six-item permutation. Existing five-item preferences preserve their relative order; the newly known gear appends per existing preference contract. Default no-preference order starts with the gear. UI has rows, one Apply action, and error-only feedback. Review markup remains available through Cmd+Shift+M; reload warning moved to the Apply tooltip. Actual macOS placement and rendered UI remain unverified.

## 2026-12-12 — Native gear size

Owner confirmed the Tools Manager worked on their Mac, then requested a normal-sized gear. Replace the text glyph with the native `HSImage.fromSymbol("gearshape")` template image via `setIcon`, using the existing PM2 symbol path. Keep the existing allocated item and click/order lifecycle unchanged. The text glyph preserves manager access if native symbol creation fails, with an explicit diagnostic. Regression: old host fails native image assertion; updated host passes all 9 manager tests in V8 isolate. Native appearance of this new icon still requires Mac inspection; no React change or rebuild needed for linked checkout. Host 0.17.2.
