# Physical BeatBox test log — 13 December 2026

Device: Lenovo C260, Linux Mint, internal Realtek ALC269VC microphone, Firefox kiosk.
Deployed at the time of these tests: **v1.0.6 / stable sequence 7**.
Microphone hardware: Internal Mic Boost 0 dB, Capture 18 (-3.75 dB).

## Passes

| Test | Result |
|---|---|
| Cold boot / restart sequence | Plymouth splash, desktop loading splash, fullscreen BeatBox; three consecutive restarts completed without a forced power-off after the firmware fast-boot setting was changed |
| Home logo link | Logo/title navigates Free Play, Drum Studio and Playground back to `index.html` |
| Drum Studio | 30 lesson cards, level/tip labels, variable 4/6/8-beat patterns, metronome, tap tempo, loop, guide sounds, live mic status and progress footer |
| Beat Creator | Groove plays; clicking a step edits the pattern while it loops; tempo/swing/volume controls visible |
| Rhythm Arcade | Challenge starts; LISTEN/LOW cue and pad highlighting respond; fits 1600x900 with no scrolling after the compact layout fix |
| Jam Along | Style/density/section controls and live stage render |
| Sound Engineer | MIC/KICK/SNARE/HI-HAT/MASTER strips, input selector, gain, PAD, polarity, HPF, 4-band EQ, compressor, gate, pan, faders, mute/solo, meters and master limiter render; state and reset present |
| Light/dark mode | Switching works; performance canvas stays dark for contrast |
| Five-minute quiet run | **Hits: 0**, flat spectrum, live microphone at capture 18 / sensitivity 4 |
| Synthetic 120 BPM pattern at Mac volume 85 | 74 hits for 64 acoustic events at sensitivity 4 |
| Real live drum recording at Mac volume 60 | 10 hits in a 20 s sample |
| Real live drum recording at Mac volume 85 | 77 hits in a 20 s sample |
| Mic device selection | `enumerateDevices()` list, persisted selection, `devicechange` refresh and clean stop on removal implemented; one internal device available for physical test |

## Defects / limitations found

- Sensitivity 4 over-counts dense synthetic patterns (74/64) and sensitivity 2 under-counts (32/64 in the tested run). The user-facing slider is continuous, but physical tuning is still needed.
- Tempo estimate reported about 128 BPM for a 120 BPM synthetic pattern — outside the 5 BPM target.
- The live drum sample is not ground truth for individual hits, so its hit counts are evidence of responsiveness, not accuracy.
- USB/Bluetooth microphone hotplug could not be exercised because no alternate input device was connected.
- Two-hour soak, real acoustic drum kit, Windows recovery and a full retained-release rollback remain.

## Test assets

Synthetic patterns and a live drum recording were played from the Mac speakers at 60 and 85 percent system volume. No microphone audio was uploaded or retained.

## Rhythm Arcade four-drum calibration — v1.0.11/v1.0.12

Added a four-lane Kick/Tom/Snare/Hat kit and a Teach My Drums calibration. The learner hits each drum three times; the browser stores a 12-value mic fingerprint per drum and uses nearest-template matching.

Verified with separate 60 Hz kick, 160 Hz tom, noise-snare and high-noise hat samples:

| Calibration volume | Kick | Tom | Snare | Hat |
|---|---|---|---|---|
| 100 | Low/kick | Tom | Mid/snare | High/hat |
| 60 (after teaching at 60) | Low/kick | Tom | Mid/snare | High/hat |

Teaching at 100 and then playing at 60 misread the tom as snare, so the guide must be run at the normal playing level. A full-width **Teach my drums (T)** button and a T shortcut are deployed; the four pad buttons remain usable as fallbacks.

Remaining: real acoustic kit rather than isolated samples, intermediate volumes, and a two-hour soak.

## v1.0.17 Musicca sample matrix

Five learned lanes: KICK, TOM (both rack toms), FLOOR, SNARE, HAT (closed and open). Each drum is taught at the normal playing level; the app stores three prototypes per hit and uses the nearest match.

| Mac volume | Kick | Tom 1 | Tom 2 | Floor tom | Snare | Closed hat | Open hat |
|---|---|---|---|---|---|---|---|
| 100 | Kick | Tom | Tom | Floor | Snare | Hat | Hat |
| 80 | Kick | Tom | Tom | Floor | Snare | Hat | Hat |
| 40 | Kick | Tom | Tom | Floor | Snare | Hat | Hat |

Samples were Musicca's own `bass`, `tom1`, `tom2`, `floor-tom`, `snare-drum`, `hihat` and `hihat-open` MP3s, played through the Mac speakers to the C260 microphone. Cross-stick currently resolves to HAT rather than SNARE and remains a known limitation.

## v1.0.18 cross-stick check — 13 December 2026

Stable sequence 19 deployed through the Settings/request path. Teaching now includes a CROSS-STICK step mapped to the snare visual lane. With Musicca's `snare-stick` sample, the live build still reports **Likely HAT** and lights the hat pad. Cross-stick therefore remains an open defect; it needs a different feature (decay/attack) or an explicit stick lane visual.

The kiosk microphone stopped working after a manual launcher restart that omitted `XDG_RUNTIME_DIR` and `DBUS_SESSION_BUS_ADDRESS`. Restarting with the normal session environment restored `Listening · estimated drum families`. Autologin supplies that environment; manual starts must include it.

## v1.0.23 cross-stick conclusion

Nearest-template matching classifies the Musicca cross-stick sample as HAT. A bounded stick-distance bias fixed cross-stick but misclassified normal snare and closed hat; a low/mid-energy rule classified cross-stick as TOM. Both were reverted. Stable sequence 23 therefore keeps the reliable kick/tom/floor/snare/hat behaviour and leaves cross-stick as an explicit unresolved articulation.
