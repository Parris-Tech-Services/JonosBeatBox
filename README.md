# Jono's BeatBox

A handmade, standalone programmable music-reactive LED display. A Christmas 2026 gift, not just a purchased finished light.

**Target:** a working, safely enclosed gift by 22 December; Christmas Day is 25 December. Target cost AU$35–50 before any unexpected shipping; prefer cheaper if it preserves the handmade goal. No purchase has been made.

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
