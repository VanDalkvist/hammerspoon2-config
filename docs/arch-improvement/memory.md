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
