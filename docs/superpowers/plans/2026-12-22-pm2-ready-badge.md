# PM2 readiness badge

Base: `35afee412aa6abe8428e05912cb1a199168d8e24`. Workflow: Arch Loop `7442afa2cb6089484e17038d51ab322115fa855e`. Scope decision: READY for the existing PM2 (Hammerspoon) presentation only. This follows the observed distinction between 13 online and one successful finite job marked idle.

## Contract and scope

Count registered services ready when online or when the existing service state accepts them as expected idle. Use that single classification for the title, tooltip, native menu, and panel footer. Label the ratio “ready”; never label the idle row online. Preserve separate product alerts, true failures, missing registration, stale/empty display, PM2 observation, and every scheduler, job, backup and action. No new I/O, timers, dependencies or service-name exception in the aggregate. Applicable local policy: AGENTS.md Automation modules and Branch policy; pure fixtures, source-only main publication, no native acceptance claim.

- [ ] RED existing native-menu/panel fixture: 13 online + one positively classified stopped job should be 14/14 ready; failed/late/unverified job should remain 13/14. Prove an independent application warning can coexist with 14/14 ready.
- [ ] Aggregate once in serviceState and reuse in every headline. Preserve honest per-process status and stale/empty behavior.
- [ ] Verify focused and existing PM2 model suites, review exact diff/readback, record device acceptance separately.
