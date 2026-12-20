# Hammerspoon 2 Config

Modular JavaScript macOS automation.

- Screenshot Clipboard: preserves native screenshot shortcuts, saves to ~/Screenshots and copies images to the clipboard.
- Hot reload: optional live checkout integration.
- Clipboard history: Option+1, last 50 text/image entries in memory, searchable by text or image label; thumbnails and original image restoration; choose to restore and send Cmd+V to the original foreground app after the picker closes; if focus does not return or secure input is active, paste manually. The destination must support paste. Image history is limited to 10 images, an estimated 128 MiB total and 64 MiB per image (16 bytes per logical square point; not a hard native memory cap). Clear or pause in the chooser. Sensitive types and common secret patterns are skipped on a best-effort basis; no guarantee all secrets are detected. No disk persistence. Image content is not inspected for secrets; file URLs are not opened for image capture. History starts with new clipboard changes after reload.
- PM2 status: compact native server icon and online/total ratio; warning/empty/unknown have distinct symbols. Click for short job results and service status; right-click for per-process CPU/RAM/restarts. Samples every 30 seconds via read-only RPC to an existing PM2 7.0.4 daemon; verifies socket, PID and ownership before connecting. No PM2 CLI or daemon startup. Other package versions and failures show unavailable; previous sample marked stale. PM2 process status does not establish application health.
- Browser URL: Option+2 copies the current HTTP(S) URL from Safari and common Chromium browsers via AppleScript. Grant Automation permission if prompted; browser focus is unchanged. Firefox is not supported in this version.

- RAM monitor: menu bar shows estimated reclaimable RAM, free SSD and Brave's grouped footprint; health every 5 seconds, app footprints every 30 seconds. Heuristic risk uses kernel memory pressure and disk headroom; high-risk notification on entry, manual Force Quit shortcut, swap rates. Disable via `~/.config/Hammerspoon2/memory-monitor.disabled`.

## Menu panels

PM2 → Ferma reads the shared local `harness-settings/configs/macos/ferma-jobs/processes.json` catalog. The same catalog defines the actual PM2 processes. The panel joins each job by its exact process and receipt ID and shows compact Import and Publish 30d/90d/180d groups within one Ferma card, plus Enrichment. Missing registration, unavailable or stale receipts and live progress stay distinct. The same per-period rows offer manual start when the catalog and scheduler receipt permit it, alongside log copy. A manual start targets the exact existing PM2 job and does not change its hourly slot. The existing 30-second sample and Services renderer are reused. For a linked checkout, pull `~/Projects/harness-settings` and `~/Projects/hammerspoon2-config`; the panel reloads from source. Updating the view alone does not start or restart PM2, rebuild, or change schedules.

Left-click PM2, RAM, SSD or Brave for a compact local graphical snapshot. Click the same item again or close the native title bar to release the window. Right-click preserves the original native menu and actions. One lazy WebView across all panels; no remote content, JavaScript bridge, background web views or additional sampling. Theme follows WebKit system appearance. RAM top-app rows expose a confirmed graceful Quit action for regular third-party apps directly under /Applications. System/helper/background apps and Hammerspoon are excluded; no forced kill. A quit request is followed by observed termination; the open panel updates on fresh samples. Open panels update from existing samples; native application termination triggers a fresh memory sample. unavailable UI or insufficient screen space uses the native menu. Clipboard picker and shortcuts are unchanged. Requires the Hammerspoon 2 beta.4 WebView API on macOS 26+; device acceptance pending.

Local Backup has its own PM2 section. It reads the bounded local Backups receipt and lock, and combines them with the existing read-only PM2 sample (exit code and cron configuration). Completed finite jobs may be stopped between runs; a successful idle job does not trigger a process warning. The online count remains literal. The row shows completed sources and last finish; duration and cron evidence remain in its diagnostic tooltip. Failed, partial, interrupted, missing and overdue receipts remain visible; the display marks successful receipts older than 36 hours as overdue. Cron configuration is evidence of configuration only, not proof of registration or future firing. No new process, timer, backup execution or secret reads.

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

`modules/service-sections.js` is the pure section registry and projection. Add a group with an explicit id, title and service name/label pairs; optional product projectors are injected by desktop-utilities.js. The PM2 panel renders each job once with a compact result/status and the important reason or schedule; detailed diagnostics remain available in the row tooltip. Supervisor counts, total RAM and CPU are in the footer. Telegram Headless and Data Pipes have explicit groups; unexpected registered services remain visible in Other. The menu-bar symbol and panel header aggregate observed job warnings, unknown receipts and supervisor state; successful finite idle and ordinary manual waiting are expected states. No alerts means no alert in the available evidence, not proof of application health. Data Pipes reports terminal collection and publication receipts separately from the wake clock. Native right-click retains full process inventory and actions. Product progress/copy/run contracts unchanged; backup schedule details consolidated into its row. No scheduler or PM2 state mutation. Native layout verification pending.

## Enrich event (vArc SDK)
Install/link builds the portable Seeds public entry from the exact Git SDK pin (authenticated GitHub access) with a development-only esbuild step. Runtime JS imports the generated CommonJS bundle. `desktop-utilities.js` selects the local Self Zero launcher and injects Publisher into job actions. Publisher uses native task argument arrays for uuidgen and `varc publish`; no shell intermediary for Enrich. When the bundle is missing, Enrich is disabled and the other desktop utilities remain available. On a linked checkout after SDK dependency changes, run `npm install --ignore-scripts --allow-git=all && npm run build:seeds`, then reload. The launcher path belongs to the composition; other scheduler actions are unchanged. Sender acceptance must match the Seed id; native Mac click remains unverified.

## VPN microapp

Optional native menu-bar panel for the existing Mihomo controller. Selected country and fresh measured latency in the menu bar, compact daily list across subscriptions, local favorites, manual group ping and explicit HTTP subscription updates. Globe shows sampled DIRECT reachability; the selected node is measured independently. Existing rules and daemon settings remain unchanged. Current route health and last-known list latency have separate meanings.

Use Node 26+ on the Mac and authenticated Git access. Update from any directory:

```sh
git -C "$HOME/Projects/hammerspoon2-config" pull --ff-only
npm --prefix "$HOME/Projects/hammerspoon2-config" run update:vpn
```

The canonical update script uses project-scoped Git permission, builds both assets, handles linked or copied native configuration, backs up changed copied files and atomically publishes an immutable asset generation with the native protocol epoch. Running hosts pin their generation until reload; incompatible generations display an update-required indicator. Reload Config in Hammerspoon 2 afterward. No global npm changes. CI calls the same script with `--deps-only`; test via `npm run test:vpn`. Native macOS appearance, actual routing and controller acceptance require device smoke. To disable the optional panel, remove the local `vpn-panel/current` pointer and reload. See [current acceptance plan](docs/superpowers/plans/2026-12-12-vpn-header-list-acceptance.md) and [review log](docs/arch-improvement/review-log.md).

## Tools Manager

Click the gear in the menu bar, drag RAM / SSD / Brave / PM2 / VPN into the intended left-to-right order, then choose **Применить**. Arrow Up/Down on a drag handle moves that row by one. The list is a draft until Apply: the host confirms the saved order under `vanya.tools.order` in the dedicated `hs.userdefaults` suite, then requests one configuration reload. This clears the in-memory clipboard history. No private macOS status-position defaults are modified. Unavailable tools are omitted; saved identities remain in the preference. The manager gear is included in the sortable list. Existing five-item preferences retain relative order; the newly known manager is appended. Actual OS placement is subject to macOS and requires native smoke verification.

For an already linked checkout after git pull, use `npm run update:tools` from the repository root. This runs native fixtures, installs the React dependencies, runs package tests and builds/publishes the local WebView. New link and full copied installation build this panel too. For a copied older configuration use the full `./install.sh` (which migrates the owned desktop/VPN entrypoints); VPN-only updates do not migrate that host. Run `npm run test:tools-order` to verify the native preference, request and composition fixtures. Node 26+ follows the existing Vite/WebView toolchain.

Native macOS positioning, real drag and browser acceptance remain open. Research and test evidence: [Tools Manager order plan](docs/superpowers/plans/2026-12-12-tools-manager-order.md).

## Self Capture

Option+Shift+S opens the centered multiline Self composer. A fresh nonblank text selection is captured with the URL of a supported active browser; without a selection the composer opens blank. Unchanged clipboard contents are never used as selected text. Protected sources and secure input skip capture. Add an optional comment; Cmd+Enter submits, Escape closes. A captured selection and URL remain visible as read-only context. Pending keeps the composer open; accepted delivery closes it; an uncertain result keeps the draft visible and prevents duplicate submission. Update with npm run update:tools; the Self composer uses the existing local React bundle and requires its capability marker. The selection shortcut changes the system clipboard as ordinary Cmd+C does. Supports text only. Calls the local `telegram-experiments/scripts/self-send.mjs --config .../data-pipes/config.json` with stdin through the fixed owner-local Node task. Both project checkouts and the installed tghead link must exist in the declared workspace. No additional daemon, UI build, routing or Collector changes. Pending/unknown delivery remains explicit, no automatic retries. Secret-pattern rejection is best effort, no content logging. Disable via `self-capture.disabled`. Native Mac acceptance pending. `npm run test:self`.

Self Capture diagnostics: failed or pending send exposes «Скопировать логи». Copies the bounded per-attempt JSON report via native clipboard; if unavailable, displays selectable report text. Hammerspoon console also receives `[Self]` structured stages. Update telegram-experiments to 0.11.3+ for child diagnostics. Captured text, URL, chat IDs, raw provider output and secrets omitted. Unrecognized stderr is summarized, no automatic retry. Self capability marker 2 requires `npm run update:tools`.

Self Capture successful receipts now display a temporary native on-screen alert for 1.8 seconds: `✓ Отправлено в Self` (sent) or `✓ Принято Telegram · доставка ожидается` (submitted). The composer still auto-closes; failure stays visible with diagnostics. Success feedback uses hs.ui.alert, independent of system notification permission. No React rebuild required for the existing compatible assets.


PM2 operation results (0.17.13): the existing short-lived Node sample opens the shared `VARC_OPS_DB_PATH` SQLite database read-only, using the scoped owner envFile binding (`~/.config/vanya-arc/credentials.json`, or explicit environment). It reads latest terminal `sync` records for Telegram Collector and Knowledge (Meat 0.6.4+), validates bounded receipts and passes them separately from PM2 process/wake observations. Missing/invalid/unavailable storage is explicit; last known results remain visible even if the wake process is absent or PM2 itself is unavailable. No per-brick JSON fallback, no extra daemon or product invocation. Enrichment's percentage remains recorded ready/(ready+pending); local backup reports local copy with cloud recovery unverified. Activate the shared path and updated bricks, then reload this linked/copied config. Native acceptance separate.

PM2 operation results (0.17.14): the existing local npm/esbuild build now packages the public Host Integrations credential-file and operation-results exports for the existing native Node sample. PM2 retains only owner config selection and its bounded presentation projection. Install/link run `npm run build:runtime`; on an already linked checkout after updating, run `npm install --ignore-scripts --allow-git=all && npm run build:pm2`, then reload. The generated `modules/pm2-ops.generated.js` stays local and ignored (contains private dependency source); copy installer includes it. The Data Pipes panel now distinguishes an unbuilt/unavailable reader, unavailable run history and no recorded automatic run while independent PM2 sampling continues. An accepted wake is a request acknowledgement, not successful collection or publication. The Data Pipes card leads with unfinished history when known, then separates messages saved on this Mac from confirmed uploads to remote R2 and shows the next wake. Messages live in the Knowledge JSON corpus; SQLite stores checkpoints and receipts. The last publication's local scan count is available in its tooltip, never presented as remote inventory. History readiness does not imply progress; wake acceptance does not imply completion. No additional process, daemon or direct SQL/config parser in the panel. Requires Node 22.16+ for operation results.

Enrichment (0.17.15): manual start, `remaining / total left` for the latest observed Ferma corpus, verified-coverage bar, short current-run progress. Existing Node sample uses the public `ferma/audit` operation `createEnrichmentStatus` from the owner’s active managed Ferma installation, without using a workspace checkout; direct CLI and updated vArc brick runs share the native run receipt. No new polling task. The Enrich card shows the resident scheduler’s next slot when its receipt is valid. Unknown audit or missing source is explicit; partial coverage is labelled. No legacy scheduler counts for Enrich. Reload after updating both products; installed brick must use the matching Ferma revision for button-started progress.

Services readability (0.17.16): Ferma displays job name, state and controls on a header, large 24px metric with unit and progress track, compact operational details at 14px. Full timestamps and diagnostics remain available on hover. Other Services rows use larger text and controls; non-Services panels retain their geometry. No changes to data sources or scheduling. Linked checkouts reload after pull; no rebuild for this source-only change.

Services (0.17.17): flat neutral VPN-inspired composition, Pulse-style metric grids, native vArc Runtime/Collector status in existing sampling task, source folder counts and checkpoint coverage, last sync counts from varc-ops, short timestamps. No knowledge corpus scan or new daemon. Missing product data explicit. Linked checkout reloads on pull; no rebuild of generated SDK/Host bundle required.

Services (0.17.18): compact RAM toolbar with status, neutral separated surfaces and quiet inner dividers, preserved 24px metric values. Memory is the sum of fresh PM2-reported footprints, unknown when stale. Source-only linked update.
