# Ferma periods in the PM2 panel

> For agentic workers: use Superpowers test-driven development and record evidence in Arch Loop.

**Goal:** The existing Services → Ferma panel must show separate 30d/90d/180d Import and Publish receipts, plus unchanged Enrichment. A catalog entry can appear before PM2 installs it, but never appears active without evidence.

**Baseline:** Hammerspoon `6e8caff4a24287ffa9172709695b9e2b42c33bb4`; scheduler `db7cf1df4617b660c616df6fef3469dbc75df8a2`; prior [auto schedule](https://github.com/VanDalkvist/harness-settings/blob/db7cf1df4617b660c616df6fef3469dbc75df8a2/docs/superpowers/plans/2026-12-20-ferma-pm2-scheduled-periods.md). Owner observed three old rows; device registration was not established by that screenshot. Vanya UI `fe096a5497d82d31294fd179f5168492d32643e0` context: preserve the deployed native Services renderer, typography and theme; no redesign or dependency changes.

**S4 diagnosis:** PM2 RPC already sanitizes and retains every registered process name. `service-sections.js` prefilters the Ferma section at three literal names, so additional jobs fall to Other; `ferma-jobs.js` separately lists only those three status files and decides metrics from exact ids, and `desktop-utilities.js` routes action messages by another positional list. A UI screenshot reproduces the visible symptom but cannot prove what is installed in PM2. The manual start boundary in `job-actions.js` is deliberate and remains.

**S5 decision / Architecture:** Expose the producer's one existing static PM2 process definition as plain JSON, keeping the same names/args/credentials/schedules. PM2, status, upgrade and the Hammerspoon read-only view consume it. The panel joins exact PM2 name and per-job receipt; does not execute producer code, run PM2 CLI, poll more often, or infer readiness. Unknown/missing/stale distinct. File path construction requires validated bounded ID. Manual commands remain authorize-by-operation with existing check; display membership does not authorize an effect. Long jobs expose log copy only.

- [x] A1: convert the exact producer process definitions to public machine-readable JSON; replace the old CJS artifact and all consumers, prove exact declaration/reconciliation unchanged.
- [x] A2: derive section membership, view rows, receipt and log paths and feedback identity from the same observation/catalog. Use status IDs, not row order. Add tests for three different periods/counts, future benign manifest job without code changes, missing/invalid manifest/receipt, wrong period, stopped PM2 and no controls for unattended jobs.
- [ ] A3: render actual panel HTML with seven synthetic rows at narrow widths, confirm same buttons and no clipped content. Independent read-only circuits; preserve source and native Mac gates. No local activation, no PM2 or vArc restart, no data operation.

A1 producer: `ae252f1188f97da4a506683bb58c72b30bad195e`; deep equality between previous CJS export and final JSON; 13 declarative PM2 processes unchanged. 21 host/core/child-process fixture tests passed. A2: old panel lacks the catalog/parser and fails the new regression; candidate reads exact IDs, per-period receipts and independent logs, shows seven named rows. Targeted Node suite passes; repository full test:pm2 reached unchanged operation-results reader but the isolated checkout lacks its native development dependency `@vanya/host-integrations/credential-file`. Full installed suite, native WebKit and Mac NOT_VERIFIED.

R1 `a0cb1a7`: code review P2 found an old unscoped result under a reused ID could be shown for a retargeted non-monthly period despite lacking period evidence. RED reproduced `Running` instead of `Status unavailable`; R2 requires explicit scheduled period for long rows. Prior 30d receipts with no conflicting fields still display correctly. Exact producer-derived HTML passed all seven row labels and independent Import counts. Cloud browser geometry NOT_RUN (local file URL prohibited; command image lacked Chromium executable); Mac never touched.


## Compact Ferma follow-up (owner request)

S4/UI: seven full-size rows are mechanically correct, but duplicate the verbose job treatment and push the contents below the fold. S5: one Ferma card, small Import and Publish group headings, 30d/90d/180d compact rows; each row retains its native metric/progress, last/next and existing log/control paths. One rich Enrichment row stays. Period labels, group membership and processes continue to come from the shared catalog; no extra names or scheduler/credential/deploy changes. Render at ~380 CSS px, measure overflow and visible row density if a real browser can run; semantic HTML check is not a substitute. Keep visuals in existing Services surface. Rollout remains two checkout pulls and Hammerspoon reload only.

Compact RED expected two group headings, got zero. GREEN independent Import/Publish groups with 3 rows each, 1 preserved Enrichment row, menu renderer, PM2 observation fixture, exact import metrics and group layout/log ARIA assertions. Browser acceptance separate.
