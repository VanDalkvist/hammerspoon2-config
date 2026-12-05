# Cycle 20 — Ferma pipeline status

Owner requested independent scheduled Ferma jobs and beautiful progress. Source-owned schedule/receipt contract is in harness-settings. PM2 panel accepts injected extra sections; separate read-only Ferma view projection validates receipt schema, marks unavailable/stale and distinguishes scheduler online from run outcomes. Actual import/enrichment denominators labelled; publication phase only. Existing 30s poll and WebView lifecycle unchanged. Synthetic projection and PM2 regressions PASS in JS isolate. Native macOS, independent S9 and local secret scan NOT_RUN. WIP.

Follow-up: observed current batch selected/done/verified progress rendered independently of cumulative queue counts; regression fixture PASS.