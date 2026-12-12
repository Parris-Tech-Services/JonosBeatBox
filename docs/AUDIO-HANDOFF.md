# Audio handoff for the app owner

Commit 9445bfc covers task 84 and the detector API for 157. The installed page is unchanged.

Run `node --test tests/audio-detector.test.cjs` and `node tests/app-behaviour.test.mjs`. On 12 December, 15 detector checks and 41 existing app checks passed. At 10 ms simulated hops, both methods produced zero hits and zero bar output in five minutes each of digital silence and seeded stationary noise. Each method counted 16 of 16 decaying impulses at each of 60, 90, 120 and 160 BPM within one hop and estimated tempo within 5 BPM. A sustained tone counted once at onset.

## Integration

- Include audio-detector.js inline in the single-file build or package and serve it alongside the page in every launcher. Verify offline loading before deploying.
- Construct `const analyse = createBeatDetector({method: "flux"})` once per mic start. Offer "rms" for comparison. Recreate on recalibration, device or method changes. Ask for quiet until ready (at least 1.5 seconds and 20 frames).
- Call `analyse(timeMs, rms, absolutePeak, bands, sensitivity)` once per new audio hop with increasing audio-clock milliseconds, linear RMS and peak (full scale 1), 32 linear magnitude bands and sensitivity 1 initially. Convert float FFT dB bins with `10 ** (db / 20)` before grouping. Byte FFT values divided by 255 are unsuitable.
- Replace the old hit path. Consume hit once per hop and draw the latest bands at display cadence. The returned object and typed array are reused. Surface ready, bpm and clipped in diagnostics.
- Validate the actual browser capture path. The fixtures model analysis frames, bypassing microphone gain, FFT, scheduling and display latency. A loud start can bias calibration. Continuous sound above the gate can mask later strikes until the gate closes.

Task 157 remains open for the app selector and physical comparison. Record five-minute quiet counts, bar levels, controlled strike counts, clipping and tempo per method in the acceptance report. No physical result is claimed.
