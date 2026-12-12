# VPN — product discovery (2026-12-11)

Status: discovery, no implementation or migration approval. Related: VPN-23 incident and mihomo-daemon/docs/vpn-gate-migration.md.

## Owner-confirmed jobs and preferences
- When something stops working, identify whether the Internet connection, VPN server or another cause is responsible. Current experience leaves cause unclear.
- AI kill switch is undecided. One stable VPN connection suitable for everyday work including AI would be sufficient, without frequent switching.
- Keep several favorite servers available; open favorites with one click inside the VPN dropdown/panel. Show the selected server in that view as well.

## Candidate product direction (hypotheses)
- Primary daily view: compact connection and selected-server summary; favorites/all servers switch inside existing panel; active server remains visible even if outside favorites; retain full list and subscriptions as secondary controls.
- Diagnostic job: distinguish controller/TUN state, selected-node proxy probe, independent direct connectivity and target-service reachability. Existing controller availability and node delay alone cannot establish Internet health. Direct probe requires verified bypass semantics; target probe requires confirmed route, timeout and explicit unknown state. No silent route switching or public traffic claims. Prefer bounded on-demand checks initially; automatic cadence and repair actions remain undecided.
- Prioritize existing ordinary PROXY workflow and investigate actual routes before making separate AI selector/gate a required feature. Keep AI kill switch as open product decision; current live absence of gate topology is recorded in VPN-23.
- Questions for discovery: when the failure happens, does the owner want the likely cause on opening, a single diagnostic action, or immediate guided recovery? What should the usual VPN on/off behavior mean for direct and AI traffic?

No code/config changes. Interface hierarchy and diagnostic mechanism are provisional, pending owner feedback.

## Owner clarification — header and connectivity
- Owner prefers a simple Internet-health icon in the header; the header must remain minimal and single-line.
- Candidate: reuse existing activity/ping slot as a connectivity indicator (healthy, impaired, unknown/stale), with detailed checks accessible on interaction. No extra permanent row or diagnostic dashboard. Favorites remain one-click within the dropdown, with selected node visible. AI-specific control remains undecided. Exact probe targets, cadence and meaning of green are design hypotheses requiring verified route semantics; no implementation or migration in this discovery step.

## Owner clarification — menu bar and list
- Show selected country flag and current ping directly in the native macOS menu bar title. Remove the literal VPN label there. Owner expects the flag + latency to convey working VPN at a glance.
- Remove search from the primary panel: scrolling the list is fast enough for this user's workflow.
- Preserve minimal one-line dropdown header, one-click favorites and selected server visibility in favorites. No new permanent rows required.
- Candidate semantics: show flag and measured latency only with confirmed selected node and fresh successful proxy-path measurement; distinct unavailable/unknown state when the probe fails or is stale. Internet health is independent of node health. Exact refresh cadence and disabled presentation remain discovery decisions; no production implementation or migration in this step.

## Owner clarification — always-on routing and direct exceptions
- Owner never wants to turn VPN off in ordinary use. Remove VPN power toggle from daily header concept. VPN should be the normal route; specific websites that need direct access are explicit exceptions. Existing daemon lifecycle commands remain maintenance actions in settings.
- Near-term: edit direct exceptions through the existing config. Desired future UX: settings section where the owner pastes a website, saves, and the direct routing exception becomes active automatically.
- Product proposal: normalize URL/hostname into a domain, offer understandable exact-host vs domain-with-subdomains semantics (default to the domain and its subdomains, subject to owner feedback), display current exceptions, allow removal, and distinguish saved/applied/failed states. Preserve existing explicit security/block rules and other config settings. Validate candidate configuration and use an explicit Save-triggered authenticated apply with backup, readback and rollback; never auto-reconfigure on app startup. Actual domain priority and how existing 24 DIRECT rules relate to desired policy remain unverified. Keep AI kill switch and separate AI selector parked; previous migration design is provisional and must be revisited against this clarified job before execution.
- Discovery only; no code, native config, or runtime changes.

## Approved mock — implementation scope VPN-24
Owner approved all-provider list with independent subscription filter, header star toggles favorites, per-row star toggles saved membership, active row stays visible in favorites. Implemented scope includes native menu bar and direct/selected-node sampling; profile/rules and exception editor are deferred. See [VPN-24 plan](superpowers/plans/2026-12-11-vpn-favorites-health.md). The earlier candidate VPN-23 gate migration is parked.

## Owner clarification — refresh subscriptions (2026-12-12)
- Always-visible refresh-subscription icon in the single-line daily header. Need to fetch refreshed subscription server/IP data; list read and latency probe are separate actions.
- Candidate placement: next to subscription selector/count, before favorites and settings. Explicit selected HTTP subscription refresh, all/favorites refresh all HTTP subscriptions; tooltip states scope. Keep icon in favorites/empty/error modes, show pending and per-scope result, no automatic switching of server or removal of saved favorites. Re-read list after completion/partial failure; refresh selected-node measurement even if node name remains same. No config edits or automatic refresh interval in scope. See VPN-25 review-log. Proposed scope semantics and deadlines are implementation decisions, not device-verified behavior.

## Owner follow-ups — combined VPN-27 acceptance (2026-12-12)
- Keep subscription refresh and manual server ping as distinct header actions. Move count into subscription/favorites label. Maintain minimal one-line header.
- Show row favorite star on hover only (keyboard focus for accessibility). Remove selection checkmark, keep color highlighting.
- Pin selected server immediately beneath header while its row is offscreen; remove pinned strip as soon as actual row is visible. Click-to-scroll proposed for convenience. Provider-filter exclusion behavior and partially visible row policy documented as design decisions.
- Fix selected latency disappearing after selection. Keep list latency available independently of fresh health failure, with honest last-known semantics. Do not turn failed measurement into healthy menu bar state.
- Consolidated executable acceptance criteria, carryover install/refresh fixes and current implementation status: [VPN-27](superpowers/plans/2026-12-12-vpn-header-list-acceptance.md). Still OPEN; no new verified release.

## VPN-27 delivery evidence
All agreed header/list requirements and VPN-25/26 delivery fixes implemented, automated acceptance PASS in VPN 0.10.1. Canonical update: npm --prefix <checkout> run update:vpn. Selected strip normal-flow while actual row outside current list viewport; click-to-scroll; filtered-out active server remains represented by header summary. Row star hover/keyboard focus only; no checkmark. Direct-exception editor remains future discovery. [Receipt](superpowers/plans/2026-12-12-vpn-header-list-acceptance.md). Native acceptance pending.

## Job expansion — product hypotheses (2026-12-12, after VPN-31)
Owner asked what else could help their jobs. Current baseline VPN 0.11.2, f76ad04454d69424f82e9469a2209ca735ee8343; existing globe/direct and selected-node receipts, favorites, subscription refresh, manual ping and compact header are preserved. No new UI or code authorized. Ranked hypotheses:
- P1 Incident diagnosis on demand: direct/selected path, DNS, target-service reachability (OpenAI/Codex, GitHub, Cloudflare, OpenRouter as candidates). Distinguish network/TLS, HTTP/auth, rate limit, and unknown. Actual authenticated API/workload evidence required to diagnose 429 or agent failures; generic endpoint reachability cannot establish account quota or service usability. Reuse existing receipt and actual failure context; no added periodic target probes. Compact detail view accessible from existing globe interaction without disrupting current refresh.
- P1 Direct exceptions: already owner-stated desired job. Add URL/domain with explicit Save, validation, backup, readback/rollback and rule precedence. Existing modules/browser-url.js uses browserScript/validURL and AppleScript to obtain active supported browser URL; candidate reuse for explicit current-site capture (requires actual browser permission and capture before focus moves). Strip path/query, never persist full URL. Domain and subdomain scope explicit; no automatic configuration changes.
- P1 Inspect actual route for a specific site: matched rule, DIRECT or proxy chain, selected node, observed egress when explicitly checked. Distinguish observed real connection from predicted rule or generic probe; no claim of per-site actual route from selected server alone.
- P2 Local connection-quality history using existing 30s samples: recent outages, consecutive failed samples, latency distribution and disconnect intervals with unknown gaps; inspect in secondary detail only. No raw browsing history, credentials or background extra traffic. Retention and storage to be designed if approved.
- P2 Compare favorites for work quality: measured success frequency, median latency and jitter from existing observations; on-demand bounded target tests where justified. Sample size/freshness visible; unknown nodes not ranked as bad. Manual choice only, no automatic switch.
- P2 Copy sanitized incident diagnostics for agent/engineering workflow: time, active node, observed direct/node state, relevant controller/API status; no tokens, subscription URLs, IPs, browsing history or raw logs by default. Potential future link to existing engineering incident workflow; no integration authorized.
Product prioritization: diagnostic drill-down first, direct exceptions second, route inspector third; history and ranking after evidence of recurring need. Preserve single-line header, one menu-bar item, no always-visible new buttons, no auto-switch/kill switch or config changes in this discovery. These are hypotheses for owner selection, not committed scope. No external API availability or native compatibility claims beyond source inspection.

## Owner priority — Network X-Ray
Owner prioritised further discovery of actual traffic route tracing, its visual presentation, and AI-service / country diagnostics. Product solution, architecture and implementation order remain unapproved. [VPN-32 research and proposed first slice](vpn-network-xray-research.md). Other previously recorded ideas remain accepted for future consideration; implementation sequence beyond tracing undecided. Current daily header preserved. Research only; production behavior unchanged.
