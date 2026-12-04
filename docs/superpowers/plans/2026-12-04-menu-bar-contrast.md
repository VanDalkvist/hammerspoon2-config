# Menu bar contrast · 2026-12-04

INC-HS-001 · Degraded readability, reported by owner. Source baseline `72554b74082965fe4501f8038d11789cabb58b98`. Fixed pastel HEX tints affect both title and icon, independent of appearance. Hammerspoon 2 beta.4 has native titleColor=null and template images; hostinfo is absent in its source tree. Current upstream has hostinfo.interfaceStyle but no verified beta.4 capability. No runtime upgrade. Native foreground for all numbers; semantic colors on icons with light/dark palettes via macOS global AppleInterfaceStyle sampled in the existing health command. Unknown appearance falls back to templates; menu rows use native text with explicit severity labels. No threshold/cadence changes.

- [x] Regression: native title colors, independent icon hues, theme switch with unchanged risk, neutral unknown/stale, unchanged cache and sample cadence.
- [x] Implement bounded memory-monitor presentation change; no new dependency, settings or timers.
- [x] Verify full synthetic fixture and palette contrast on representative light/dark backgrounds. Device smoke: toggle appearance/desktop wallpaper and verify readability; record NOT_RUN if unavailable.
- [x] Record incident evidence and residual limits in docs/memory-monitor.md and cycle ledger.

Plan review: single existing module owns presentation and health sampling; no new subsystem. Explicit risk remains in menu. Appearance preference can differ from effective menu bar background; native text remains readable. Device acceptance remains required. No unrelated changes.

Synthetic fixture RED/GREEN verified in JS isolate. macOS and independent S9 reviewers NOT_RUN. Device acceptance remains open.
