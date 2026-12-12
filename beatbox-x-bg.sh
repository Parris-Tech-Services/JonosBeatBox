#!/bin/sh
# Paint the X root window with the BeatBox wallpaper before the greeter/session.
export DISPLAY=:0
if command -v feh >/dev/null 2>&1; then
  feh --bg-fill /opt/jonos-beatbox/wallpaper.png >/dev/null 2>&1 || true
fi
