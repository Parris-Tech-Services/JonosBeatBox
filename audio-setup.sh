#!/bin/sh
# Keep the C260 analogue microphone at a usable level after boot/login.
for i in $(seq 1 20); do
  amixer -c 0 sget Capture >/dev/null 2>&1 && break
  sleep 1
done
amixer -c 0 sset 'Internal Mic Boost' 0 >/dev/null 2>&1 || true
amixer -c 0 sset 'Capture' 30 >/dev/null 2>&1 || true
