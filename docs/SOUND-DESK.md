# Sound Engineer console

The Free Play page exposes **Sound & visual settings → Open sound desk**. It is a local-only virtual console for Nathaniel to inspect and tune the microphone/visual signal path without exposing a DAW or network service.

## Desk model

The layout follows a live digital console rather than a generic settings panel:

- Yamaha CL series: independent HPF, four-band PEQ, two dynamics processors, channel fader, mute and meters ([CL5 reference](https://usa.yamaha.com/files/download/other_assets/3/798483/cl5_3_1_en_rm_e0.pdf)).
- Allen & Heath dLive: gate threshold/depth/hold/attack/release, compressor threshold/ratio/gain/attack/release, channel processing and faders ([dLive reference](https://www.allen-heath.com/content/uploads/2025/07/Firmware-Reference-Guide-V2.1.pdf)).
- Midas M32-style channel-strip ordering: input, filter, dynamics, EQ, pan, fader, mute/solo, master.

## Channels

| Channel | Controls |
|---|---|
| MIC 1 | PAD −20 dB, polarity invert, 48 V indicator (disabled on the internal mic), input gain, HPF 20–300 Hz, low shelf 120 Hz, low-mid 500 Hz, high-mid 2.6 kHz, high shelf 8 kHz, compressor threshold/ratio/attack/release, gate threshold, pan, fader, mute/solo, EQ and DYN bypass |
| KICK | visual bus fader, mute/solo, meter |
| SNARE | visual bus fader, mute/solo, meter |
| HI-HAT | visual bus fader, mute/solo, meter |
| MASTER | fader, limiter threshold, mute, meter |

The mic chain is real Web Audio processing:

`source → trim → polarity → HPF → 4-band EQ → compressor → pan → channel fader → master fader → limiter → analyser`

The KICK/SNARE/HI-HAT faders scale the corresponding visual bands after detection; they do not claim independent audio separation. The console header also lists every `audioinput` device exposed by the browser, remembers the selected device, and stops cleanly with a visible message if it is unplugged. `navigator.mediaDevices.devicechange` refreshes the list automatically. Audio is processed locally and is not recorded or uploaded.

## Persistence and reset

The console state is stored in `localStorage` under `beatbox-desk-v1`. **Reset console** restores unity faders, flat EQ, compressor at −24 dB/3:1, gate at −55 dB, limiter at −3 dB, and clears mute/solo/bypass states.

## Acceptance

- App behaviour suite: 114/114.
- DOM smoke test: five strips, 18 range controls, 15 buttons, no load errors.
- Pending: physical Firefox/C260 audio check, real drum response and quiet-room acceptance.
