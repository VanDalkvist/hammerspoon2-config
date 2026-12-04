# PM2 menu readability

Owner screenshot confirms 3/3, all three live service rows and inline metrics on device; text washed out because all informational rows set disabled:true. Upstream beta.4 JSMenuBuilder sets NSMenu.autoenablesItems=false and isEnabled=true by default, independently of callback; disabled=true greys item. Native system text is the intended presentation. Source: https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/Hammerspoon%202/Utilities/JSMenuBuilder.swift .

- [x] Regression: informational rows including header, metrics, stale and empty carry no disabled=true, no fn or submenu. Refresh remains disabled while in flight.
- [x] Remove disabled flag from informational rows only. Keep native text and all transport behavior unchanged.
- [x] Verify full PM2 synthetic fixture; device screenshot after update pending. Record cycle.

Review: bounded presentation fix; no fixed colors, fake callbacks or new dependencies. AppKit actual rendering requires device verification.

RED: Error: assertion failed; GREEN: full synthetic PM2 fixture PASS. Device rendering and independent S9 reviewers NOT_RUN; local gitleaks NOT_RUN. No transport changes.
