# PM2 readiness badge

Base: `35afee412aa6abe8428e05912cb1a199168d8e24`. Workflow: Arch Loop `7442afa2cb6089484e17038d51ab322115fa855e`. Scope decision: READY for the existing PM2 (Hammerspoon) presentation only. This follows the observed distinction between 13 online and one successful finite job marked idle.

## Contract and scope

Count registered services ready when online or when the existing service state accepts them as expected idle. Use that single classification for the title, tooltip, native menu, and panel footer. Label the ratio “ready”; never label the idle row online. Preserve separate product alerts, true failures, missing registration, stale/empty display, PM2 observation, and every scheduler, job, backup and action. No new I/O, timers, dependencies or service-name exception in the aggregate. Applicable local policy: AGENTS.md Automation modules and Branch policy; pure fixtures, source-only main publication, no native acceptance claim.

- [x] RED existing native-menu/panel fixture: 13 online + one positively classified stopped job should be 14/14 ready; failed/late/unverified job should remain 13/14. Prove an independent application warning can coexist with 14/14 ready.
- [x] Aggregate once in serviceState and reuse in every headline. Preserve honest per-process status and stale/empty behavior.
- [x] Verify focused and existing PM2 model suites, review exact diff/readback, record device acceptance separately.

## Scoped acceptance / learning

- RED on source base: expected `14/14`, observed `13/14` with 13 online and one projected `✓ idle`. GREEN on exact code candidate `b15a23a6c4c4b62ef0fc1a30d071ed37897dca46`: nine affected Node 24.24 suites passed against the repository fixture source bytes. The separately dependency-bound SQLite/esbuild reader suite was NOT_RUN: pinned packages are not installed in the source-only fixture runner. It is unchanged in this slice.
- Independent source review and independent V8 black-box projection: GO at `b15a23a6c4c4b62ef0fc1a30d071ed37897dca46`. Confirmed successful finite run, overdue/failed receipt, stale sample, and a separate product warning while `14/14 ready`. The latter is intentional: ready counts registered supervisor entries; Attention is a separate application signal.
- Scope stops at linked config source; no native Mac reload, real scheduler action, backup effect, or device acceptance was performed. NO_CHANGE to standing workflow rules: the local safeguard is the existing expected-idle policy reused by the aggregate, with a regression fixture.
