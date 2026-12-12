# VPN-32 / Network X-Ray — reference research and first vertical slice
Date: 2026-12-12. State: DISCOVERY / prototype proposal. Owner expressed interest in actual route tracing, visual flow, and AI-service/geography diagnostics; other ideas remain in backlog. Product solution undecided. Baseline 7116e95d393be358d02ba4b37f9a951aad048e3a, VPN 0.11.2. Reference research skill VanDalkvist/skills 2eb08f4bb294b41732dcc12434b06240a08ecc85 reference-research/SKILL.md. Existing user jobs and constraints in vpn-product-discovery.md; exploratory direction; no solution, layout or implementation approved. No runtime changes.
## Research evidence and transfers
- Mihomo official API https://wiki.metacubex.one/en/api/#connections : GET or WS /connections provides active id, metadata, start, chains, providerChains, rule, rulePayload, bytes; /rules lists policy; /dns/query exposes controller resolver answers. Exact upstream MetaCubeX/mihomo 85c1798f7dad757620dcbcc5c7b5c9cc7d02836e tunnel/statistic/tracker.go shows chains originate from actual connection. adapter/outbound/base.go appends adapters to chains, provider chain in parallel. Need confirm ordering for installed version and nested groups via live evidence before visual normalization. Read-only, no DELETE/PATCH. API only observes connections handled by Mihomo, not system-wide packet traces. Short connections can be missed; matched rule and group are evidence from active connection, not inferred from selected server.
- https://github.com/MetaCubeX/metacubexd (official dashboard, PRODUCT.md and connections page): inspect rule, chains, host/process, traffic; transfer actual connection drilldown, avoid full admin dashboard.
- https://github.com/remnawave/geocheck/tree/581444c009cbb90f07a8a383fdb92f101eabafeb README: JSON, ~40 GeoIP sources, OS connectivity endpoint checks, path/ASN, service availability, interface selection; transfer source disagreement and measurement provenance. CLI needs native route/raw socket validation; Docker host networking on macOS sees VM, not native Mac. README inspected; no binary executed or demo image viewed.
- https://github.com/vernette/ipregion/tree/2d8f0471525bc9ac989927e07a2f9641e8e39a13 README: MIT, Bash/curl/jq, JSON, selected service/group, proxy/interface, IPv4/IPv6, explicit status classifications; OpenAI/Anthropic unauthenticated API response checks and Gemini region-list inference. Transfer evidence taxonomy, per-service result and reason. 401 demonstrates endpoint reply, not valid credentials/entitlement; 403 ambiguous unless provider-specific structured reason; avoid executing downloaded shell or dependency auto-install. Review exact script and rights before code reuse.
- https://github.com/xueze-ai/IP-Insight/tree/23e28b7eadee3197c94ca14777f1e0ebf2718ba4 README_EN: MIT, Windows app, multiple sources, per-target egress observations and method limitations. Transfer separate evidence channels and explicit unknown. No browser fingerprint spoofing or fingerprint collection in scope. README text inspected, screenshots not visually inspected.
- https://github.com/xykt/IPQuality and https://github.com/lmc999/RegionRestrictionCheck : established shell-based IP/service check catalogues; research references only; licenses, public endpoint stability, costs, privacy and source integrity need review before embedding.
- https://github.com/nxtrace/NTrace-core/tree/c720017216b961111e36c366dde7bfb1a906c939 and https://github.com/nxtrace/traceMap : structured local traceroute/MTR and geographic map reference; physical hop evidence can be incomplete or tunnel-limited; external backend may receive probe addresses. No actual hop testing or visual screenshot review yet.
- https://github.com/jsdelivr/globalping : remote probes, external vantage only, optional comparison for external outage. https://ooni.org/ and https://labs.ooni.io/support/ooni-explorer/ : DNS/TCP/HTTP anomaly taxonomy; OONI may publish measurements, do not integrate public uploads by default.
- Policy sources https://help.openai.com/en/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories ; https://www.anthropic.com/legal/supported-regions ; https://ai.google.dev/gemini-api/docs/available-regions . Use current vendor policy and actual observed response; scope diagnosis to lawful permitted access. Geography, CDN edge and service eligibility separate. Documented actual Google forum reports https://discuss.ai.google.dev/t/gemini-api-regional-restriction-despite-server-being-located-in-germany/186857 and https://discuss.ai.google.dev/t/gemini-web-blocked-with-isnt-currently-supported-in-your-country-account-country-is-us-works-signed-out/209801 indicate real user-reported discrepancies, not verified cause.
## Visual hypothesis
Secondary X-Ray view, normal daily header unchanged. Filter host or process, display observed logical path: process -> inbound (when reported) -> rule -> proxy group(s) -> node or DIRECT -> destination. Compact expandable stage evidence, per-connection timestamp, separate egress-IP country and ASN evidence on explicit check, separate service response stage. Observed solid edges; inferred/unknown dashed; no invented geographic coordinates or traceroute hops. Physical route/map optional next slice, distinct evidence. Example fixtures clearly DEMO. Show direct route and blocked/unknown state and multi-host services. No animated traffic rates without actual counters. Use existing Vanya UI and pure projection; no new rendering dependency until needed.
## Proposed first vertical slice (Arch Loop VPN-32, preflight before implementation)
1. Read-only native capability in existing mihomo-daemon: bounded observation of /connections (GET first; evaluate WS only if real short-lived misses). Return minimal sanitized DTO with id/host/process/network/rule/payload/chains/providerChains/timestamp; filter locally, omit credentials, raw URLs, request contents; no retention or remote export by default. Inspect actual current owner controller version and sanitized receipt on Mac.
2. First real case: open GitHub and an existing approved DIRECT exception, verify actual active connection for each using authoritative data, show both paths and uncertainty. AI service actual observed connection where permitted, no automatic switch or diagnostic attempts on startup. If no observed connection, report unknown, not DIRECT. Validate chain order using actual known case. No per-service egress claim from generic IP endpoint.
3. Render a secondary view with expandable route graph using real receipt, compare with exact direct/proxy examples, preserve current compact toolbar. Focus on visual legibility, no fabricated hop map. Test known split-routing shape and multiple processes/hosts, missing/short-lived observations, ambiguous/empty chain, controller failure, bounded payload and privacy. Independent review, device evidence and CI before deployment.
4. Then explicit target-service diagnostics: DNS/TLS/HTTP response (and authenticated outcome only using existing authorized service context), egress echo from known public endpoint with route correlation to that endpoint only, optional independent country databases, official region eligibility. No API keys copied into VPN UI or automatic service probes. Decide tool reuse only after license and actual Mac CLI benchmark.
Backlog preserved: exceptions editor/current site, history/stability, favorite reliability, sanitized incident export, target-service checks. Owner said revisit. No code implemented or tests run in this research; prototype design and sources are the deliverables; actual local measurements not available here.


## Owner input — discovery remains open
The owner clarified that the current VPN window is small and described a button opening a separate page where data flow is visualized. Treat this as a framing constraint and exploration input only. The owner explicitly corrected the earlier characterization as an approved decision: there is no product solution agreed yet.

The name Network X-Ray, button location, page/window dimensions and hosting, flow layout and grouping, animation, selection interactions, live sampling, technical architecture and implementation sequence are assistant proposals. They remain unapproved hypotheses. Compare concrete alternatives and actual Mihomo observations in discovery before any implementation plan or architecture decision. No code change authorized by this clarification. Preserve other ideas in backlog.


## Переиспользуемое готовое и рекомендуемый разрез · 2026-12-12

**Статус: рекомендация для обсуждения. Владелец ещё не утвердил продуктовую или архитектурную реализацию. Код не менялся.**

### Job, который стоит проверить первым

Когда сайт или агент теряет доступ, быстро увидеть путь конкретного соединения от процесса на Mac через правило Mihomo и фактическую цепочку прокси к домену; определить этап, на котором заканчивается подтверждённая связь.

Критерий первого результата: реальное соединение Codex или браузера видно с процессом (если Mihomo его сообщает), доменом, совпавшим правилом, цепочкой `chains`, направлением и скоростью передачи. DIRECT и PROXY визуально различимы. Отсутствующие данные показываются как неизвестные.

### Что переиспользуем

| Слой | Готовое | Что берём |
|---|---|---|
| Источник фактов | [Mihomo API `/connections`](https://wiki.metacubex.one/en/api/#connections) | Один WebSocket с интервалом по умолчанию 1000 мс. В сообщении уже есть активные соединения, metadata/process, upload/download, start, chains, providerChains, rule, rulePayload и общие счётчики. |
| Проверенная реализация Mihomo | [MetaCubeXD](https://github.com/MetaCubeX/metacubexd) | WebSocket lifecycle/reconnect, diff upload/download по connection ID, агрегация и сворачиваемая иерархия из NetworkTopology. Код MIT. |
| Раскладка потока | [`@visx/sankey` 4.0.0](https://github.com/airbnb/visx/tree/485c0359664ee8e612992defb16e1f035ed40b23/packages/visx-sankey) | Готовый Sankey layout для направленного графа; React 18/19, MIT, собственный рендер узлов и линий через children. |
| WebSocket в Node | [`ws` 8.23.2](https://github.com/websockets/ws/tree/068aea44b0a8735fb671a0fc39c0093e1646bfe6) | Авторизационный HTTP header, reconnect и управление соединением. MIT; runtime dependencies отсутствуют, optional peer optimizations не обязательны. |
| Окно | [Hammerspoon 2 `hs.ui.window` + `hs.ui.webview`](https://github.com/Hammerspoon/Hammerspoon2/blob/c2bdb3413a23161f5882bb511ec2df8abbe832d8/Hammerspoon%202/Modules/hs.ui/Core/HSUIWindow.swift) | Второе нативное окно с локальным WebView и тем же приложением/bridge. |
| Проверка страны и AI-доступа | [GeoCheck](https://github.com/remnawave/geocheck/tree/581444c009cbb90f07a8a383fdb92f101eabafeb) | Готовый диагностический CLI, JSON и самодостаточный SVG-отчёт. Около 40 GeoIP-источников, connectivity checks, reputation, path analysis, service availability. MIT. |

### Что уже есть в нашем коде

- `mihomo-daemon@0.8.1` содержит `MihomoClient` с HTTP Fetch и Bearer Authorization. `MihomoAdapter` реализует чтение состояния, выбор узла, измерение задержек и обновление подписок. Контракта наблюдения за активными соединениями пока нет. [Исходник клиента](https://github.com/VanDalkvist/mihomo-daemon/blob/4ca4d2813b60a2ef61b755b5ef85d5cfd7099684/src/client.ts) · [VPN adapter](https://github.com/VanDalkvist/mihomo-daemon/blob/4ca4d2813b60a2ef61b755b5ef85d5cfd7099684/modules/vpn-control/adapter.ts)
- VPN UI уже работает на React/Vite и Vanya UI. Native host создаёт `hs.ui.window` и `hs.ui.webview`, передаёт команды через message bridge. Текущий `runHelper` — одноразовый процесс с итоговым JSON; для живого потока понадобится отдельный управляемый streaming task. [Native host](https://github.com/VanDalkvist/hammerspoon2-config/blob/f78aea539770726677d6b1922ff751282c74e0d2/modules/vpn-panel/index.js) · [Task helper](https://github.com/VanDalkvist/hammerspoon2-config/blob/f78aea539770726677d6b1922ff751282c74e0d2/modules/vpn-panel/task.js)
- Текущий host управляет одним panel session/window. Второе окно потребует отдельного `xraySession`, второго WebView и собственного закрытия stream. Существующий маленький список серверов может остаться неизменным.

### Рекомендуемая сборка первого прототипа

1. **Сначала проверить живые данные на Mac.** Получить read-only snapshot `/connections` во время работы нескольких приложений. Проверить реальные значения process/host, порядок `chains`, `providerChains`, наличие DIRECT и PROXY, а также короткоживущие соединения. До этого порядок узлов в графе остаётся гипотезой.
2. **Добавить отдельный read-only observer в `mihomo-daemon`.** Использовать `ws` и существующий Bearer secret из native helper. Секрет остаётся в Node-процессе и никогда не попадает в WebView. Существующий `VpnPort` управления не раздувать streaming-обязанностями.
3. **Открывать поток только при открытой X-Ray странице.** Один WebSocket `/connections?interval=1000`; закрывать его при закрытии X-Ray. Сначала оставить интервал 1 секунда, затем измерить нагрузку и полноту наблюдения. Ответ `/connections` уже содержит общие totals, поэтому отдельный `/traffic` socket для первого графа не нужен.
4. **Рендерить агрегированный Sankey-граф.** Колонки: приложение/process → совпавшее правило → фактическая цепочка Mihomo (DIRECT либо группы/узлы) → домен назначения. Геометрию строить по числу активных соединений; движение частиц и интенсивность свечения — по реальным delta upload/download. Клик по узлу/линии раскрывает лежащие под ним соединения, IP, порт, TCP/UDP, возраст и точное правило.
5. **Сохранить локальность и приватность.** Поток живёт только пока открыта страница; историю по умолчанию не сохранять. Секрет, полный process path и сырые URL в UI не передавать. Никаких автоматических переключений серверов.

### GeoCheck — отдельная операция по запросу

GeoCheck решает другую задачу: сравнивает географию и репутацию внешнего IP, проверяет системные connectivity endpoints, трассирует физические сетевые hops и проверяет доступность ряда сервисов, включая ChatGPT, Gemini и Claude. Его `--json` даёт структурированный отчёт, `--svg` — готовую самодостаточную картинку, `--demo --json` — тестовые данные для разработки.

Для macOS нужен нативный binary. Docker `--network host` на macOS видит сеть Linux VM; такой запуск не описывает точно сетевой путь Mac. Для hop-by-hop raw-socket trace GeoCheck просит `sudo`; без raw socket остаётся TCP-handshake latency без списка hops. Запускать по явному действию пользователя, после фиксации версии/checksum и анализа внешних endpoints. GeoCheck проверяет доступность сервисов снаружи; результат не подтверждает авторизацию, лимиты или состояние конкретного аккаунта.

### Границы фактической модели

- Mihomo `chains` показывает **логическую цепочку outbound внутри Mihomo**. Это достоверная основа для графа «процесс → правило → proxy chain → host».
- Физические маршрутизаторы/AS между VPN-выходом и сайтом относятся к отдельному traceroute. Они не выводятся из `chains`; часть hops может быть скрыта VPN-туннелем, ICMP-фильтрацией и маршрутизацией провайдера.
- `/connections` содержит активные соединения на момент snapshot. Короткие соединения могут завершиться между снимками; исторический журнал из этого API автоматически не получается.
- Наличие соединения до `api.openai.com` подтверждает наблюдаемый маршрут. Оно само по себе не подтверждает успешность API-запроса, доступность региона или квоту аккаунта.
- Для account-level диагностики позднее потребуется отдельная проверка с реальным авторизованным клиентом и явной классификацией DNS/TLS/HTTP/auth/rate-limit. API-ключи в VPN UI не помещать.

### Чем отличается от альтернатив

- Полный MetaCubeXD — готовая Vue/Pinia-панель со множеством функций. В наш React/Vanya UI переносим семантику данных, агрегацию, diff и полезные паттерны. Компонент `NetworkTopology.vue` использует D3 и строит дерево групп/узлов/правил/клиентов; его индексы `chains[0]` / `chains[1]` перепроверяем на реальном snapshot до переноса.
- React Flow — универсальная среда интерактивных узлов и связей. Для первого read-only направленного потока Sankey layout точнее соответствует данным и даёт готовую раскладку по величине потока. Редактирование рёбер и перетаскивание узлов в первой версии не нужны.
- GeoCheck не участвует в live stream. Его внешние измерения запускаются отдельно и показываются как датированный диагностический отчёт.

### Следующий самый дешёвый эксперимент

Сделать read-only capture active connections на Mac и сверить его с двумя реальными действиями: одно соединение через PROXY и одно через DIRECT. Это проверит главную техническую предпосылку до разработки визуального слоя.

**Открытые вопросы:** доступность process metadata в текущем профиле Mihomo; точный порядок цепочки на живых соединениях; достаточность интервала 1 секунда; желаемая геометрия и размер второго окна. Все пункты остаются гипотезами до живого capture и визуального прототипа.

### Проверенные источники

- [Mihomo API — Connections](https://wiki.metacubex.one/en/api/#connections), документация от 2026-07-18.
- [MetaCubeXD NetworkTopology.vue](https://github.com/MetaCubeX/metacubexd/blob/c4d05d444f935c33cd8be20b23788e76b86cb7cf/packages/ui/components/NetworkTopology.vue), [WebSocket lifecycle](https://github.com/MetaCubeX/metacubexd/blob/c4d05d444f935c33cd8be20b23788e76b86cb7cf/packages/ui/composables/useWebSocket.ts), [per-connection diff](https://github.com/MetaCubeX/metacubexd/blob/c4d05d444f935c33cd8be20b23788e76b86cb7cf/packages/ui/stores/connections.ts), MIT.
- [@visx/sankey package manifest](https://github.com/airbnb/visx/blob/485c0359664ee8e612992defb16e1f035ed40b23/packages/visx-sankey/package.json), v4.0.0, MIT, React 18/19.
- [ws package manifest](https://github.com/websockets/ws/blob/068aea44b0a8735fb671a0fc39c0093e1646bfe6/package.json), v8.23.2, MIT.
- [GeoCheck README](https://github.com/remnawave/geocheck/blob/581444c009cbb90f07a8a383fdb92f101eabafeb/README.md), [LICENSE](https://github.com/remnawave/geocheck/blob/581444c009cbb90f07a8a383fdb92f101eabafeb/LICENSE), MIT.
- [Hammerspoon 2 HSUIWindow](https://github.com/Hammerspoon/Hammerspoon2/blob/c2bdb3413a23161f5882bb511ec2df8abbe832d8/Hammerspoon%202/Modules/hs.ui/Core/HSUIWindow.swift).
