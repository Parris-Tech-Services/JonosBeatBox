# Stable release 37 — 24 December 2026

Owner requested the latest tested app changes in the release channel. Stable manifest publication commit ffb13392, immutable payload b9891440241f5977bc33e599bf6ef3286cda7fb1. Verified readback of sequence 37 and three exact file hashes. Historical releases remain immutable and selectable, not rewritten. Release 37 contains sensitivity 0.1–4, shortcuts, two microphone profiles, the expanded 40-form Creature Quest and the 16 distinct companion/wild rhythm patterns.

Evidence: full regression 51456674725, native acceptance 51457488838, immutable payload 51458331130, portable update service 51458543524 all completed successfully. The latter covers real loopback requests, fixed-channel fixture, hash rejection preserving active pages, retained selection, and both browser engines for app behaviour. No claim of physical adoption or acoustic accuracy.

## Why the button did nothing
The original ThinkPad demo server had no /update-check or /update-status.json, and its CSP blocked fetch. Source commit dc3c2769c03e1dd5a8683eb2aed9f0cfdeae128d includes portable launcher repair, fixed HTTPS channel and existing hash-verified app-only updater/version selection, and tests. Stop only the dedicated BeatBox browser normally before installing. Use an inspected local checkout of that commit, then as normal user:
```sh
python3 tools/portable-beatbox-demo.py install --source .
python3 "$HOME/.local/share/jonos-beatbox-demo/portable-beatbox-demo.py" check
python3 "$HOME/.local/share/jonos-beatbox-demo/portable-beatbox-demo.py" run
```
The check prints installed sequence and state; confirm 37 and ready/current. Existing dedicated Firefox profile retained. Open Settings > Software updates and versions > Check for updates; reload only after successful activation. The old launcher is not repaired by refreshing a tab. No root, no global Firefox changes.

## Other appliances
An appliance with the already commissioned managed updater can obtain 37 through its existing channel. A legacy/custom server (including the locally patched ASUS) may not expose update endpoints; the application-only manifest cannot repair OS/launcher maintenance or install system permissions. Do not overwrite the working ASUS index directly or replace its local server without reconciling shutdown, existing profile and managed update routes. Separate maintenance gate remains. Physical C260/ASUS/ThinkPad adoption is not verified in this session. Stable sequence, not old embedded semantic version text, identifies this release.

The owner explicitly requested stable publication; software acceptance complete, designated physical release owner remains responsible for on-machine maintenance/acceptance.
