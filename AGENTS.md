# Automation modules

Keep init.js entrypoints explicit. Each runtime module owns its events and effects; add its files to install.sh and tests for meaningful behavior. Preserve unrelated local config and existing screenshot behavior. Pure logic should be testable without Hammerspoon; device verification is required for system effects. Avoid logging keystrokes, clipboard contents, paths, tokens or personal data. No network calls or background uploads without an explicit feature requirement.

Public repository: do not commit actual local configs, credentials, VPN profiles, screenshots, personal paths, backup files, or logs. Use environment variables or Keychain for future secret-bearing integrations; keep private configuration outside this checkout. Inspect staged diff and run a redacted secret scan before pushing. Do not auto-merge a change with an unverified real macOS journey.

## Branch policy

`main` is the only working branch and the only source for the live checkout. Commit and push all work there. Preserve commit history with ordinary merge commits when integrating legacy branches. Do not create or maintain parallel working branches. Owner-authorized integration may preserve explicitly marked WIP; device verification remains required before claiming runtime success.

## VPN panel module

The optional native entrypoint is `modules/vpn-panel/index.js`. The independently installed build package `vpn-app` owns its modules: `modules/ui` (React presentation and WebKit port), `modules/controller` (injected use cases, local helper composition) and `modules/pack` (build delivery). The existing Mihomo daemon package owns the credential source, controller transport and shared VPN Control use cases. The helper validates fixed host commands and invokes the public VPN Control capability; no duplicate REST mapping. Only the scoped status projection enters the WebView. Each explicit selector command performs at most one write and never changes global mode. Ultimate VPN support is retired; existing BB remains out of scope. No automatic VPN mutation, daemon lifecycle or profile changes. Run `npm run test:vpn`; build and native smoke remain separate gates.

VPN settings actions (VPN-22) are explicitly authorized local-only operations: copy the fixed start/stop launchctl command as plain text, or dispatch the installed service's config file to the default macOS app. The WebView sends only an allowlisted action name; host resolves the config from the existing LaunchDaemon plist and never reads YAML contents or accepts caller-supplied paths. No lifecycle command is executed by the panel. System theme is fixed to system appearance. The selected flag is derived only from a fresh eligible selected node name.

VPN daily panel (VPN-24) uses the single manual selector, local favorites stored in hs.userdefaults, and separate read-only selected-node/DIRECT health sampling. Native host owns timer, bounded helper execution and epoch invalidation across foreground requests. WebView receives sanitized snapshot + health receipt, may send only scoped preference and refresh actions. No background selector mutations or full-group periodic probes. Remove daily route toggle, AI and search UI; provider API retained, migration/exclusion editor outside this slice. No claim about actual OS traffic or fail-closed routing.
