# Window marks for the Claude desktop app

When you open a Claude Code session in its own window (from its right-click menu in the sidebar), it's
easy to lose track of which sessions are out in windows and which are only in the sidebar. This plugin marks them:
while a session is open in its own window, its title starts with 🪟, in the sidebar and everywhere else the title
shows. When the window closes, or the session goes back into the main window, the 🪟 comes off again within a few
seconds.

## Installing

Tell Claude:

> Install window-marks from https://github.com/mfarachcolton/claude-window-marks and follow INSTALL.md there.

or run this in Terminal (Mac):

```sh
curl -fsSL https://raw.githubusercontent.com/mfarachcolton/claude-window-marks/main/install.sh | sh
```

or, at the prompt of Claude Code in a terminal:

```
/plugin install window-marks --marketplace mfarachcolton/claude-window-marks
```

(answer `y` to add the marketplace, then pick the user scope). In the desktop app, where `/plugin` doesn't run:
click + next to the prompt box, then Plugins, Add marketplace with `mfarachcolton/claude-window-marks`, then
Add plugin.

Then quit and reopen the Claude app, so every session loads it. Sessions started after the install load it by
themselves.

To update, run the Terminal command again (or `claude plugin update window-marks@claude-window-marks`). To remove
it: `claude plugin uninstall window-marks@claude-window-marks`, and take the 🪟 off any title still carrying one.

## How it works

It's a Claude Code plugin with one hooks module (`hooks/register.ts`), no MCP server and no model calls: it never
uses tokens.

- Every session the desktop app runs loads it, but only one at a time does the work. They share a lease, and the
  session holding it renews it every 4 seconds. If that session ends, another takes over within about 15 seconds.
- The leader asks the app which sessions are open in pop-out windows (the app's own `get_window_layout` tool). When
  that set changes, it renames the sessions that came or went (`set_session_title`), adding or removing the 🪟 at
  the start of the title and leaving the rest of the title alone.
- Every 5 minutes, and whenever a session takes over the lease, it also checks the sessions it marked earlier and
  the 40 most recent ones, so a mark left behind (a window closed while Claude was quit) is cleaned up.
- Sessions without the desktop app's tools (Claude Code in a terminal) never take the lease.

## Notes

- It changes the session titles themselves: a windowed session's title in its window's title bar, and anywhere else,
  starts with 🪟 too.
- If you rename a session while it's in a window, keep or drop the 🪟 as you like; it is put back the next time the
  session goes out into a window.
- The sidebar's own font and style can't be changed by a plugin, which is why the mark is in the title.
- Needs the Claude desktop app (Code tab). Pop-out windows are the app's, so it does nothing in a terminal.

## License

MIT
