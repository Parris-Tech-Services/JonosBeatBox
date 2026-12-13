# Boot, crash and memory resilience

- **Crash supervisor:** `/opt/jonos-beatbox/supervisor.sh` runs the existing `desktop-session.sh`. A deliberate clean exit is not restarted; a crashed kiosk is retried at most three times with 2s/4s backoff. The Xfce autostart entry now launches the supervisor.
- **Memory pressure:** `earlyoom` is installed, enabled and active. It avoids `init`, `systemd`, Xorg, `sshd`, Xfce session/panel and D-Bus, so under severe memory pressure Firefox is the likely victim and the supervisor can restart it.
- **Splash:** the GTK splash waits for the kiosk window title (45s cap), so it covers the slow HDD/browser start without hanging indefinitely.
- **Audio idle suspend:** the first WirePlumber `session.suspend-timeout-seconds = 0` attempt made the PipeWire session unresponsive and was removed; policy remains open.

## Microphone idle suspend

The capture source is explicitly kept out of idle suspend by a user systemd timer (`beatbox-keep-mic-awake.timer`) that runs `pactl suspend-source alsa_input.pci-0000_00_1b.0.analog-stereo 0` every 20 seconds. This avoids the earlier WirePlumber configuration that made the PipeWire session unresponsive. Verified source state `RUNNING` after enabling.

## Verified recovery, 13 December 2026

- Browser crash recovery was exercised on the C260: the Firefox kiosk process was killed while the supervisor was running. Within ten seconds the supervisor/launcher started a new Firefox kiosk against the same release. `supervisor.sh`, `desktop-session.sh`, `launch.py` and Firefox were all present again.
- The microphone keep-awake timer was active and the capture level remained at 32 (6.75 dB).
- Stable release 31 was already active during the recovery check.

## Kiosk lock-screen decision, 13 December 2026

`light-locker-command -l` produced a black screen and started a second greeter on display :1; killing the locker left the kiosk microphone off until it was restarted. A kiosk should not blank or lock unattended. `light-locker` is now disabled via `~/.config/autostart/light-locker.desktop`, `xfce4-session /shutdown/LockScreen` is false, and `xset s off; xset -dpms` keeps the display awake. The microphone was restored with **Play with mic** and verified `Mic on · listening`.

## Version rollback test and resume defect, 13 December 2026

- Switching the retained version selector to release 26 succeeded (`version-result` state `done`, `managed/current` pointed at release 26).
- Requesting `resume` also returned `done` and cleared the pin, but the updater logged **“No new stable release”** and stayed on release 26. The version catalog also stopped listing releases newer than the installed one.
- The active symlink was restored manually to release 31 and the app reloaded. This resume path is a real defect and must be fixed before handover; it must not strand the kiosk on an old release.

## Version rollback and resume retest, 13 December 2026 (clean release 32)

With a clean, hash-verified release 32 installed:

1. Selecting release 26 returned `done` and `managed/current` pointed at release 26.
2. After the cooldown, `resume` returned `done` and `managed/current` returned to **release 32**.
3. The app reloaded on stable 32 with the standard Free Play stage and **Mic on · listening**.

The earlier resume failure was caused by release 31 having been modified outside the manifest; it is not reproducible with clean release 32. Rollback and resume now pass.
