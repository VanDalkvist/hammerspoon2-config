# PM2 compact menu

Owner asks for useful compact menu instead of PM2 3. Baseline 4f8e66f: direct read-only RPC and 30s cadence; live device verification of previous repair remains open. UI-only slice; no new dependencies, settings, timers or service lifecycle calls. Native template server icon, online/total ratio; warning symbol when any process not online, unknown symbol/— for unavailable, empty distinct 0/0. Native foreground for all appearances. Menu rows show status, RAM, CPU, restart count inline, non-online first; stale snapshot explicitly identified. Tooltip retains PM2 identity and observation status. Ratio describes observed PM2 membership, not expected configuration or application health.

- [x] RED fixture for native icon/ratio, offline/unknown/empty, sorting and inline metrics; preserve transport tests.
- [x] Implement within existing pm2-status presentation; fallback to text PM2 ratio when symbol unavailable.
- [x] Verify fixture and unchanged RPC/cadence. Device smoke and independent S9 review remain separate.
- [x] Record results in cycle ledger.

Plan review: reuse existing process snapshot and native SF Symbols; no new composition boundary. Keep stale/unknown separate from healthy. Do not infer absent expected services from observed total. No broader redesign.

RED: Error: expected —, got PM2 ?. GREEN: UI and previous RPC fixture PASS in JS isolate. Native device and independent S9 NOT_RUN; no transport diff.
