#!/bin/bash
# Bounded restart supervisor for the kiosk. A clean exit is deliberate and is
# not restarted; a crashed/killed browser is retried at most three times.
set -u
attempt=0
while true; do
  /opt/jonos-beatbox/desktop-session.sh
  rc=$?
  if [[ $rc -eq 0 ]]; then
    exit 0
  fi
  attempt=$((attempt + 1))
  if [[ $attempt -ge 3 ]]; then
    exit "$rc"
  fi
  sleep $((2 ** attempt))
done
