# Architecture improvement memory

## 2026-12-10 — provider tag and native UI evidence
- Context: optional local VPN panel.
- Symptom: existing provider manifest version 0.1.0 had no accessible expected SemVer tag; remote test runtime lacked network and macOS.
- Cause: package source availability, release availability and device acceptance are independent.
- Use next time: resolve actual Git SemVer tag before consumer installation; run pure tests separately, keep unbuilt native features disabled, record actual UI/device verification independently.
- Evidence: [VPN-01 review log](review-log.md).
