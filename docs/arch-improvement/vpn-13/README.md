# VPN-13 — control-surface research and external design review
Date: 2026-12-11. Scope REVIEW_ONLY: owner reported a poor native layout and absent route buttons, asked for research then internet-grounded design review. No source changes, live configuration changes or deployment. Baseline app 0.6.1 at e70e466 / main 364d83cbd65b15c589b11e0b0ef8035f244898c2; provider 0.5.1 at 38a6b933946f67b77faee4693c861e064990260a. Reference-research workflow skills@1870f355525ebfe01f454be1b303870e6750a40c, workspace ffaa4459a47488cd80e33838e4ef10b12591b9c0 NATIVE-001/product UI/MAIN-001, Vanya UI v5.0.3 inspected exports and canonical design rules from VPN-12. Existing [VPN-11](../vpn-11/README.md), [VPN-12](../vpn-12/README.md), [AI Gate](../vpn-12/AI-GATE.md) evidence retained. Owner-supplied native screenshot inspected at 748x1070 raster; private screenshot and actual server names excluded from Git. Approximate first server y=830/1070 (78% of image), four complete rows, expanded diagnostics ~38% of height. Raster dimensions are not established CSS viewport dimensions.
 
## Product job and actual failure
Open a compact utility, understand the two route policies and current selected servers, change the relevant route/server quickly, measure latency when useful, close. User must distinguish controller reachability, policy selection, and independently verified network behavior. 
Source-confirmed: VpnPanel.jsx RouteRow renders its ActionButtons only when canEnable || canDisable, otherwise a passive status string. Adapter observedRoute requires Selector with exactly two specified members. Domain route policy requires Rule and a valid observed binding; enabling additionally requires a suitable selected node. Both route controls unavailable on the submitted screenshot, but ordinary selector/list populated. Missing or incompatible gates are hypotheses, exact native /proxies and /rules not retrieved. Green controller badge proves reachability, not protection. No guessed installation or global direct mode bypass. The historical installer may leave GENERAL-GATE unreferenced. Read-only actual topology verification remains P1, separate from composition. Existing [AI-GATE.md](../vpn-12/AI-GATE.md) describes the probe. 
## Research loop: primary reference board (observed / transfer / limits)
- [Tailscale windowed macOS UI, 2025-09-26](https://tailscale.com/blog/windowed-macos-ui-beta): official mini-player image viewed; compact connection switch, one exit-node control, secondary settings/debug window; full app supports searchable exit nodes. Transfer stable glanceable status, focused picker and separate diagnostics. Do not copy one global switch or claim verified tunnel state for two rule gates. Strong source for composition, no live app usability test.
- [Little Snitch Control Center](https://www.obdev.at/products/littlesnitch/index.html) and [official v6 annotated status menu](https://developer.obdev.at/littlesnitch6/statusmenu-overview): official screenshot viewed; high-salience mode and quick controls above content, secondary operations below. Transfer persistent controls even when network state changes; warnings distinct from ordinary status. Avoid activity graphs/map and unrelated capabilities.
- [Mullvad desktop guide, updated 2026-08-05](https://mullvad.net/en/help/using-mullvad-vpn-app): documented separate location choice, connect/disconnect and explicit lockdown messages. Transfer clear Block state and distinguish unknown; no map or marketing green shield. Their OS kill switch is not evidence that Mihomo's domain gate is equivalent.
- [Raycast Search Bar](https://manual.raycast.com/search-bar): documented keyboard-first search/list/action pattern. Transfer immediate focused search, selected row, aligned latency, contextual actions. No global command palette engine needed.
- [Linear 2026-03-12 refresh](https://linear.app/now/behind-the-latest-design-refresh): official design rationale prioritizes working content, reduces competing utility chrome and unnecessary separators, tests incremental layout. Transfer one quiet visual hierarchy and few boundaries. Avoid full dashboard/sidebar.
- [Apple HIG buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), [segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls), [toggles](https://developer.apple.com/design/human-interface-guidelines/toggles), [menus](https://developer.apple.com/design/human-interface-guidelines/menus): group related exclusive options, use recognizable controls, preserve selected indicators. A switch is plausible only for known binary state; unknown cannot be conveyed as ordinary off. [WAI switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) requires stable accessible name. [NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) and [error guidelines](https://www.nngroup.com/articles/error-message-guidelines/) support prioritizing frequent tasks and actionable error text. Some primary pages available as search excerpts only; no direct competitor product interaction. External assets linked only; no image copying or license transfer.
 
## Competing designs and review
A. List-first single surface: compact fixed two route rows, always-visible one server collection with explicit scope, secondary diagnostics; 0 additional clicks for ordinary selection once open. Pros fast repeated changes; risk cramped controls and confusion over which route the list targets. 
B. Mini control center + one focused server picker (recommended hypothesis): two stable route rows; each exposes selected node and change action, clear exclusive choices on right. Clicking a node opens one shared focused picker labelled with route target, search/provider/count/ping and selected row; Back returns to overview. Diagnostic subview with one actionable warning in overview. Pros no competing forms, target unmistakable, compact default; costs one extra click when switching nodes. No new services or general picker engine. One list with domain-specific candidate inputs. AI eligibility owned by provider; existing ordinary probe must not be presented as AI-only measurement if candidate isn't in ordinary group. 
C. Two tabs (Ordinary/AI), persistent small status summary; dense route-specific list. Pros full-width controls and list; cons simultaneous route controls hidden, switching context costs one extra action, unclear states when inactive. Reject as default if both policies must be visible simultaneously.
Design judgment (not user-tested): B strongest glanceability and error containment; A valuable counter-hypothesis if user changes servers frequently. No design-system contribution until native component gap is demonstrated.

## Recommended wireframes (concept, not implementation)
Overview healthy, synthetic labels:
```
VPN                                  refresh
Ordinary   [ VPN | Direct ]
  Finland · 42 ms                      >
AI         [ VPN | Block ]
  Netherlands #2                       >
-------------------------------------------
Route diagnostics                      >
```
Unavailable:
```
VPN                                  refresh
Ordinary   [ VPN | Direct ] (unavailable)
  Finland · 42 ms                      >
AI         [ VPN | Block ] (unavailable)
  State unknown
Route configuration unavailable       Check >
```
The fixed route affordances remain disabled with no falsely selected mode. A single status explains both failures and routes to read-only diagnostics. Check is a proposed action (GET-only, not yet implemented). 
Picker:
```
< Ordinary servers                   ping
Search servers…
Subscription name                  16  v
✓ Finland                         42 ms
  Germany                         80 ms
  Netherlands                    112 ms
...
```
If AI target selected, list only eligible AI candidates; no ordinary fallback. Keep picker open while selecting until actual result; explicit Back, no automatic route enable. Preserve pending lock/readback/unknown semantics.
 
## Design-system component decision
Use actual @vanya/ui public API, not arbitrary composition of all available controls. ActionButton for independent explicit route actions with stable pressed semantics, two visible choices and selected state; existing SegmentedControl API is documented for filter/tab semantics and has no async action-state contract; evaluate its suitability rather than repurposing it blindly. No generic switch exported in inspected v5.0.3 src/index.ts (ThemeToggle is theme-specific). Do not fake a switch or add a VPN-local styled replacement. Badge optional for meaningful exception, remove redundant normal controller badge from header. SearchField in picker, FilterSelect for provider when native selector clipping/space warrants (actual portal/keyboard/native WebKit tests required); count once. ActionButton for row selection and back/refresh; no icon-only action without accessible name and tooltip. Use existing tokens, alignment and semantic state; only structural spacing, no custom shadows/colors. Disclosure only in secondary details view where useful. Remove duplicate labels, diagnostic paragraphs and redundant header from default workspace. No changes to DS library in this review.
 
## Findings and proposed acceptance
- P1 runtime: ordinary/AI route controls unavailable on real host; exact missing/incompatible group and active rule targeting unverified. Read-only native topology first; no artificial enable or global mode mutation. AI route status unknown must be prominent, no protected claims. 
- P2 primary controls disappear (RouteRow branch): keep disabled and clear reason, keyboard/assistive accessible; individual actions remain independent.
- P2 expanded diagnostics displace list and repeat generic wording: one warning + separate focused view; if diagnostics failure, ordinary list still usable. 
- P2 competing status and filter chrome / clipping: one title, one compact toolbar in picker, full selected node name or discoverable full value; stable grid alignment, selected state text/check.
- P2 synthetic browser gate missed native unavailable-state task; add fixture both gates absent, one malformed, wrong mode, missing AI node, loaded rules absent; distinguish topology from actual traffic. Unknown/stale/failure readback should never project a successful route.
- Candidate checks: healthy/partial/missing, rule/direct/global, pending and readback failure, empty/search, keyboard Tab/Enter/Escape, both themes, 370x540 and 320x480, long Unicode nodes, count visible; no hidden overflow. Overview 2 route controls and both node states without scroll; picker first row target <=120px / >=12 full rows at 370x540, subject to accessible hit sizes. For A compare with previous 206/11 synthetic baseline, measure at least 11 rows with diagnostics closed and no disappearance on errors. Measure task action counts and time on same fixture, confirm user preference before declaring winner. Browser/native verification NOT_RUN for concepts. Live network tests remain separate; no macOS actual rule config was accessed.
 
Scope decision: REVIEW_ONLY. No production edits or release/version change. Proposed direction B, A retained for comparative experiment; no new dependencies. Full product/design acceptance remains FAIL with real host unavailable and untested concepts. Source-linked research and owner feedback retained in this report; no private screenshot or host config published.
