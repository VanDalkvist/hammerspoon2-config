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
