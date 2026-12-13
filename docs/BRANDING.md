# Jono’s BeatBox boot and desktop branding

| Stage | State |
|---|---|
| Lenovo firmware logo | **Not changed.** Stored in UEFI firmware; no safe supported tool. Recommend a physical decal. |
| GRUB | Wallpaper configured as `/opt/jonos-beatbox/wallpaper.png`; menu remains hidden with timeout 0. |
| Plymouth | Custom two-step theme with Jono’s BeatBox artwork and animation. |
| Desktop loading splash | GTK splash with artwork, “STARTING JONO’S BEATBOX” and progress bar. It polls for the kiosk window title and exits when the app is ready, with a 45-second maximum. |
| LightDM greeter | `zz-jonos-beatbox.conf` loads last and sets the wallpaper, Mint-Y-Dark theme and purple icons. |
| Lock screen | Disabled for kiosk use after light-locker produced a black screen; the display is kept awake. |
| Desktop wallpaper | `/opt/jonos-beatbox/wallpaper.png`. |
| Desktop launcher | Jono’s BeatBox icon and trusted shortcut. |
| App | Branded header and activity cards. |

The Linux-visible stages are branded. The Lenovo firmware logo requires a physical decal or bezel.
