# Ferma periods in the PM2 panel

> For agentic workers: use Superpowers test-driven development and record evidence in Arch Loop.

**Goal:** The existing Services → Ferma panel must show separate 30d/90d/180d Import and Publish receipts, plus unchanged Enrichment. A catalog entry can appear before PM2 installs it, but never appears active without evidence.

**Baseline:** Hammerspoon `6e8caff4a24287ffa9172709695b9e2b42c33bb4`; scheduler `db7cf1df4617b660c616df6fef3469dbc75df8a2`; prior [auto schedule](https://github.com/VanDalkvist/harness-settings/blob/db7cf1df4617b660c616df6fef3469dbc75df8a2/docs/superpowers/plans/2026-12-20-ferma-pm2-scheduled-periods.md). Owner observed three old rows; device registration was not established by that screenshot. Vanya UI `fe096a5497d82d31294fd179f5168492d32643e0` context: preserve the deployed native Services renderer, typography and theme; no redesign or dependency changes.

**S4 diagnosis:** PM2 RPC already sanitizes and retains every registered process name. `service-sections.js` prefilters the Ferma section at three literal names, so additional jobs fall to Other; `ferma-jobs.js` separately lists only those three status files and decides metrics from exact ids, and `desktop-utilities.js` routes action messages by another positional list. A UI screenshot reproduces the visible symptom but cannot prove what is installed in PM2. The manual start boundary in `job-actions.js` is deliberate and remains.

**S5 decision / Architecture:** Expose the producer's one existing static PM2 process definition as plain JSON, keeping the same names/args/credentials/schedules. PM2, status, upgrade and the Hammerspoon read-only view consume it. The panel joins exact PM2 name and per-job receipt; does not execute producer code, run PM2 CLI, poll more often, or infer readiness. Unknown/missing/stale distinct. File path construction requires validated bounded ID. Manual commands remain authorize-by-operation with existing check; display membership does not authorize an effect. Long jobs expose log copy only.

- [ ] A1: convert the exact producer process definitions to public machine-readable JSON; replace the old CJS artifact and all consumers, prove exact declaration/reconciliation unchanged.
- [ ] A2: derive section membership, view rows, receipt and log paths and feedback identity from the same observation/catalog. Use status IDs, not row order. Add tests for three different periods/counts, future benign manifest job without code changes, missing/invalid manifest/receipt, wrong period, stopped PM2 and no controls for unattended jobs.
- [ ] A3: render actual panel HTML with seven synthetic rows at narrow widths, confirm same buttons and no clipped content. Independent read-only circuits; preserve source and native Mac gates. No local activation, no PM2 or vArc restart, no data operation.
