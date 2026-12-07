# Jono's BeatBox

A handmade, standalone programmable music-reactive LED display. A Christmas 2026 gift, not just a purchased finished light.

**Target:** a working, safely enclosed gift by 22 December; Christmas Day is 25 December. Target cost AU$35–50 before any unexpected shipping; prefer cheaper if it preserves the handmade goal. No purchase has been made.

## Quick start on the Lenovo C260

With Linux Mint Xfce installed, logged in as an administrator, one command does the whole setup:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/Parris-Tech-Services/JonosBeatBox/main/go.sh)
```

It pins the download to a specific commit, identifies the disks read-only
([installation media vs OS disk](docs/INSTALL-MEDIA-VS-TARGET.md)), runs the installer
preflight, then installs the app, wallpaper, autostart and optional auto-login.
Add `--verify-only` to run every check without changing anything, or `--no-autologin`
to keep a normal login.

> The hardware notes further down describe the original ESP32/LED-matrix concept. The
> current plan is the C260 all-in-one running this browser app — see the
> [master backlog](docs/MASTER-BACKLOG.md) for current status.

## What it does

- Sits beside an acoustic drum kit (Pearl Roadshow Junior); no mounting, drilling or access to the kit is necessary to prototype.
- A built-in microphone listens to percussion and drives a coloured LED display.
- Adjustable sensitivity, brightness, colour palette and modes (spectrum, bass pulse, rainbow, beat response).
- Physical mode control if feasible, plus local browser controls for the ESP32 route.
- Works without cloud services or an internet connection after setup. No recording or uploading audio.
- Can be reprogrammed or modified later; include instructions so the recipient can experiment.

The original idea was five independent drum lights using individual piezo sensors. This is deferred: it adds wiring, mounting, electrical protection and vibration cross-talk problems. A single microphone cannot reliably tell each drum apart; it can respond to loudness and, with appropriate firmware, broad frequency bands.

## Choose the hardware

See [cost and product research](docs/HARDWARE-RESEARCH.md) and [assembly and acceptance plan](docs/BUILD-PLAN.md).

Preferred candidate: ESP32 + digital I2S microphone + addressable RGB matrix or short strip, with a handmade case and personalised firmware/presets. An 8×8 matrix is desirable, not required. Use a short strip if it reduces cost or delivery risk. WLED audio-reactive firmware is an option; creating the enclosure, wiring and effects/presets makes this a personal handmade gift. Verify the exact board, pinout and supported firmware first.

Fallback: a micro:bit V2 kit with a homemade case and original sound-reactive program. Its 5×5 display is red only. A fixed-circuit soldering kit is a backup if coding hardware is unavailable, but does not meet the reprogrammability goal without modifications.

## Milestones

- 8–9 December: check local and Australian stock, postage, power supplies and existing spare parts; choose and buy one compatible hardware path.
- 10–12 December: bench-test one microphone and display; if delivery slips, pivot to locally available hardware.
- 13–16 December: implement or configure effects and local controls; test loud percussion without clipping.
- 17–19 December: assemble, personalise and enclose the device.
- 20–22 December: run acceptance tests and finish instructions.
- 23–24 December: contingency and wrapping.

## Current status

Research and planning only. Hardware choice, purchases, wiring, firmware, physical testing and delivery are not verified. No deployment or paid services required.

The repository is public; keep private family details, addresses, Wi-Fi credentials and gift messages out of source control.

## Laptop edition — working software prototype

The laptop route uses the existing display and microphone instead of purchasing LEDs. No packages or cloud services are required. Open [index.html](index.html) in a recent Chrome, Edge or Firefox browser; for a reliable microphone origin, serve the repository locally with Python 3: `python -m http.server 8765 --bind 127.0.0.1`, then open http://localhost:8765. On Windows, use `py -3` if `python` is not recognised. The file can also be opened directly; microphone permission support varies by browser. Download the repository once, then use it offline. Press Start microphone and grant permission; demo is available without a microphone. F or F11 for full screen, H to hide controls, Space to simulate a hit, 1–7 to switch modes.

Seven modes: spectrum, LED matrix, bass pulse, waveform, rainbow, custom pattern, rhythm challenge. Adjustable sensitivity, brightness, palettes, custom colours, pattern geometry, tempo and hit counter. Settings are stored locally when browser storage is available. No audio recording, network transmission or playback. Frequency response and hit counts are approximate; loud drums need real-world calibration. Display only, not external physical LEDs.

Validation: JavaScript syntax and 13 mocked DOM/canvas/microphone smoke checks passed on 7 December 2026. Real browser, actual laptop microphone, performance, enclosure and automatic startup are not yet verified. Use a supported browser/OS; preserve ventilation and check battery condition before repurposing hardware.


## Linux Mint Xfce — Lenovo C260 edition

Target: the existing Lenovo C260 all-in-one with a mechanical HDD. Install Mint Xfce normally using a separate administrator account (not `jono`). Download the repository and run the read-only preflight before modifying the computer:

```bash
bash verify-linux.sh
bash setup-linux.sh --autologin
```

Omit `--autologin` if you prefer manual login. The installer prompts for a password when creating the non-admin Jono account. It sets the hostname, installs a local-only HTTP server and Firefox kiosk launcher, creates a desktop shortcut and per-user autostart, disables Xfce compositing for Jono, applies the Mint-Y-Dark theme if present, and installs an original fallback drum-themed SVG wallpaper. Optional locally saved artwork: `bash setup-linux.sh --autologin --wallpaper ~/Downloads/beatbox.png`. Do not upload private family imagery to the public repo.

The C260 launcher selects lite mode (approximately 25 FPS cap, 0.75 pixel scale); all seven modes remain available. JavaScript parsed successfully and all seven modes rendered in mocked DOM/canvas tests in normal and lite mode (14 cases). This is not physical or real browser acceptance. The installer has not been run on Mint yet; run `verify-linux.sh` first. Python and Firefox are installed via APT only if missing. No disk partitions, bootloader, security updates, swap settings or services are disabled or altered by the script.

After installation, reboot or log into Jono. Click Start microphone and allow access to the local origin; check each mode with clapping/drumming. Use Alt+F4 to close the kiosk. If microphone permission or kiosk fails, run `python3 /opt/jonos-beatbox/launch.py --windowed` in Jono's terminal. Disconnect the network and repeat the test. Test a cold reboot, settings persistence, and 30-minute stability; inspect drive health with Mint Disks SMART if available. Auto-login intentionally provides anyone physically present access to the standard account, not the administrator account.

Recovery from the administrator account: remove `/etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf` (if present) to disable autologin, and remove `/home/jono/.config/autostart/jonos-beatbox.desktop` to disable the auto-launch. Original hostname and hosts file are backed up in `/var/lib/jonos-beatbox/`. Do not delete Jono's home folder if it contains work. Reboot after changing auto-login. Boot splash, login-screen artwork, automatic crash restart, SMART diagnostics, ZRAM and real device tests are still outstanding; do not claim a finished gift before testing.


## Master improvement backlog

[155 numbered tasks for the Lenovo C260 edition](docs/MASTER-BACKLOG.md), prioritised for parallel software work, real-hardware acceptance and optional future improvements. Track completion with evidence; protect the Christmas-ready release from optional scope creep.

The evidence behind those tasks — a line-by-line review of `index.html` and the installer, with the specific defects identified and the comparable software worth learning from — is in the [code review and technical improvement findings](docs/CODE-REVIEW-2026-12-07.md).


## One-command installation (C260)

After Mint has been installed on the intended destination disk and booted without live media, log in as the separate administrator, connect to the internet, and paste:

```bash
wget -O ~/beatbox.sh https://raw.githubusercontent.com/Parris-Tech-Services/JonosBeatBox/main/install.sh && bash ~/beatbox.sh
```

The bootstrap downloads a pinned revision, verifies the Git blob identities of its four payload files, runs syntax/asset preflight and read-only hardware inventory, then applies the existing BeatBox installer with autologin. It prompts for your administrator sudo password and a new Jono account password (if the account does not exist). It does not format or partition any disks. The first microphone permission must still be granted in Firefox. To inspect without applying settings, add `--dry-run` after `bash ~/beatbox.sh`; use `--manual-login` to omit automatic login. Optional custom art: `--wallpaper /absolute/path/image.png`. Review the downloaded script before executing if desired.

[First-boot disk identification guide](docs/FIRST-BOOT.md). A raw hybrid ISO is installation media, not a persistent installed Mint OS. Do not erase the source drive while trying to install onto the intended destination.

This bootstrap and the hardened setup have been committed, but have not been run on a real Mint desktop or C260. The local inventory does not prove SMART health or actual microphone operation. Keep the separate administrator account accessible.


## Multi-agent coordination

Before doing any backlog work, ChatGPT and DeepSeek must follow [AGENTS.md](AGENTS.md) and read the [live task claim registry](coordination/claims.json). Agents with GitHub CLI access can run `python3 tools/claim.py status` and claim task IDs and shared resources before editing. No overlapping work, stale writes or automatic physical-disk takeover. This is a cooperative protocol, not enforced GitHub permissions.


### Preview setup without changes

Run `bash ~/bb.sh --dry-run` if using the short launcher, or `bash ~/beatbox.sh --dry-run` after downloading the repository bootstrap. The preview downloads and checks temporary payload files, runs read-only compatibility and inventory probes, and lists account, application, desktop, wallpaper, hostname, package and autologin changes. It exits before sudo, account creation or persistent settings changes. The `--manual-login` option leaves existing autologin configuration untouched; it does not disable an already configured autologin. The `--wallpaper /absolute/path/image.png` option validates a readable PNG/JPEG path. Regression tests: `bash tests/test-dry-run.sh` (13 cases; isolates the pre-privilege execution path with a fixture preflight and mutation-boundary trap). Real Mint/C260 installation still requires acceptance testing.
