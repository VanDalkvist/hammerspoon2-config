#!/bin/bash
# Read-only local macOS inventory. Reports are private and outside the checkout.
set -u
umask 077
export LC_ALL=C

if [ "$(uname -s)" != Darwin ]; then
  printf 'This audit requires macOS.\n' >&2
  exit 1
fi

out_dir=$(mktemp -d "$HOME/Desktop/mac-audit.XXXXXX") || exit 1
report="$out_dir/mac-audit.txt"
: > "$report" || exit 1

section() {
  local title="$1" rc
  shift
  printf '%s\n' "$title" >&2
  printf '\n=== %s ===\n' "$title" >> "$report"
  "$@" >> "$report" 2>&1
  rc=$?
  if [ "$rc" -ne 0 ]; then
    printf '\n[command exit: %s]\n' "$rc" >> "$report"
  fi
  return 0
}

login_items() {
  # Limit the background-task registry to identifying/status fields.
  # pipefail preserves a failed sfltool invocation.
  set -o pipefail
  /usr/bin/sfltool dumpbtm 2>&1 | /usr/bin/awk '
    /^[[:space:]]*(Name|Developer Name|Identifier|Bundle Identifier|Type|Disposition):/ {print}
    /^[[:space:]]*(Records for UID|Background Task Management)/ {print}
  '
}

pm2_status() {
  # Never call pm2: its CLI may start a daemon, even for status commands.
  local home pid
  home="$HOME/.pm2"
  if [ -n "${PM2_HOME:-}" ]; then home="$PM2_HOME"; fi
  if [ -r "$home/pm2.pid" ]; then
    IFS= read -r pid < "$home/pm2.pid" || true
    case "$pid" in
      ""|*[!0-9]*) printf 'Invalid PM2 pid file\n';;
      *) /bin/ps -p "$pid" -o pid,ppid,rss,%cpu,etime,comm;;
    esac
  else
    printf 'No PM2 pid file in the configured PM2 home.\n'
  fi
  printf 'See ALL PROCESSES for child PIDs. PM2 service names and state are not queried.\n'
}

brew_status() {
  if command -v brew >/dev/null 2>&1; then
    HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_ANALYTICS=1 brew services list
  elif [ -x /opt/homebrew/bin/brew ]; then
    HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_ANALYTICS=1 /opt/homebrew/bin/brew services list
  else
    printf 'Homebrew unavailable.\n'
  fi
}

printf 'macOS process audit (local only)\nCollected: %s\nRSS in KiB; process arguments and environment omitted.\n' "$(date -Iseconds 2>/dev/null || date)" >> "$report"
section "SYSTEM" /usr/bin/sw_vers
section "UPTIME" /usr/bin/uptime
section "PHYSICAL MEMORY BYTES" /usr/sbin/sysctl -n hw.memsize
section "DATA VOLUME" /bin/df -h /System/Volumes/Data
section "SWAP" /usr/sbin/sysctl vm.swapusage
section "MEMORY PRESSURE" /usr/sbin/sysctl -n kern.memorystatus_vm_pressure_level
section "VM STATISTICS" /usr/bin/vm_stat
section "TOP MEMORY" /usr/bin/top -l 1 -o mem -n 80 -stats pid,ppid,command,mem,cmprs,cpu
section "TOP CPU (two samples)" /usr/bin/top -l 2 -s 1 -o cpu -n 30 -stats pid,ppid,command,cpu,mem
section "ALL PROCESSES" /bin/ps -axww -o pid,ppid,uid,rss,%cpu,etime,comm
section "TCP LISTENERS" /usr/sbin/lsof -nP -iTCP -sTCP:LISTEN
section "USER LAUNCH SERVICES" /bin/launchctl list
section "AUTOSTART FILES" /bin/ls -1 "$HOME/Library/LaunchAgents" /Library/LaunchAgents /Library/LaunchDaemons
section "LOGIN AND BACKGROUND ITEMS (filtered)" login_items
section "HOMEBREW SERVICES" brew_status
section "PM2 DAEMON (read-only)" pm2_status
printf '\nAudit complete: %s\nReview the report for private process names and paths before sharing.\n' "$report"
