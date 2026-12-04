# Memory panel quit actions

Owner requests close-process button beside memory list. Bounded scope: regular third-party top-level apps under /Applications; graceful HSApplication.kill (NSRunningApplication.terminate), explicit native confirmation, Cancel first, no force kill, shell or arbitrary PID dispatch. Capture native application handle in successful sample; require running identity and matching PID/bundle/path/kind, exclude Hammerspoon. Native result alert reports request, not confirmed termination; existing samples continue.

- [x] Shared menu-ui per-open registry of opaque action keys; escaped HTML, fixed nonce script only when actions exist, no network, strict current-window dispatcher, single dispatch per action, native confirmation in domain. Read-only panels unchanged; no bridge means buttons omitted.
- [x] Memory module owns eligibility, retained native handle and confirmation. Test cancel, invalid/stale target, exclusion and positive request. No new sampling.
- [x] Verify existing renderer, memory and PM2 regression fixtures; document device verification pending.

Review: shared UI has no app API, no direct command/PID payload, no lifecycle mutation outside domain. No PM2 changes. Native confirmation protects unintended page messages. Scope deliberately excludes raw background processes, system apps and helper processes. Hammerspoon 2 beta.4 source: https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/Hammerspoon%202/Modules/hs.application/HSApplication.swift ; https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/Hammerspoon%202/Modules/hs.ui/Dialogs/HSUIDialog.swift .

RED UI: Error: assertion failed; RED memory: Error: eligible quit action. GREEN shared panel, memory and PM2 fixtures PASS. Actual native dialog/quit, visual acceptance and independent S9 NOT_RUN. Single-use per open action, reopen to retry after cancel. Scope limited to eligible regular applications directly under /Applications.
