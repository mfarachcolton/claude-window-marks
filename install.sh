#!/bin/sh
# One-line install or update:
#   curl -fsSL https://raw.githubusercontent.com/mfarachcolton/claude-window-marks/main/install.sh | sh
# Installs (or updates) the window-marks plugin for Claude, for every project
# (user scope), from the marketplace in this repository.
set -e
REPO="mfarachcolton/claude-window-marks"
ID="window-marks@claude-window-marks"

# Find Claude Code: on the PATH, the usual install places, or the copy inside
# the Claude desktop app (newest first).
CLAUDE=$(command -v claude 2>/dev/null || true)
for c in "$HOME/.local/bin/claude" "$HOME/.claude/local/claude"; do
  [ -z "$CLAUDE" ] && [ -x "$c" ] && CLAUDE="$c"
done
if [ -z "$CLAUDE" ]; then
  CLAUDE=$(ls -dt "$HOME/Library/Application Support/Claude/claude-code/"*/*/claude.app/Contents/MacOS/claude 2>/dev/null | head -1 || true)
fi
if [ -z "$CLAUDE" ]; then
  echo "Couldn't find Claude Code. Install the Claude desktop app (claude.ai/download), open its Code tab once, and run this again."
  exit 1
fi

if "$CLAUDE" plugin list 2>/dev/null | grep -q "window-marks"; then
  echo "Updating window-marks"
  "$CLAUDE" plugin marketplace update claude-window-marks
  "$CLAUDE" plugin update "$ID"
else
  echo "Installing window-marks"
  "$CLAUDE" plugin install window-marks --marketplace "$REPO" --scope user
fi
echo
echo "Done. Quit and reopen the Claude app so every session loads it."
