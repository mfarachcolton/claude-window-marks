#!/bin/zsh
# Double-click to install (or update) window-marks on this Mac. Safe to run again.
# --no-prompt: for Claude running it; skips the closing "press Return".
sh "${0:A:h}/install.sh"
[[ "$1" == --no-prompt ]] || { print "\nYou can close this window."; }
