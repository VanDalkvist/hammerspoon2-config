# Self Capture — compact composer

Owner confirmed native Self Capture delivery works; requested a nicer interface. Baseline 4bc7f759814cf813e2ccffe57d51cd7e33477058. Existing shortcuts, explicit send, selection/URL capture, fixed Telegram script, stdin and destination unchanged. Scope: replace blocking single-line prompt with centered React composer, reuse current local tools bundle/installation and Vanya UI tokens/ActionButton; native controller owns captured context and one request per window. No menu item, Telegram or Collector edits. Keep context non-editable, optional comment multiline, keyboard Cmd+Enter / Escape, auto-focus, native title, compact responsive layout. No network or external content. Host checks full combined length and secret heuristic, rejects stale sessions/duplicate sends. Pending retains window, success/submitted closes with existing notification, uncertain outcome preserves draft but blocks automatic resend; explicit close available. Existing installed bundle marker is augmented so missing new assets fail clearly; no second build pipeline.

## Slices
- [ ] Native controller and window: read/submit/status/cancel only, one accepted dispatch, bounded input, no arbitrary URLs/commands, close/reload behavior; reuse original send and capture. Tests: existing capture regression, pending/unknown and stale session, cancel, no old clipboard.
- [ ] React composer: use existing theme/ActionButton; multiline, context scroll, feedback and keyboard handling. Switch on registered native handler; preserve ToolsPanel path. Pack capability marker and CSP regression.
- [ ] Update root and tools-app SemVer, README/install/test scripts as needed; verify exact source, fixture and actual build where available. Owner Mac acceptance separate; no claim of independent S9 without two reviewers.

## Boundaries and evidence
Source-owned native API verified against Hammerspoon2 beta.4 c2bdb3413a23161f5882bb511ec2df8abbe832d8 (HSUIWindow, HSUITextPrompt, HSTask); Vanya UI source fe096a5497d82d31294fd179f5168492d32643e0 (TextField single-line only, ActionButton public API). Prior context/workspace revision 8f15c78ceddf01f43f4088f42811cf9f7e61b567, Arch Loop 50163b148b9850c14be1db0ae70f2f412d1f66bb. Scope selection: fix requested composer only; remaining Mac/UI evidence unavailable in current host, no new infra or data flow. Previous native owner acceptance is baseline evidence, not proof of new WebKit behavior.

## Implementation receipt
Native controller/host and shared React composer implemented. Exact updated native module: 7/7 isolated JS fixtures passed (including old clipboard, stale session, pending close, uncertain result). Full npm/React build, design lint and native WebKit acceptance NOT_RUN; no independent S9 claim. Existing package build required before new panel opens. No separate daemon or dependency added.

Post-implementation review: separated submitting (transport reply outstanding) from pending (host accepted). Status polling starts only after accepted reply, avoiding a possible ready/status race. Source-reviewed, browser acceptance remains NOT_RUN.

Owner Mac build receipt: design-lint shadcn clean, Impeccable clean, Stylelint 1 violation on self-note literal border-radius 8px. Bounded repair: existing Vanya UI --radius-sm token (5px); no policy changes. Upstream rule https://stylelint.io/user-guide/rules/value-type-custom-property-required-list/. Source token verified at pinned UI revision and current main. Full lint/build rerun pending on Mac.

## Owner follow-up — one shortcut

Replace both Self shortcuts with Option+Shift+S (physical S keycode 1). Preserve the current capture path and explicit submit. When no fresh nonblank text is copied, open an empty composer and omit browser URL; a fresh selection in a supported browser keeps its URL. Sensitive source/secure input must not be copied; manual empty composer remains available. Retain stale-clipboard/focus guard, unchanged React assets and native single-dispatch session. Tests: exactly one binding, blank and selection paths use the same release callback, no stale clipboard/URL, protected source skips copy, cancellation and pending/unknown regressions. Native Mac acceptance separate.

Implementation receipt: one physical S binding with alt+shift; blank composer for absent/nonblank selection or protected context, URL only with fresh selection. Exact native fixture code 9/9 passed in JS isolate. React bundle unchanged, no rebuild needed for installed compatible assets. Mac hotkey/selection native verification pending.

## Owner incident — unconfirmed send / missing diagnostics

Owner screenshot: Self composer displays “Отправка не подтверждена. Проверь Self перед повтором.” Selection and URL visible, submission disabled. Actual delivery and cause UNKNOWN. Source-confirmed observability gap: host discards stderr and collapses task/bridge/CLI errors; CLI collapses native spawn and provider failures. Official Hammerspoon task API and pinned HSTask.swift confirm stdout/stderr callbacks and termination contract; launch failure on pinned version can leave callback absent. No automatic replay. Native owner evidence required for diagnosis.

Scope: trace one attempt from capture/bridge through task, script, getChat, sendMessage and terminal receipt. Explicit copy button on errors with native clipboard and selectable fallback, structured bounded redacted logs also in Hammerspoon console. CLI emits fixed stage/exit/error/type metadata to stderr, stdout receipt unchanged; no note, URL, chat ID, token, raw provider output or secret environment in report. Unknown output summarized, native error code preserved. Start failure/timeout must terminate the UI pending state; do not unlock an active task on timeout until actual termination. Reuse existing transport, package and UI build. No new daemon/storage. Telegram Experiments owns native CLI diagnostics; Hammerspoon owns task and WebKit trace. 
- [ ] Telegram script: stage-aware stderr diagnostic contract, safe native error projection; test synthetic spawn failures and native responses, no live send.
- [ ] Hammerspoon session/task: record structured events, stdout/stderr summary and source-owned diagnostics, terminal status, explicit copy action. Test success, failure, timeout, malformed output, privacy, copy without retry.
- [ ] UI: display copy logs on errors, copy feedback/fallback, report bridge failure category, preserve draft. Version/marker and installer consistency. Run tests and design build where available; record actual verification.

Implementation receipt: Telegram Experiments 0.11.3 d75595f94f0128fc4005ebeff78c9cf4bd0ad14a (3/3 injected native tests PASS). Hammerspoon 14/14 exact source fixtures PASS, including clipboard, privacy, launch failure and timeout; JS isolate. Full npm/design/build/macOS and independent S9 NOT_RUN. Cause of original user incident remains UNKNOWN until real trace. No new send issued.

## Owner acceptance — success feedback

Owner confirmed real Telegram delivery via screenshot and requested a short visible confirmation while retaining auto-close. Current success callback calls hs.notify.show; native macOS notification requires permission, actual reason for absent banner unverified. Use supported temporary native hs.ui.alert (pinned Hammerspoon2 c2bdb3413a23161f5882bb511ec2df8abbe832d8, HSUIAlert.swift and HSNotifyModule.swift) with duration 1.8 seconds and compact padding. Trigger once from the native receipt callback, distinct confirmed/sent and submitted text. No new UI bundle, no change to close timing, send, Data Pipes, or error logs. Protect receipt state from visual feedback failure. Fixtures: sent/submitted toast once, no positive toast on error/cancel, pending close still reports outcome, alert failure cannot prevent lane release. Device visual acceptance remains pending.

Receipt: native success feedback implemented using pinned public alert API. 18/18 exact source fixtures passed in JS isolate. Real toast appearance/duration on macOS and independent dual-circuit gate NOT_RUN. Existing owner screenshot confirms prior delivery only. React and Telegram source unchanged.
