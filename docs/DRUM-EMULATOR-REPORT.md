# Virtual drum kit — 12 December 2026

## Reproduce
From repo root: `node tools/drum-kit-emulator.cjs drum-emulator-output`. Node 18+; no extra packages. Generates original 48 kHz mono WAVs (kick, snare, hi-hat, crash, high/floor tom), ground-truth manifest and results.json. Use WAVs for Chromium fake microphone input (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=/absolute/file.wav`) on a separate test instance/profile, never a production microphone override. Or play through Mac speakers at safe volume for physical acoustic testing. The tool does not configure Chromium automatically. Keep generated WAVs out of git.

Browser tutor: `python tests/test-drum-tutor-emulator.py` with Playwright + Chromium installed. CHROMIUM_PATH and BEATBOX_HTML optional. Tests browser UI using virtual clock and timed taps, not microphone. 

## Results
Emulator source committed dfe3349; exact readback verified. Executed its core functions against actual detector blob 1283984ecab9354ba9d142771f735949a4d8b594: 11 synthetic PCM scenarios at 10 ms and 40 ms hops, 22 measurements. Uses 1024-sample window, Blackman FFT, 32 grouped linear magnitude bands, RMS and absolute peak. Not actual Firefox or browser capture timing. PCM waveform is simulated, not a recording of drums.

| Case | Timing targets | 10 ms hop matched | 40 ms hop matched |
|---|---:|---:|---:|
| Silence (7 s) | 0 | 0 false | 0 false |
| Room noise (7 s) | 0 | 0 false | 0 false |
| Isolated 60 BPM | 12 | 12 | 12 |
| Isolated 90 BPM | 12 | 12 | 12 |
| Isolated 120 BPM | 12 | 12 | 12 |
| Isolated 160 BPM | 12 | 12 | 12 |
| Rock groove 120 BPM | 16 | 12 | 12 |
| Fast groove 160 BPM | 16 | 8 | 8 |
| Cymbal overlap | 11 | 8 | 8 |
| Soft strikes | 8 | 8 | 8 |
| Clipping stress | 4 | 4 | 4 |

All 48 isolated strikes detected at both hops. At 10 ms hop all 48 within 12 ms; max 11.3 ms, isolated tempo estimates within 2 BPM. At 40 ms hop only 7/48 within 12 ms, max 41.3 ms; 160 BPM estimate 167 BPM. No unmatched detections within this suite, but missed events in grooves. Simultaneous hits count as one timing target, not per-drum recognition. Clipping detected 28/8 frames in stress case; groove mixtures also clipped. Quiet peak zero after calibration in both silence/noise cases.

Browser: Chromium Playwright virtual-clock test ran twice on exact tutor blob 6aafe67eb89aa9573aa7a761b166d3a82ef3ff72. All 12 combinations (First beat, Rock groove, Paradiddle × 60/90/120/160 BPM) passed: 80/80 unique timing targets via actual UI tap handler, no page errors. This proves timing scoring only for ideal synthetic input; no real microphone integration.

## Actionable findings for Codex and DeepSeek
1. Improve spectral-flux retrigger logic during sustained cymbals and mixed drum tails (current armed gate must close between hits); use reproducible fixtures, not simply lower gain. Compare quiet false positives, soft detection, clipping and dense groove recall. Target >=95% timing recall with no false hits in quiet.
2. Decouple capture hop from 25 FPS render; 40 ms misses the ±12 ms target. Use bounded short-hop audio analysis and monotonic timing, measure actual capture/render/audio clock alignment. Clarify subdivision tempo vs musical beat.
3. Integrate detector into main visualiser and tutor; the main index is still the old byte FFT path at this snapshot. Never claim microphone testing of tutor from tap simulation.
4. Run WAVs through actual browser fake capture (then real Mac speaker → Lenovo mic), measure five-minute quiet and actual kit response, compare audio gain/device and Firefox. Keep guide cues isolated to avoid feedback. Task 163 remains PARTIAL; no physical or whole-capture-path acceptance.
5. Preserve DeepSeek app:index/physical claims; deliver evidence and integrate in controlled order. No system or device changes made.
