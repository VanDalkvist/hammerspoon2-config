# Architecture improvement memory

## 2026-12-10 — provider tag and native UI evidence
- Context: optional local VPN panel.
- Symptom: existing provider manifest version 0.1.0 had no accessible expected SemVer tag; remote test runtime lacked network and macOS.
- Cause: package source availability, release availability and device acceptance are independent.
- Use next time: resolve actual Git SemVer tag before consumer installation; run pure tests separately, keep unbuilt native features disabled, record actual UI/device verification independently.
- Evidence: [VPN-01 review log](review-log.md).

## 2026-12-10 — independent selector commands
- Context: VPN-08, owner retired Ultimate VPN.
- Symptom: selecting a node had topology-dependent side effects; earlier green CI permitted three PUTs on one click.
- Cause: implicit routing transitions combined with manual selection; duplicated domain projection in adapter/service.
- Use next time: keep explicit operations single-target, make global mode read-only for this product, derive snapshot once from port observations in the service. Test exact native writes and failures; run packed DOM interactions plus native acceptance separately. Monitor Cloudflare to terminal result.
- Evidence: VPN-08 review-log, red build 189aed48 and green daf05e0e.

## 2026-12-10 — semantic independence and query freshness
- VPN-09/10: zero cycles and syntactic DI can coexist with cross-route semantic coupling.
- Keep provider-specific selector binding and decoding in the adapter; domain intersects independent membership facts and owns command eligibility. Test missing/malformed neighboring selector and disjoint membership with actual native HTTP fixture and injected port.
- Composition entry owns mount/host wiring. Test component import separately from packed startup.
- A failed measurement permits continued use of controls only with a fresh successful snapshot. Unknown refresh/transport outcome marks stale; verify both recovery branches in packed UI.
- Evidence: VPN-10 review log, red 9f5ed93f, green a896cec8.

## 2026-12-10 — compact product review and route verification
- Actual browser geometry catches layout regressions even with green functional/DS checks. Preserve baseline and impose measured ready-state budget; rejected 314px/8 visible, improved 249px/10.
- Packed inline JS appears in body.textContent: query actual rendered main for negative UI assertions.
- Selector existence and readback do not establish rule routing; AI/ordinary gate verification must inspect active /rules and actual traffic. Never infer live Mac config from historical installer.
- Evidence: VPN-12 ledger and original browser captures.

## 2026-12-11 — VPN-16: композиция до выбора компонентов
- Контекст: VPN-11–16, компактная macOS-утилита с частым выбором серверов.
- Симптом: успешные функциональные тесты и Design Lint сосуществовали с перегруженной панелью; при недоступности групп пропадали управляющие элементы. Первые изменения внутри набора существующих компонентов сохраняли крупную верхнюю область.
- Причина: преждевременная фиксация на публичных примитивах и локальных улучшениях; не был задан бюджет рабочего пространства и проверяемый состав основных действий. Это интерпретация хода итераций, а не изолированный причинный эксперимент.
- В следующий раз: сначала сформировать композицию по пользовательским операциям и ограничениям окна. При крупном редизайне с разрешением владельца свободно перебрать дешёвые интерактивные варианты, удалить повторяющиеся заголовки/селекторы, перенести второстепенную диагностику; только затем подобрать или развить примитивы DS. Сохранить узнаваемые отключённые элементы, область действия списка и честные неизвестные/устаревшие состояния. Измерять позицию первого элемента и число полностью видимых строк при фиксированном viewport; вместе проверять доступность, длинные значения, focus/keyboard, light/dark, ошибки и реальные операции. Порог выводить из конкретного сценария, не устанавливать универсальную высоту.
- Доказательство: [VPN-11](vpn-11/README.md), [VPN-12](vpn-12/README.md), [VPN-14](vpn-14/README.md), [VPN-15](vpn-15/README.md), [VPN-16](vpn-16/README.md). На синтетических прототипах при 370×540: начало списка 229 → 112 → 47 CSS px, видимых строк 9 → 13 → 15 из 16; при 320×480 в VPN-16 — 13, без горизонтального переполнения. Хедер 43 px. Разрешение на свободное проектирование относится к VPN; native WebKit, реальная маршрутизация, полная доступность и перенос результата в production ещё не подтверждены.

## 2026-12-11 — VPN-19: свободная композиция и обязательная приёмка
- Контекст: VPN-18, перенос компактного прототипа в React.
- Симптом: CI 7f7e5237-7e1f-4aad-9387-9cf1877c6805 завершился fail на 0.7.0 после 39 успешных тестов; владелец получил ту же ошибку при локальной установке.
- Причина: после редизайна сохранены токены и хуки DS, но исключены все реальные общие JSX-компоненты. Канонический линтер явно требует их использования. Ошибка процесса: команда установки была передана без проверки terminal CI на целевом коммите.
- Применять: сначала определить композицию и бюджет; подобрать существующие подходящие примитивы по фактическим публичным API, сохранить продуктовые контролы только там, где их семантика/геометрия требует локального решения. Разрешение на свободную композицию сохраняет переиспользование, строгий линт и built CSS/Markup. Не добавлять фиктивные компоненты и не обходить проверку. Перед передачей команды установки прочитать terminal build outcome и логи на точном финальном SHA, включая packed/browser сценарии. FAIL/queued/running блокируют передачу для приёмки.
- Evidence: [VPN-19 plan](../superpowers/plans/2026-12-11-vpn-shared-primitives.md), [0.7.0 failing source](https://github.com/VanDalkvist/hammerspoon2-config/commit/404256b8bb9894046869f3cfbd2298ba12f1c294), [DS harness](https://github.com/VanDalkvist/vanya-ui/blob/fe096a5497d82d31294fd179f5168492d32643e0/scripts/design-harness.mjs).

## 2026-12-11 — VPN-21: semantic state and presentation oracle
- Context: VPN-20 source review found four defects despite green browser CI.
- Cause: selected selector readback was visually conflated with readiness; automatic provider ignored empty first source; pending key omitted action arguments; row geometry counted window intersection while ignoring scroll clipping.
- Apply: inspect existing domain contract before expanding it, keep readiness reason at provider, map to explicit degraded presentation and preserve permitted off command. Use small pure Presentation Model transitions, exact pending command identity plus synchronous single-flight, explicit vs automatic provider choice, measurement failure scoped to current observation. Measure visibility inside actual scroll viewport; include scrolled case where prior oracle demonstrably miscounted.
- Evidence: [VPN-21 plan](../superpowers/plans/2026-12-11-vpn-state-review-fixes.md), CI 84a18bde-a1df-403f-ba70-63c13f2fc3f7 (47/47, 20 commands, 8 attempted writes, 0 browser errors).

## 2026-12-11 — VPN-22: system appearance and local settings boundary
- Context: native screenshot revealed ambiguous sun-like settings icon and missing chosen-country affordance. Owner requested system-only theme, copy daemon lifecycle commands, open config in default editor.
- Apply: if system-only theme is required, use DS applyTheme from composition root + media listener; avoid hook reading persisted overrides. Keep native local effects in small allowlisted host port with explicit results independent from network snapshot. Copy fixed privileged commands only; resolve config path from installed service definition, no caller-supplied path, no secret-bearing config reads. Extract flags from fresh observed eligible node names; no guessed location or traffic claim. Test exact native payload, negative cases and no helper/lifecycle calls; test packed UI system appearance and flag transitions. Linux emoji rendering differences require native Mac smoke.
- Evidence: [VPN-22 plan](../superpowers/plans/2026-12-11-vpn-settings-system-theme.md), red d090b06c, green a4a8887d-04f9-4b3c-82f4-8b5d4c71972c (49/49, 3 native actions, 20 VPN commands, zero errors).

## 2026-12-11 — VPN-24: favorite identity, independent sampling and actual visible icon
- Keep favorites keyed by exact selector member, preserve absent favorites, always include selected eligible member in favorites without automatically saving it. Verify persisted pressed state explicitly: unstar on selected row leaves row count unchanged.
- Separate sampled health lane from mutation lane; invalidate by selection/epoch, bound timeout and expiry, keep DIRECT result separate from node result. A delay sample establishes endpoint reachability only. Keep native persistence and timers host-owned.
- Test settled computed color on the visible SVG itself; shared ActionButton hover can override button color even with a passing attribute assertion. Browser audit must remain read-only for DS source inventory. Read terminal CI and inspect real captures before handing off.
- Evidence: [VPN-24 plan](../superpowers/plans/2026-12-11-vpn-favorites-health.md), build d24a4939-734e-45f0-9859-7aed65072a49.

## 2026-12-12 — VPN-25: install handoff and product refresh gap
- Owner EALLOWGIT reproduced by supplied local log; CI and README explicitly allow Git dependencies while chat omitted that flag. Terminal green build alone cannot certify a different installation command. Keep one canonical project-scoped install/update contract; verify exact flags and restrictive npm policy; never change user's global npm config to solve package-specific install.
- Copy-mode installer appending changed line-oriented try/catch entrypoint can leave unpaired try. Verify old installed configuration upgrade with syntax/one-registration fixture; linked checkout path remains distinct.
- For subscription refresh use provider API PUT and per-provider receipt; reads and latency probes do not fetch subscription updates. Preserve independent observation and command outcome, invalidate health across content updates even if name remains the same. 
- Evidence: VPN-25 review-log, owner installation receipt and VPN-24 exact source. Review-only; fixes not verified.

## 2026-12-12 — VPN-27: preserve incremental owner requirements during execution
When owner adds requirements while implementation is in progress, persist each in the canonical acceptance plan before continuing, carry unfinished findings explicitly, distinguish source presence from tested completion. Selected row list latency and sampled connection health need independent projection; a failed health sample can hide valid list latency. Confirm viewport clipping for pinned selection including actual overlay, and accessible hover controls. Evidence: [VPN-27 acceptance](../superpowers/plans/2026-12-12-vpn-header-list-acceptance.md). OPEN; lessons provisional until verified.

## 2026-12-12 — VPN-27 terminal lessons
- One canonical scoped update command must be invoked in CI under restrictive npm configuration. Test prior copy-mode init including exact historical dangling try; preserve unrelated code, back up native files, verify syntax and rollback on failure. Separate linked checkout guard.
- A sticky/pinned overlay may pass geometry assertions but intercept clicks. Verify a real top-row click with selected node offscreen, reserve normal-flow strip space, compute visibility in unpinned coordinates to avoid feedback; test both scroll directions and resizing.
- Distinguish pointer focus from keyboard focus: :focus-within leaves a clicked row star visible after mouse leave. Actual Tab and mouse-leave assertions plus screenshots exposed and verified correction with :focus-visible.
- Distinguish current sampled health, manual group measurements and last-known provider delay; preserve valid history even when selected health fails, clear local measurement cache across subscription refresh. Per-provider outcomes and explicit command result survive later healthy snapshots; no automatic replay.
- Evidence: [VPN-27](../superpowers/plans/2026-12-12-vpn-header-list-acceptance.md), Cloudflare 8260e722-d194-4115-9c98-e8972376440e, 67/67, eight browser journeys, zero errors. Native acceptance and independent S9 still open.

## 2026-12-12 — VPN-28 review lessons (verified source / provisional live cause)
- Mihomo upstream 85c1798f7dad757620dcbcc5c7b5c9cc7d02836e splits runtime proxy and provider namespaces, including individual delay name resolution. Provider-owned nodes use native /providers/proxies/{provider}/{name}/healthcheck. Model provider inventory and endpoint ownership explicitly; synthetic loopback should return 404 on wrong namespace. A numeric history and missing fresh latency can coexist. Owner symptom reported; installed version and exact HTTP response unverified. Keep actual route and sampled latency separate. See VPN28-01/07.
- Immutable HTML/helper pointer does not make independently loaded native host atomic. Pin host/asset generation consistently, cover linked auto-reload and copy->link migration. Validate actual full installer and rollback, not only component receipts. Source-extracted buildConfig reproduced duplicate registration.
- Removing UI controls must remove corresponding panel-authorized command entrypoints; provider public contract remains separate. Source-extracted handler accepted old power(false).
- Manual delay cache precedence needs newer observation reconciliation: source-extracted pure model retained null despite fresh provider 75. Preserve history honestly and use measurement freshness, not indefinite precedence. Evidence VPN-28 ledger, no repair/CI/native proof yet.

## 2026-12-12 — VPN-29 terminal learning
- Before changing a controller contract, inspect the exact upstream router and response statuses. Provider-specific healthcheck and ordinary delay are separate native namespaces; regression server must reject wrong route. HTTP 404/auth/transport/invalid body means unknown; native 503/504 indicates failed sample, not proof of entire Internet outage. Device verification still required.
- Native group-delay handler can reset fixed selection in non-Selector groups. Explicit manual-group preflight is required; update stale tests to check zero calls for invalid group, preserve actual readback failure tests. Do not waive precondition for an old green test.
- Native URLTest records timestamped history. Manual delay overrides must expire when authoritative history/provider membership changes; keep last-known data separate from live health.
- Native host and assets require exact protocol epoch and lifetime generation pin. New host refuses incompatible generation; old running host must reload. Validate copy->linked transition against real historical owned entrypoints and full installer publication/rollback with temp files. Shared host files stay owned by broader installer.
- Evidence: [VPN-29](../superpowers/plans/2026-12-12-vpn29-contract-delivery.md), CI 5947ce83-dfa5-4018-a225-e514a562d234, 72/72, 8/8, zero browser errors. Native/independent verification incomplete.

## VPN-30 learning
- Persist view preferences in native fixed-key storage; WebView destruction resets React state. Retain requested subscription id through absent inventory and confirm writes.
- Operation receipts belong in an overlay with explicit expiry/dismissal; compare actual row and viewport geometry before/after receipt. Persisted favorite stars remain visible independently of pointer focus.
- Packed tests must wait for actual DOM readiness; optional guards avoid premature null dereference while preserving behavioral assertions. DS tokens apply to new notices. Evidence: VPN-30 plan and terminal CI 8d4718d3-f451-4990-8709-5026f9a37269.

- 2026-12-12 — Tools Manager: normalizing persisted preferences for display can mask incomplete storage readback. Confirm writes against the complete stored permutation before reporting success. Regression reproduced with partial readback; fixed in isolated preference contract (9/9 tests). Native adapter and UI pending.

- Tools Manager: macOS position persistence depends on native identity; beta.4 JS API lacks autosaveName/position, so source-only create-order checks cannot establish physical placement. Keep draft, confirmed saved preference, boot creation intent and observed placement distinct. Historical copy installer inserted blank lines between try/catch; stage actual owned init migration before runtime copies. See Tools Manager plan; native evidence pending.

- Tools Manager owner feedback: keep the interface self-explanatory; rows and one action, errors only, instructions in tooltips. Include the manager gear in the same inventory/order/creation contract as its peers. Review overlay is opt-in via shortcut.

## VPN-31 learning
- One native menu item can display a non-template local image before its title (verified Hammerspoon2 beta.4 source). Reuse sanitized DIRECT receipt and existing lifecycle; node latency and direct health are independent. Require added immutable image assets with generation protocol, test failed publication and expiry/invalidation. Actual AppKit rendering remains a separate device gate. CI f3c3f3ed-be93-44bb-844c-dd16064cc281, 81/81 and 8/8.


## 2026-12-15 — PM2: короткий статус по доказательству результата
- Симптом: зелёный статус супервизора сосуществовал с заблокированной продуктовой задачей. Причина подтверждена исходником: общий state вычислялся по PM2 process status.
- Применять: агрегировать наблюдаемые доменные receipts и явную недоступность управления отдельно от ливнесса; штатное ожидание и завершившийся конечный процесс сохраняют нормальное состояние. Missing/stale receipt остаётся неизвестным; online планировщика не доказывает результат. Основная строка показывает короткий результат и существенную причину; технические детали доступны в подсказке. Не добавлять отдельный сборщик или scheduler ради проекции существующих receipts.
- Evidence: [PM2 short status](../superpowers/plans/2026-12-15-pm2-short-job-status.md), e8e38fd/3b88261/d575092. Exact V8 fixture verification; independent/native acceptance open.


## 2026-12-15 — semantic status and terminal event receipts
- Keep each visual metric's denominator and temporal scope stable; represent run progress separately. Manual waiting and a blocked launch are independent facts. Clear stale command feedback when observed run identity changes.
- Wake admission is distinct from an automatic sync terminal outcome. Reuse source-owned sanitized terminal result at the existing event boundary, bounded consumer read, separate timestamp and stale/unknown states; never infer delivery/result from a green PM2 process. Local copy receipt does not prove remote recovery. Evidence: [PM2 semantic plan](../superpowers/plans/2026-12-15-pm2-semantic-review-fixes.md), producer cf02530. Native/independent acceptance open.


Owner requested common varc-ops SQLite history. PM2 uses a bounded read-only latest-result query and keeps result observations separate from PM2 process and wake status. `VARC_OPS_DB_PATH` resolved from the owner env source; no per-brick JSON fallback. [Plan](../superpowers/plans/2026-12-15-varc-ops-reader.md).


## PM2 shared local readers
- Compose owner config and local result readers through Host public capabilities. Keep product-specific receipt projection at the consumer. Reuse existing local build and native Node task; ignore generated private source, preserve missing dependency as unknown and avoid duplicate SQL/config fallback. [Evidence](../superpowers/plans/2026-12-15-pm2-host-integrations.md).


## Enrichment compact status
Enrichment compact metrics (2026-12-15): source 4cce86b, Hammerspoon 0.17.15. Real metric comes from Ferma 0.19.1 public audit projection: remaining = raw observed corpus minus verified resultPresent; coverage bar = verified/total. Existing vArc manual launch preserved, active native run disables button, compact run verified/budget, idle/paused/failed/unknown explicit. No scheduler Enrich counter or stale log copy. Existing Node task observes Ferma from owner workspace checkout. Exact isolated Ferma jobs and PM2 full fixture files PASS incl native run envelope. Native Mac, installed brick, full dependency suite and independent S9 NOT_RUN. Ferma tag v0.19.1 public progress source verified; existing brick range 0.* unchanged. Activate updated Ferma checkout and managed brick via native upgrade, reload panel. Actual progress sample shown in chat is synthetic.


## Compact native service panels
- Give important operational numbers their own visual line and keep text at readable sizes. Preserve job state, controls and full diagnostics; shorten visible schedule and reason copy, with detailed dates available on hover. Test rendered HTML at the actual narrow viewport in both themes; shrinking typography is not a geometry fix. [Plan and evidence](../superpowers/plans/2026-12-15-pm2-readable-composition.md).


## Operational dashboard composition
- Reuse established native observation and product APIs. Display business counts, last outcome and runtime state separately. Configuration group membership, historical readiness, terminal sync metrics and current execution are distinct observations. Do not generate per-group counts from global totals. Keep normal status visually quiet, failure codes in diagnostics, and important metrics prominent. Verify narrow geometry in both themes. [Plan](../superpowers/plans/2026-12-15-services-vpn-pulse.md).
