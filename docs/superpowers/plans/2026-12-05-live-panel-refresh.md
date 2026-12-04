# Live panel refresh · INC-HS-004

Owner confirms quit button successfully closes app; open RAM list remains unchanged. Current panel loads HTML once at open; collectors update menubar only. Scope: publish existing snapshots into active panel, refresh memory on native didTerminate event with coalesced in-flight retry, bounded one-shot fallback after quit request if watcher unavailable. Do not remove an app on successful quit request alone. Preserve normal 5s/30s intervals; no additional recurring poll. One WebView stays open. Generation-scoped action registry invalidates old callbacks; update only on meaningful model change, no navigation when closed. Existing safeguards remain.

- [x] RED/GREEN shared active panel update, stale action rejection, closed panel no work, collector notification.
- [x] RED/GREEN memory termination event, app remains until observed exit, in-flight resampling and quit fallback; PM2 existing sample publication.
- [x] Document device acceptance open. Upstream beta.4: https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/Hammerspoon%202/Modules/hs.application/hs.application.js supports didTerminate via NSWorkspace. Use existing panel interface and loadHTML for this bounded repair; no React migration in this slice.

RED: TypeError: p.update is not a function; Error: live publication and native termination subscription; Error: expected 1, got 0; GREEN: shared UI, memory and PM2 synthetic fixtures PASS. Device native event, in-place reload and actual removal NOT_RUN; independent S9 and local gitleaks NOT_RUN. WIP.
