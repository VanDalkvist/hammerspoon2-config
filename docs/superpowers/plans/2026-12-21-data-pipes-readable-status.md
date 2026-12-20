# Data Pipes status: separate a run result, history, and schedule

**Owner symptom:** Collection and Publication show “? No data”, while 26 sources are enabled, 25 of those completed history initialization, and “! Check” appears beside a future tick. Baselines: Hammerspoon `d15d9783bbfc9bb6aad3eb01a3b378017d0f6c1b`; harness `b40f226a3636a891cda91421f3a480337c2da0bf`; Meat `61b080f8e6dd351e4ba26f90244252eae590e4db`; collector `e858716588b5a5da0e94a3aed07fb3cce80b54ca`; Data Pipes config `5e11bba0839af9608c2efc8faf0202d7f6554a27`. Arch Loop `7442afa2cb6089484e17038d51ab322115fa855e`.

**Cause/invariant:** collector native status counts completed initial history, initializing, no checkpoint and blocked independently of last run. Meat's async event workers persist a terminal per-brick `sync` receipt; only those receipts supply message/record totals. Wake scheduler reports acceptance of each request with a matching ID, not completion; it does not prove why acknowledgement is missing. Present projection hides per-request outcomes and three history categories; the bundled reader collapses unavailable and absent outcomes to null. The optional ignored local bundle is built by install/link, not plain Git pull. The screenshot cannot prove its presence, database readiness, a failing source, or why one request is unconfirmed.

- [x] Keep existing compact card and no new watcher/dependency. Expose sanitized known reasons for absent/invalid receipt, unreadable store, missing reader; with older bundle show honest fallback, no guess. No raw SQLite/env/config/IDs/errors in the panel.
- [x] Present both dispatch results and next tick; preserve unknown, distinguish confirmed zero outcomes, and show counts by actual history status. Leave local-only routes and producer behavior entirely unchanged. Omit blank last-run counters when unknown, never fabricate zero.
- [x] Regression fixtures: same 26/25 screenshot shape, schedule mixed outcomes, no saved run versus empty successful run, per-tool read error versus other tool completed, ignored build missing, hostile codes and time validation, current HTML. No owner Mac, ingestion, publication or config edits. Document supported local bundle rebuild if relevant.

## Result

[Implementation](https://github.com/VanDalkvist/hammerspoon2-config/commit/a826d79b3e76580d7b3afdfeca3a882c074fe90f) reads only bounded labels and counts. Collection distinguishes initialized history and remaining categories: still initializing, waiting for first checkpoint, or blocked. Last-run results are not inferred from that progress or a Wake receipt. Personal (Self) and External (Шишкино) are the only publication routes in exact config; the other 24 sources are intentionally local-only. Approvals/freshness of those destinations are not inferred.

**Cloud Node 24:** screenshot-shape classifier RED on the old projection. Data Pipes projection and existing shell/model + generated HTML tests PASS. Native command payload without/with an invalid bundle reports different safe reasons. Temporary SQLite fixture using the pinned Host Integrations reader/writer: no file/no receipt, existing records, invalid per-operation record, inaccessible config path and no writes on reading; PASS. Full bundle esbuild/test suite, live native Mac reload, actual wake dispatch/automatic results NOT_RUN. Producers/config/PM2 were not changed. No source aliases, device logs or sensitive paths captured.

Apply by fast-forwarding `hammerspoon2-config`, rebuilding the existing local `build:pm2` artifact, and Reload Config. There is no need to restart PM2, start vArc or trigger ingestion/Publication merely to confirm the new labels.


## Outcome-first card — follow-up

**Scope and evidence.** Base Hammerspoon `5c34ca17ea28e08f1ecc12aeadfbb72939f3feef`. The existing card promotes source/group ratios and record counts over three owner questions: Did collection run? Did anything publish? When is the next wake? A constant readiness ratio does not tell whether the historical pagination cursor advanced. The native Collector status has aggregate readiness but not per-source unfinished state or cursor progression. Do not copy a source from a one-off operator diagnostic into the card, infer per-source identity from membership, or read the checkpoint database from Hammerspoon. The scheduler acknowledgement is not an operation result.

**Decision.** Reuse the Services rows, existing section note and established typography, no renderer/CSS variant or new dependencies. Only show a top history row when known unfinished/blocked; label stored state, not activity. Show Collection and Publication outcomes with their own receipt times and the smallest useful numbers. A Collection partial receipt with a known zero failed count means a page limit was reached; a missing count cannot prove the reason. Keep zero Publication changes distinct from missing data or a partial result. Schedule leads with the next time, adding a separate acknowledgement warning and a read-only next step when needed. Leave source policies, PM2, vArc, producer receipts and local settings untouched.

- [x] Add failing scenario tests at the public panel HTML and model boundary (normal receipts, unfinished history with advancing and no movement both unknown to the UI, one/both unconfirmed, missing/stale results).
- [x] Simplify the existing projection and remove unused source grouping from this consumer only. Preserve source/receipt validation, existing host sample and the unaffected panel.
- [x] Check the relevant tests plus actual narrow renderer at 320/380 CSS px, light/dark, no overflow and no large metrics. Record results with synthetic data only. Native macOS reload remains an owner check.

**Recovery and privacy.** Source-only change; linked panel already using the reader needs only Git fast-forward and Reload Config. Source aliases, positions, receipt logs and personal source IDs remain outside this public project. Roll back by reverting only the panel commit; no schema, scheduler or credential changes.


### Outcome-first verification

- Source implementation: `9f6b0ae96e9111d0e0d8291d3712620df2a28465`. The related PM2 composition assertion now checks the owner-visible outcome rather than the removed metric tile. No source-specific additions or new backend contract.
- RED observed against the prior projection on the visible history hierarchy. Exact candidate under Node 24: `data-pipes-status`, `service-sections`, `menu-ui`, and `pm2-status` suites PASS using the Git-sourced files and synthetic inputs. Existing native bundle absence in the fixture is expected; bundle/dependency files are unchanged.
- Actual Playwright / Chromium `131.0.6778.0`: 12 scenarios (320/380 CSS px, light/dark, good receipt with unfinished history, both requests unconfirmed with earlier receipts still shown, and failed/missing evidence). Three compact rows, no group/records metrics or progress bar, no horizontal overflow. At 380 CSS px the card measured 206 px with accepted requests, 227 px with the acknowledgement warning. Independent reviewer inspected both rendered 380 px warning screenshots; no clipping or confusion between terminal and schedule states. Screenshots are synthetic and were not committed.
- Independent source diff review found no blocker. macOS/Hammerspoon rendering and customer reload remain NOT_VERIFIED; no live collection, publication, PM2, or Runtime operation was run. Existing linked, built Hammerspoon needs only fast-forward and Reload Config.

**Learning.** A constant history-ready count is a checkpoint state, never evidence of movement. If moving status is needed later, the Collector contract must supply it; do not infer movement or a source name from folder membership, last aggregate message count, or scheduler acknowledgements.


## Local corpus vs remote publication — follow-up

**Owner question:** What exists on this Mac, and what was sent to the remote store? The renamed operation rows did not make their storage destination obvious. Base Hammerspoon `1385e278e181accf22b675e9086de0e639875ffe`. Contracts: Knowledge `360b9d30b30e784cb1b05e6c1c511b8e7bddbbe4` `src/publication.mjs`, `modules/{file-storage,publication,publication-journal,publisher}/index.mjs`; Meat `f32d53df76204720b88a33c64668e5b6909ae826` Knowledge composition/config; Collector `e858716588b5a5da0e94a3aed07fb3cce80b54ca` composition, checkpoints and message writer.

- Local message content belongs to the Knowledge JSON corpus. SQLite stores collection cursors, append-only historical publication confirmations, and separate operation summaries, not the corpus. A Collection write count is for the last pass, not unique new messages or corpus inventory.
- Knowledge's read-only status selects local candidates by enabled route and reads the local corpus; it does not inspect R2. Normal sync uses local publication journal lookups and conditional R2 PUT only. A successful PUT confirms creation; existing journal entries and PUT conflicts both count as unchanged. `records` counts visited matching local records per run (possibly partial), `failed` counts routes. Neither unchanged, scanned count nor zero uploads is evidence of current remote inventory or search indexing.
- Keep the existing transport. Show explicit Local Knowledge and Remote R2 rows with per-run outcomes/times. Use the existing tooltip to explain where content is stored, publication routing, and the optional exact visited local record count. Tell the owner when the remote total was not checked. Do not query/map private source IDs, keys, buckets, paths, or raw messages from the panel; no new native calls, data/route changes or remote starts. Keep automatic request acknowledgements separate.

- [x] RED/GREEN exact receipt shapes: local write count plus zero R2 uploads and nonzero visited local count; confirmed positive R2 uploads; partial route failure and unknown/empty results.
- [x] Check the actual panel flow at 320/380 CSS px, light/dark, and preserve the existing history and schedule semantics. Share only synthetic evidence. Linked checkout: Git fast-forward + Reload Config, no new build if the reader works. Native Mac verification separate.


### Local and R2 verification

- Exact implementation `688da3082ecc585add1e0ac7160d0b75413a5733`. RED: original row did not identify the local store. GREEN: four targeted Node 24 suites (Data Pipes, PM2 composition, Services, Menu UI); source-reviewed confirmed upload, zero upload, local-only visited count, incomplete, unconfirmed and absent receipts. Publication now labels failed routes correctly; local scan count lives only in the tooltip.
- Actual Playwright / Chromium `131.0.6778.0`: 16 synthetic cases across light/dark and 320/380 CSS px, including zero uploads with thousands of visited local records, unconfirmed wake, unavailable publication receipt and a partial publication with confirmed uploads. No horizontal overflow; normal card still 206 px at 380. An independent reviewer inspected both rendered 380 px themes and found no confusion between no new uploads and an unchecked remote total. No owner screenshot or private path/route data in Git.
- No new CLI, filesystem, R2 or status sampling paths. No remote inventory, live message, publication policy, or Mac verification was attempted. Existing linked Hammerspoon needs only fast-forward and Reload Config; no vArc/PM2 restart. For a live inventory, a separate source-owned read-only verifier would be needed; a routine sync or local journal is not a substitute.


## Actual totals — owner correction

Per-run counters do not answer how much data exists. The local Knowledge corpus is authoritative; count the completed, existing corpus read once per native publication. Its current selected-record count is not total. From the existing SQLite publication journal count previously confirmed document/destination pairs in the configured active bucket scope; previous confirmation does not assert current R2 contents. The compact card leads with these totals and keeps deltas secondary. Absent measurement is unavailable, explicit zero is a measurement.

Independent read-only proved the configured remote destinations can be exhausted by metadata pagination (no object bodies). For a real R2 total, use the existing scoped AWS credentials, HTTPS R2 adapter and configured buckets. Run a separately bounded metadata-only listing at most once per TTL; strictly validate each page and do not promote partial data. Remember exact last complete count and verification time across ticks, scope it to the account and assigned destinations, and show stale/unavailable separately from current count and from journal history. New scope must not inherit another's number. Cache or transport failure must not change publication success; list does not call PUT, GET object, write remote, widen permissions, or add a permanent service. A storage status read from the PM2 panel must not trigger native counting or network.

- [ ] Knowledge source: reuse corpus read, add a read-only scoped journal count, then separately measure/cache optional last verified R2 inventory via a bounded port. Test disabled/partial/zero, denial, incomplete listing, TTL, scope change, stale and healthy parity.
- [ ] Carry only bounded `localTotal`, `confirmedTotal`, `remoteTotal`, `remoteCheckedAt`, `remoteFreshUntil` through the existing Knowledge sync summary. Preserve compatibility with receipts missing new fields; no raw policy, aliases, names, credentials or message content crosses into the reader.
- [ ] Hammerspoon: two explicit totals; last measured R2 distinct from historical confirmations; compact deltas, and unknown/stale with a truthful timestamp. Verify generated UI at 320/380 px and no change to cadence or scheduler. Main-first small commits, normal separately authorized activation; do not verify on Mac or modify live R2 in this loop.
