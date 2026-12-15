#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
CONFIG="$HOME/.config/Hammerspoon2"

if [ -f "$CONFIG/init.js" ] && grep -Fq "// BEGIN managed Hammerspoon checkout" "$CONFIG/init.js"; then
  echo "Live checkout is linked; use git pull or restore the local init.js backup." >&2
  exit 1
fi

(cd "$ROOT" && npm install --ignore-scripts --allow-git=all && npm run build:runtime && npm run update:tools)
mkdir -p "$CONFIG/modules" "$HOME/Screenshots"
BACKUP="$(mktemp -d "$CONFIG/backup.XXXXXX")"
if [ -f "$CONFIG/init.js" ]; then
  cp "$CONFIG/init.js" "$BACKUP/"
fi
mkdir -p "$BACKUP/modules"

# Prepare and syntax-check the complete migration before replacing runtime modules.
INPUT="$BACKUP/init.source.js"
if [ -f "$CONFIG/init.js" ]; then
  awk '$0 != "require(\"./modules/keyboard.js\");"' "$CONFIG/init.js" > "$INPUT"
else
  touch "$INPUT"
fi
while IFS= read -r line; do
  [ -n "$line" ] || continue
  case "$line" in *'require("./modules/desktop-utilities.js")'*|'catch (error) { console.error("[Desktop utilities] Loader FAILED: "+String(error)); }'|*'require("./modules/vpn-panel/index.js")'*|'catch (error) { console.error("[VPN] Loader unavailable"); }') continue;; esac
  if ! grep -Fxq "$line" "$INPUT"; then
    printf '\n%s\n' "$line" >> "$INPUT"
  fi
done < "$ROOT/init.js"
node "$ROOT/scripts/vpn-native-install.js" stage-full "$ROOT" "$INPUT" "$BACKUP/init.next.js"

# Explicit public runtime files; keep local overrides outside this list.
for name in tools-order/index.js tools-manager/layout.js tools-manager/index.js tools-manager/protocol.js vpn-panel/index.js vpn-panel/settings.js vpn-panel/favorites.js vpn-panel/monitor.js vpn-panel/task.js vpn-panel/protocol.js local-backup-report/index.js local-backup-status/index.js data-pipes-status/index.js screenshots.js desktop-utilities.js desktop-logic.js menu-ui.js ferma-jobs.js backup-job.js job-actions.js varc-publisher.js varc-seeds.generated.js pm2-ops.generated.js service-sections.js clipboard-history.js pm2-status.js browser-url.js self-capture.js memory-monitor.js approvals.js; do
  test -f "$ROOT/modules/$name"
  mkdir -p "$(dirname "$CONFIG/modules/$name")" "$(dirname "$BACKUP/modules/$name")"
  if [ -f "$CONFIG/modules/$name" ]; then
    cp "$CONFIG/modules/$name" "$BACKUP/modules/$name"
  fi
  cp "$ROOT/modules/$name" "$CONFIG/modules/$name"
done

mv "$BACKUP/init.next.js" "$CONFIG/init.js"

defaults write com.apple.screencapture location -string "$HOME/Screenshots"
defaults write com.apple.screencapture location-screenshot -string "$HOME/Screenshots"
defaults write com.apple.screencapture show-thumbnail -bool false

open -a "Hammerspoon 2"
echo "Configuration installed. Backup: $BACKUP"
echo "Reload Config from the Hammerspoon menu."
