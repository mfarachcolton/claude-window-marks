# Installing window-marks (instructions for Claude)

You are installing the window-marks plugin for the person you're working with. It runs inside the Claude desktop
app's Code tab: while a session is open in its own (pop-out) window, its title starts with 🪟.

## Install or update

1. Find the Claude Code command. Try, in order: `claude` on the PATH, `~/.local/bin/claude`,
   `~/.claude/local/claude`, and on a Mac the copy inside the desktop app, the newest of
   `~/Library/Application Support/Claude/claude-code/*/*/claude.app/Contents/MacOS/claude`. On Windows the desktop
   app keeps it under `%APPDATA%\Claude\claude-code\`.
2. If `<claude> plugin list` already shows `window-marks@claude-window-marks`, update it:
   `<claude> plugin marketplace update claude-window-marks`, then `<claude> plugin update window-marks@claude-window-marks`.
3. Otherwise install it for every project:
   `<claude> plugin install window-marks --marketplace mfarachcolton/claude-window-marks --scope user`.
   (On a Mac or Linux, `sh install.sh` from this repository does steps 1 to 3.)
4. Tell the person to quit and reopen the Claude app, so every session loads it. Sessions started later load it by
   themselves. A session you are running in now may not have it until then.

## Checking it

After the restart, ask the person to open any session in its own window (from its right-click menu in the sidebar). Within a few seconds its title should start with 🪟, and lose it again when the window closes.
The plugin keeps its state in Claude Code's plugin store (`~/.claude/plugins/store/`, a file whose name starts
with `window-marks`): `status` shows the session leading, the windows it saw and the sessions it marked, and
`lastError` the last thing that went wrong.

## Removing

`<claude> plugin uninstall window-marks@claude-window-marks`, and optionally
`<claude> plugin marketplace remove claude-window-marks`. Titles keep a 🪟 they had at that moment: take it off by
renaming those sessions.

## Linux

The Claude desktop app isn't available on Linux, so there are no pop-out windows to mark. The plugin loads in a
terminal session without harm and does nothing there.
