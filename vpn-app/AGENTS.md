<!-- vanya-ui:harness:start -->
## Vanya UI design-system harness
Read the installed canonical skill before every UI task. From this package directory resolve it with:
    node -p "require('node:path').resolve(require.resolve('@vanya/ui/tokens.css'), '../../skills/vanya-ui/SKILL.md')"
Use real @vanya/ui components and tokens. Run the canonical lint:design package script locally. In existing CI before deploy invoke the installed package directly: node --input-type=module -e "import '@vanya/ui/lint'".
Source scope is declared in vanya-ui.config.json. Use the installed UI pipeline check/verify and retain actual browser acceptance evidence.
<!-- vanya-ui:harness:end -->

## VPN-18 scoped owner authorization
The owner approved unrestricted VPN composition and local custom controls (VPN-14–16). Owner clarification (VPN-19): choose the product composition freely; reuse suitable Vanya UI primitives and implement only missing or demonstrably unsuitable compact product controls locally. Local native controls and semantic CSS variables remain permitted where justified by the panel geometry and interaction contract. Strict source inventory, installed lint/check-built, Markup and browser verification remain active. No global DS policy change.
