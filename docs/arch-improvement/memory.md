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
