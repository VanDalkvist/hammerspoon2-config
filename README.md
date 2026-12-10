# Hammerspoon 2 Config

Modular JavaScript macOS automation.

- Screenshot Clipboard: preserves native screenshot shortcuts, saves to ~/Screenshots and copies images to the clipboard.
- Hot reload: optional live checkout integration.
- Clipboard history: Option+1, last 50 text/image entries in memory, searchable by text or image label; thumbnails and original image restoration; choose to restore and send Cmd+V to the original foreground app after the picker closes; if focus does not return or secure input is active, paste manually. The destination must support paste. Image history is limited to 10 images, an estimated 128 MiB total and 64 MiB per image (16 bytes per logical square point; not a hard native memory cap). Clear or pause in the chooser. Sensitive types and common secret patterns are skipped on a best-effort basis; no guarantee all secrets are detected. No disk persistence. Image content is not inspected for secrets; file URLs are not opened for image capture. History starts with new clipboard changes after reload.
- PM2 status: compact native server icon and online/total ratio; warning/empty/unknown have distinct symbols. Click for inline service names, status, CPU/RAM/restarts every 30 seconds via read-only RPC to an existing PM2 7.0.4 daemon; verifies socket, PID and ownership before connecting. No PM2 CLI or daemon startup. Other package versions and failures show unavailable; previous sample marked stale. PM2 process status does not establish application health.
- Browser URL: Option+2 copies the current HTTP(S) URL from Safari and common Chromium browsers via AppleScript. Grant Automation permission if prompted; browser focus is unchanged. Firefox is not supported in this version.

- RAM monitor: menu bar shows estimated reclaimable RAM, free SSD and Brave's grouped footprint; health every 5 seconds, app footprints every 30 seconds. Heuristic risk uses kernel memory pressure and disk headroom; high-risk notification on entry, manual Force Quit shortcut, swap rates. Disable via `~/.config/Hammerspoon2/memory-monitor.disabled`.

## Menu panels

PM2 includes a Ferma pipelines section reading the three independent schedule receipts from the local `~/.local/state/harness-settings/ferma-jobs` directory. Supervisor availability, actual run state, import repo progress, verified/pending/ready counts, snapshot phase, cooldown, hold and next slot are distinct. Missing/stale data are explicit. Uses the existing PM2 30-second refresh and existing shared panel renderer. Schedule configuration and activation live in harness-settings.

Left-click PM2, RAM, SSD or Brave for a compact local graphical snapshot. Click the same item again or close the native title bar to release the window. Right-click preserves the original native menu and actions. One lazy WebView across all panels; no remote content, JavaScript bridge, background web views or additional sampling. Theme follows WebKit system appearance. RAM top-app rows expose a confirmed graceful Quit action for regular third-party apps directly under /Applications. System/helper/background apps and Hammerspoon are excluded; no forced kill. A quit request is followed by observed termination; the open panel updates on fresh samples. Open panels update from existing samples; native application termination triggers a fresh memory sample. unavailable UI or insufficient screen space uses the native menu. Clipboard picker and shortcuts are unchanged. Requires the Hammerspoon 2 beta.4 WebView API on macOS 26+; device acceptance pending.

Local Backup has its own PM2 section. It reads the bounded local Backups receipt and lock, and combines them with the existing read-only PM2 sample (exit code and cron configuration). Completed finite jobs may be stopped between runs; a successful idle job does not trigger a process warning. The online count remains literal. The row shows completed sources, last finish and duration. Failed, partial, interrupted, missing and overdue receipts remain visible; the display marks successful receipts older than 36 hours as overdue. Cron configuration is evidence of configuration only, not proof of registration or future firing. No new process, timer, backup execution or secret reads.

Local Backup includes a copy/report button (⧉). Clicking it invokes the existing workstation reports tool in harness-settings, publishes a bounded diagnostic projection to its configured private repository and copies a short Russian investigation prompt with the verified link. The existing native right-click menu exposes the same action. Raw logs remain in the local private archive; missing publication leaves a pending entry. Requires matching harness-settings 0.4.15+ and existing reports setup. No automatic chat sending.

## Install

Install Hammerspoon 2: `brew install --cask hammerspoon/tap/hammerspoon2`.
Run `./install.sh` and choose Reload Config in Hammerspoon. Grant any permissions requested by Hammerspoon. Keyboard input source settings are left untouched.

## Live checkout / hot reload (recommended for development)

From a normal local Git checkout, run `node scripts/link.js` once and choose Reload Config. It preserves unrelated lines in the existing local init.js, backs it up, removes the two old standalone managed imports, and links the checkout with absolute CommonJS paths. Existing screenshot preferences stay unchanged; for a clean installation, run ./install.sh first to establish screenshot settings. Keep the checkout on `main`, the single working branch. Git pull or editing runtime JS/JSON triggers reload; README/docs/.git changes are ignored. Watcher batches events for 750 ms after delivery and waits for Git's index lock. If an invalid change prevents loading, the watcher is started before the entrypoint; manual reload remains available. To unlink, restore the backed-up init.js and reload. Keep private overrides in the local configuration directory.

Do not run the copy installer while linked. The link installer needs Node.js and Git only at setup time.

## Desktop utilities

Disable an individual module by creating `~/.config/Hammerspoon2/clipboard-history.disabled`, `pm2-status.disabled`, `browser-url.disabled` or `memory-monitor.disabled` and reloading. Re-enable by removing the respective file. History is cleared on reload. PM2 must be installed and accessible to Hammerspoon; use a standard executable path or launch Hammerspoon with an appropriate PATH/PM2_HOME.

## Local macOS audit

Run `./scripts/mac-audit.sh` from the checkout. It creates a private `mac-audit.txt` inside a unique folder on the Desktop, with memory/CPU, processes and parent PIDs, TCP listeners, launch services, background items, Homebrew services and PM2 daemon identity. No sudo, process termination, environment dump, automatic upload or PM2 CLI invocation. Review local paths and identifiers before sharing. Some system fields may be unavailable without additional privileges.

## Local service lifecycle

`node scripts/mac-services.js plan` lists exact audited legacy jobs. `apply` disables and boots out those jobs, with a private rollback receipt; `restore <receipt>` restores previous enablement and loaded state best-effort. `inspect` reports redacted Codex/PM2/VPN metadata without dumping secret values. Freebuff, Gemini and other Background Items require separate System Settings toggles. `node scripts/mac-services.js retire-codex` archives four retired agents locally. PM2 process declarations and direct login startup belong to `~/Projects/harness-settings/configs/ecosystem.config.cjs`; use native `pm2 list` for CLI status. See docs/mac-services.md.

## Verify

Run `node tests/hot-reload.test.js && node tests/desktop-logic.test.js && node tests/menu-ui.test.js && node tests/pm2-status.test.js && node tests/service-sections.test.js && node tests/ferma-jobs.test.js && node tests/backup-job.test.js && node tests/local-backup-status.test.js && node tests/job-actions.test.js && node tests/clipboard-images.test.js && node tests/memory-monitor.test.js && node tests/mac-services.test.js` (synthetic checks; Node is only needed for testing). Reload Config and verify screenshot paste. For live checkout, touch `modules/screenshots.js` and confirm the hot reload log. The installer prints a backup directory containing prior files.

## Module development

Add an explicit entry to init.js and the corresponding public runtime files to install.sh. Keep business logic testable independently, with real device smoke tests for system behavior. See AGENTS.md for privacy boundaries. Keep private settings outside Git, use macOS Keychain for future credentials, and inspect the staged diff. Enable the included opt-in secret guard: `brew install gitleaks`, then `git config --get core.hooksPath` to inspect existing hook configuration. If no custom hooks are configured and no existing pre-commit hook is installed, run `git config --local core.hooksPath .githooks` from the main checkout. The hook blocks known private paths and runs Gitleaks on staged changes; missing Gitleaks blocks commits. Existing hooks should be integrated manually. This local guard is bypassable and does not cover API-created commits; review public diffs as well.

Hammerspoon 2 API: https://www.hammerspoon.org/2/

Global Option+1/2 shortcuts reserve the corresponding special-character input combinations while enabled. Disable the modules if those keys are needed for typing.

PM2 Backup section reads only bounded local status and receipt counts; scheduling is in harness-settings and backup behavior is in the vArc backup module. No backup execution or iii connection in Hammerspoon.

Manual run buttons (▶) for import/enrich/publish/backup dispatch fixed operation names to harness-settings run-job.cjs, which addresses the existing scheduler instance. Busy, hold, cooldown, missing status and old scheduler disable actions. Result of request shown separately from worker receipt. Existing memory quit remains unchanged. Scheduler update is required; native WebView and PM2 acceptance pending.

Manual controls: immediate WebView request feedback, sanitized helper failure reasons and native right-click fallback. Incident INC-MANUAL-JOBS-001 tracked in harness-settings. Device clicks not verified.

## PM2 sections

`modules/service-sections.js` is the pure section registry and projection. Add a group with an explicit id, title and service name/label pairs; optional product projectors are injected by desktop-utilities.js. The PM2 panel renders those sections once, with a supervisor count per group. Unexpected registered services remain visible in Other. Native right-click retains full process inventory and actions. Product progress/copy/run contracts unchanged; backup schedule details consolidated into its row. No scheduler or PM2 state mutation. Native layout verification pending.

## Enrich event (vArc SDK)
Install/link builds the portable Seeds public entry from the exact Git SDK pin (authenticated GitHub access) with a development-only esbuild step. Runtime JS imports the generated CommonJS bundle. `desktop-utilities.js` selects the local Self Zero launcher and injects Publisher into job actions. Publisher uses native task argument arrays for uuidgen and `varc publish`; no shell intermediary for Enrich. When the bundle is missing, Enrich is disabled and the other desktop utilities remain available. On a linked checkout after SDK dependency changes, run `npm install --ignore-scripts && npm run build:seeds`, then reload. The launcher path belongs to the composition; other scheduler actions are unchanged. Sender acceptance must match the Seed id; native Mac click remains unverified.

## VPN microapp (development WIP)

Optional native menu-bar panel for the existing Mihomo controller. React + Vanya UI, live subscription selection, original node names, current selection and latency. Separate general and AI controls target existing GENERAL-GATE and AI-GATE selectors. Subscription node selection can mirror into AI-NODES and explicitly restores Rule when necessary. Global/Direct mode is shown as observed state only. Missing routing gates disable commands; no config migration, TUN mutation or daemon lifecycle operation. A controller response is not a traffic protection guarantee.

The short-lived Node helper composes the shared `mihomo-daemon/vpn-control` service and private connection loader. No credentials, subscription URLs or arbitrary REST request interface in the WebView. Assets are installed as complete immutable generations, switched with one local pointer; no automatic activation before local artifacts exist.

The provider release v0.2.1 is published. Use Node 26+ on the Mac and authenticated Git access:

```sh
npm --prefix vpn-app install --ignore-scripts
npm run test:vpn
npm --prefix vpn-app run install:panel
```

Reload Hammerspoon after installing. Click VPN in the menu bar. Copy-mode users also need the normal copy installer for the native entrypoint. To disable, remove the local `vpn-panel/current` pointer and reload. Old generations may be removed manually after all windows close. Existing dashboard/desktop utilities stay available. The build runs the strict Vanya UI source lint and compiled CSS check before installation. Actual dependency resolution, build, browser verification and native acceptance remain pending. See [plan](docs/superpowers/plans/2026-12-10-vpn-microapp.md) and [review log](docs/arch-improvement/review-log.md).

### VPN CI (Cloudflare Workers Builds)

`npm run ci:vpn` installs the VPN package only, using anonymous HTTPS for public Git-backed packages in the build process while retaining source SemVer declarations. It reports the exact Git checkout, Node/npm, package versions and lock digest; runs native-bridge and source tests, strict Vanya UI lint, production build and compiled CSS check; then exercises the actual bundled helper against a synthetic loopback server and checks the packed HTML/CSP. CI never calls local install or deploy. See [CI setup](https://github.com/VanDalkvist/cloudflare-deploy/blob/main/docs/operations/hammerspoon-vpn-ci.md). A provider run and macOS native verification are still required.
