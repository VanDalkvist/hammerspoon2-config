# Локальное окружение macOS: service lifecycle

Scope: owner-approved list only. Source: audit 2026-11-29; actual reports stay private. Read-only plan, explicit apply, receipt, exact label validation, per-service verify, restore. No blanket glob removal, no plist deletion, no network changes, no resetbtm. Google shared updater is preserved because it may service unrelated apps. No environment values or raw plist output. Inspect reports argument count, executable basename, env variable names and saved PM2 app names/entrypoint basenames only. Review output before sharing. The launchd default (no override) is restored as explicit enable; restoration of previously loaded disabled jobs can fail and is reported. System jobs require sudo. The policy is public generic labels only.

## Decisions
- Disable Comet/Atlas leftovers, Docker helpers, Steam cleaner, Zoom updater/helper, BB agent, Toolbox and Ollama.
- Background permission for Freebuff/Gemini/BB/Steam/Comet/Atlas/Zoom/Toolbox: System Settings; can prevent work after quit, may affect sync/updating. No private BTM database edits.
- PM2: existing launchd registration and saved inventory first; no PM2 CLI during audit. For long-lived services use launchd directly or PM2 managed through launchd; Hammerspoon is presentation/control, not supervisor. Do not start automatically until inventory reviewed.
- Mihomo: existing system daemon plist observed; inspect before switching, preserve Happ and Cloudflare during diagnosis. Validate routing/DNS and rollback before replacing.
- macOS 27 overflow: native permanent expansion not verified; Thaw 3 is an open-source alternative with macOS 27 support. No simulated clicks or private preferences without evidence.
- Status icon alignment: fixed 16-point canvas with centered 14-point symbols for all risk states. Real optical alignment NOT_RUN.

## References
- https://support.apple.com/guide/deployment/manage-login-items-background-tasks-mac-depdca572563/1/web/1.0
- https://support.apple.com/guide/terminal/script-management-with-launchd-apdc6c1077b-5d5d-4d35-9c19-60f2397b2369/2.15/mac
- https://github.com/objective-see/KnockKnock
- https://github.com/sderosiaux/launchdeck
- https://github.com/tw93/Mole
- https://pm2.keymetrics.io/docs/usage/startup/
- https://github.com/MetaCubeX/metacubexd
- https://github.com/thaw-app/Thaw

## Verification
Memory monitor synthetic fixture PASS. Service policy and redaction fixture added; real launchctl, sudo, restore and visual acceptance NOT_RUN. Arch Loop canonical source retrieval failed in this session; full independent review NOT_RUN. No credentials, private config or audit report committed.

## Follow-up: device audit results

Owner run: ten verified, two Keystone plists skipped (Label mismatch), Ollama verification failed. Original rollback receipt retained locally. Fix plan:
- [x] Report validated actual Label on mismatch; never mutate unknown or shared Google jobs.
- [x] Permit `plan` / `apply` with explicit allowlisted label, keep original receipt valid.
- [x] Poll verification briefly after bootout, report observed disabled/loaded state on failure; avoid retrying unrelated jobs.
- [x] Test selection and verification using controlled observations; run `inspect` separately even if apply exits nonzero.
- [ ] Device verification pending; no VPN, Codex, PM2 or BTM changes.

Canonical Arch Loop resolved to eeda1921e0cace214c2e04306db4e1dce82bb300. Full dual-circuit gate remains pending; this is bounded remediation of owner-observed failures.

Synthetic policy, allowlist selection, delayed unload, persistent verification failure and secret-value redaction PASS. macOS retry NOT_RUN. Actual Keystone labels must be reviewed before any policy expansion. Previous rollback receipt remains compatible.

## Follow-up 2: inventory before migration

Device evidence: 11 allowlisted jobs verified disabled/unloaded; two Keystone files have no valid Label. Codex jobs are loaded one-shot jobs, three call setenv. PM2 is unloaded and has three saved entries. Mihomo is enabled/unloaded; Happ enabled/loaded. Cloudflared inspection failed. No raw local records or identifiers beyond public policy committed.

Plan (bounded read-only diagnostic slice):
- [x] Classify malformed/non-job Keystone plists by root type and presence/type of Label without exposing contents.
- [x] Distinguish plist read/convert/parse failures; add non-secret launchd runtime state (running PID/state, last exit status) for known jobs.
- [x] Inspect saved PM2 entrypoint/interpreter/cwd availability and argument count without printing arguments or env values; inspect Mihomo config path existence only.
- [x] Test pure extraction and redaction using synthetic data, confirm no writes or service lifecycle calls in inspect.
- [ ] Run on Mac and review evidence before migration; preserve all network services and Codex jobs.

Synthetic extraction/redaction and regression fixtures PASS (JavaScript mocked dependencies). Real Mac inspect, independent dual-circuit review NOT_RUN. Read-only inspect uses existing plutil/launchctl print commands and file existence checks; no lifecycle actions. Config existence alone does not establish valid VPN config.

## Follow-up 3: owner-approved startup policy

Owner approved: retire four obsolete Codex launch agents; retain Telegram MCP and GBrain through PM2 login startup; Smart Light on-demand, excluded from startup. Existing PM2 entrypoints/cwd observed present. Mihomo config exists; network migration remains separate. Keystone files have no Label and are not launchd job definitions.

Bounded implementation plan:
- [x] Add explicit retire-codex command using exact current inspect labels, disable/unload verification before moving regular plists to private local archive; no arbitrary script execution or token values exposed. Preserve archives and report partial errors.
- [x] Add PM2 plan/apply script using official saved-process resurrection and existing login hook. Require matching PM2 home, valid hook, stopped daemon, exact desired saved entries and available paths. Private backup of primary/fallback dumps, atomic filtered replacement, preserve full Smart Light entry locally, verify live status. No arbitrary PM2 jobs or VPN mutation.
- [x] Test pure selection, preflight and safety boundaries. Device launchd/PM2 verification pending; independent Arch Loop gates not available. Keep status and docs explicit.

References: https://pm2.keymetrics.io/docs/usage/startup/ ; https://pm2.io/docs/runtime/guide/process-management/ ; https://pm2.keymetrics.io/docs/usage/specifics/ .

Implemented `retire-codex` (private archive; unset only matching obsolete token names in current launch environment) and `mac-pm2.js plan|apply` (existing verified PM2 hook, stopped-only, preserve both dumps; selective resurrection via launchd). Existing process environment remains unchanged; tokens are not revoked. Login startup requires user login. PM2 dump backup includes private configuration, never share. Smart Light is excluded from startup and recoverable from private archive; application lifecycle integration deferred. Device effect and end-to-end verification NOT_RUN.

## PM2 ownership correction

Device receipt confirms all four obsolete Codex agents retired; Telegram MCP and GBrain online alongside native PM2 logrotate module. Previous exact-two-process check produced false failure. Existing service registry found at VanDalkvist/harness-settings/configs/ecosystem.config.cjs (see Cycle 28 migration plan in bb-plugin-services). Desired login membership now in harness-settings/configs/macos/profile.json, native startup hook retained. This repository's temporary dump-rewriting recovery script is retired; compatibility CLI delegates status/plan to harness-settings. No repeated startup or stop. GBrain definition migration pending redacted evidence; current native runtime left intact. See https://github.com/VanDalkvist/harness-settings/blob/main/configs/macos/pm2-startup.md .

## W01 checkpoint

PM2 menu periodic observation uses PID/socket identity and OS ps only; explicit detail query retains native PM2 semantics and a visible warning. Synthetic menu lifecycle test PASS; real Hammerspoon reload NOT_RUN. Workstation commands now live in harness-settings; old scripts are retained temporarily for receipt compatibility until native cutover.
