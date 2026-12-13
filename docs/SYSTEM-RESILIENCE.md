# Boot, crash and memory resilience

- **Crash supervisor:** `/opt/jonos-beatbox/supervisor.sh` runs the existing `desktop-session.sh`. A deliberate clean exit is not restarted; a crashed kiosk is retried at most three times with 2s/4s backoff. The Xfce autostart entry now launches the supervisor.
- **Memory pressure:** `earlyoom` is installed, enabled and active. It avoids `init`, `systemd`, Xorg, `sshd`, Xfce session/panel and D-Bus, so under severe memory pressure Firefox is the likely victim and the supervisor can restart it.
- **Splash:** the GTK splash waits for the kiosk window title (45s cap), so it covers the slow HDD/browser start without hanging indefinitely.
- **Audio idle suspend:** the first WirePlumber `session.suspend-timeout-seconds = 0` attempt made the PipeWire session unresponsive and was removed; policy remains open.
