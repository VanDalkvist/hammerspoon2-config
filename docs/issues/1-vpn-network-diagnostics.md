# VPN diagnostics window — issue #1

Status: DEFERRED / product idea, 2026-12-14. Owner asked to close the network investigation and return to other work. No implementation authorized for this phase.

## Job
When network access fails, understand the actual path and isolate the failing layer in one detailed native window, while keeping the existing compact panel and Internet indicator in their current location.

## Evidence
The proxy incident is closed: [INC-MIHOMO-001](https://github.com/VanDalkvist/mihomo-daemon/blob/main/docs/incidents/INC-MIHOMO-001-2026-12-14.md). Independent physical HTTPS and rule-routed HTTPS succeeded on the owner device. A system Fake-IP answer explained an interface-bound hostname probe timeout; a real DNS answer with preserved TLS hostname verification restored that probe.

## Retained scope if reopened
One Diagnostics entry and one separate native window; independent physical uplink, Mihomo DIRECT, selected-node health, and ordinary OS path, with per-target evidence, timing and explicit unknown state. Use existing VPN Control contracts; avoid duplicate REST clients. Show route and DNS context only when useful. Preserve the existing Internet indicator/control. No automatic route/profile/selector mutation or new background monitoring. Diagnostic scripts, if later requested, must live in verified private repositories. Public source remains free of personal runtime data.

## Acceptance if reopened
Native window lifecycle and unchanged compact panel; distinguish independent paths and controller outages; demonstrate real-interface probe without Fake-IP ambiguity; test timeout/unknown handling; run existing VPN tests/build and device acceptance. Implementation and native acceptance are pending. Full historical evidence and criteria: [issue #1](https://github.com/VanDalkvist/hammerspoon2-config/issues/1).
