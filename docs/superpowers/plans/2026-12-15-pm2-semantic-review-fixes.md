# PM2 — исправления смыслового ревью

> Arch Loop / bounded follow-up, direct main. Owner requested implementation.

**Goal:** make the compact panel report evidence of job results, with stable meaning and honest freshness.
**Architecture:** source-owned receipts stay authoritative; read-only PM2 adapter reads the existing bounded Data Pipes wake log, projects only safe outcome enums; UI projectors own meanings. No new daemon, database, network call, or execution path.
**Tech stack:** existing CommonJS Hammerspoon2 / Node fixture tests.
**Spec:** preceding [short-status plan](2026-12-15-pm2-short-job-status.md), owner semantic review follow-up.

## S0–S5
- Base: hammerspoon2-config df2980afbd91fda2e5c623cd45291bbd41374c6b; AGENTS 58ab7dedeb6b9e94e22625bb40af15a122def356. Continuing same task; previous context recovery, workspace MAIN-001/Development-first/MOD-001/NATIVE-001 and map apply. Stage mvp. Local checkout/Mac unavailable.
- Source evidence: harness-settings ferma-scheduler bacaa299712abc64339c8928ffb9e5f2ea426fd3 resets counts on launch and updates updatedAt on scheduler restart; Ferma job receipts fbce71372b5d461a951a2a69ce1f8009f7164723 projects run inventory and run/batch counters. Wake script 10c24a0bdedc693d1e8c0f8c268b366b4093e1ba reports accepted/unconfirmed for two events every five minutes; Meat terminal result events are separate (telegram ce502f231334b528b291bdabb4fc118bf91c3a31, knowledge 61922d518609b65be9f96d9853d938da13e1a555). Collector status is checkpoint readiness, Knowledge status is local publication metadata, neither is a last terminal result receipt. Local Backup README 6bd68c3b1ed75e06ffe3b85eb610c433641ee350 explicitly distinguishes local backup from remote recovery.
- S1 applied previous memory: separate liveness, receipt and command eligibility; no false green. S3a legacy discovery SKIPPED (bounded).
- Map: retain preceding AP-011/014/015/018/020/025, AP-012/022/026/050, AP-032, AP-051/054, AP-028/056/057/076, AP-024/059. Bounded log read: AP-017/043/045, no raw log content, only fixed name, PM2 home path, safe enums and timestamps.
- P1 fix-now: stable Enrich ratio ready/(ready+pending) of recorded inventory, explicitly labelled last run/start, run and batch progress numeric only; import count scope and publish outcome/time explicit. No claim of live corpus coverage.
- P1 fix-now: Data Pipes admission from existing log, freshness and per-operation result unknown; unconfirmed/stale wake visible. Terminal execution results not locally persisted by current surface: actual collection/publication outcome blocked pending existing runtime evidence or source-owned receipt integration. No misleading inference from admission, no corpus scans on PM2 timer.
- P1 fix-now: local backup local creation, cloud recovery unverified. P2 fix-now: service process liveness labels, manual waiting/cooldown vs interruption, request feedback scoped to observed run identity.
- Scope READY for bounded source changes; terminal result integration deferred/blocked as above; no real service restarts, credential fixes or new monitoring. Existing native path and renderer preserved.

## S6–S7
- [ ] Write and run failing fixtures: ratio invariant across running/batch/idle; run identity changes clear action feedback; local backup claim; wake accepted/unconfirmed/stale/malformed, no raw data exported, unknown terminal result; explicit process liveness.
- [ ] Implement and run tests: Ferma projector, job-actions, local-backup-status, service-sections, PM2 bounded existing log observation and desktop-logic sanitized DTO. Preserve action authorization and controls. Use named status labels, no speculative metrics.
- [ ] Update affected tests, README and version, record source evidence and limitations in ledger/memory; verify main readback. Independent S9 and device checks separate.
S7: minimum scope, no new data producer or arbitrary log paths; terminal results remain visibly unknown. Existing install mapping preserved; no new module.

## S5–S7 — reopened scope, actual terminal evidence
Runtime source confirms existing result events lack a documented durable observation query. Direct producer integration now selected: [Meat event receipt plan](https://github.com/VanDalkvist/varc-meat/blob/main/docs/superpowers/plans/2026-12-15-data-pipes-event-result-receipts.md), producer cf02530ba24bc345c5e8504d35cb4489178d167b. Each independent event adapter records its own allowlisted automatic terminal result to its local private state file. No extra service or product operation. Consumer adds independent modules/data-pipes-status, injected through desktop-utilities; read exact bounded receipt paths, display collection and publication separately with last observation time, stale >15 min, invalid/missing/future timestamp unknown. Wake clock retains admission and freshness separately. Status/read IO only, existing timer reused. Test both producer-shaped receipts and missing/partial/disabled/unknown/stale, PM2 offline, rejected fields. Scope READY. Native activation requires the two updated bricks (0.6.2) and panel reload. Prior deferred outcome gap is now addressed in this slice.
