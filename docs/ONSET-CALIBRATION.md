# Onset calibration and short-hop retrigger experiment

13 December 2026 — task 163, partial. No installed app files, microphone settings or stable release channel changed by this experiment. The candidate is a test-only module; never substitute it for the working detector based on these synthetic results alone.

## Reproduce

`node tools/test-onset-calibration.cjs --phase-stress --candidate-strict`

No dependencies beyond Node 18+. `--strict` instead checks the current modeled capture profiles and currently fails the ±12 ms target. Run with neither strict flag for diagnostic JSON even when a gate fails. Candidate-strict plus phase-stress checks both expanded and phase fixtures. Results below executed the exact repository JS functions in the connector's JS runtime; native Node CLI invocation not independently run in this session.

## Current source baseline

Emulator blob c4bedff7e854490846d308f531596dc19399b0dc, detector bf4c04dbd74c193a5fb9276e85aed899b303fe10, Free Play 42e8776db690a5fd574e9949968fc19838c1e916, Playground 1b4c7b7bcd3e9b9d8842e2b487986aae1f61d50d. Read from main on 13 December. Actual inline detector functions extracted, with nominal page hop and FFT sizes; grouped magnitude bands synthesized by the existing emulator rather than exact browser analyser frequency smoothing/mapping. Free Play uses RMS with 2048 samples, analysis still tied to render despite 18 ms guard. Playground uses flux, 1024 samples and nominal 25 ms timer. Drum Studio uses a separate path not covered by these results.

| Modeled profile | Matched /103 | Within ±12ms /103 | Isolated matched /48 | Isolated within ±12ms /48 | Extra detections |
|---|---:|---:|---:|---:|---:|
| module flux, 10ms | 81 | 76 | 48 | 47 | 0 |
| Playground flux, 25ms | 85 | 11 | 48 | 3 | 0 |
| Free Play RMS, 32ms | 92 | 29 | 48 | 18 | 0 |
| Free Play RMS, 40ms | 92 | 36 | 48 | 25 | 0 |

44 profile/scenario observations, 11 original synthetic cases. All quiet/noise cases had zero false hits and all isolated targets matched, but fast grooves, overlapping tails and soft strikes were missed. Fixed hop phase affects results, e.g. the 40ms case can align favorably with one tempo; this does not mean it offers better latency. Current strict timing gate fails. An extra hit is a detection not uniquely matched within ±100ms; ±12ms is a stricter timing measure. Coincident drums count as one reference event.

## Experimental detector

Commit aa8edcf, blob d37c6d645f2d5b3f3bc49939808fd4eafdc76acb. Derived from the current detector, changes the default method to RMS, removes the armed-until-gate-closes requirement, retains rising-level and peak checks, calibration and noise-floor gating, and uses 100ms refractory interval rather than 140ms. Test at 10ms hop and sensitivity 2. This permits a new onset during a ringing cymbal/drum tail rather than requiring a quiet gap. No production integration.

| Expanded test set | Matched /145 | Within ±12ms /145 | Extras |
|---|---:|---:|---:|
| Existing RMS, 10ms, sensitivity 2 | 113 | 113 | 0 |
| Experimental RMS, 10ms, sensitivity 2 | 145 | 145 | 0 |

Original 11 cases plus mixed 145 BPM eighth notes, higher stationary noise, and 125ms snare roll. Candidate fast groove 16/16 (old 12/16), cymbal overlap 11/11 (old 9/11), snare roll 24/24 (old 1/24). These expanded fixtures helped select the candidate and are not independent validation. An 80ms gap also passed these fixtures; 100ms chosen to be more conservative. Lowering thresholds alone was not monotonic: RMS 10ms on original 103 targets detected 93 at sensitivity 1, 97 at sensitivity 2, 93 at sensitivity 4.

Additional phase/sample-rate sweep: 24 isolated sequences at 44.1/48kHz, 60/90/120/160 BPM, 0/3/7ms phase offset, varied strike velocities. Both existing and experimental detectors matched 240/240 within ±12ms, zero extras, max absolute error 11.7ms. This supports timing on isolated simulated strikes, not all real capture conditions.

## Integration gate / next work

1. Keep quiet-room protections and the current stable build. Integrate independent short-hop processing first, measure timestamp alignment, avoid analyser/render contention on C260; do not assume setInterval alone guarantees real capture timing. Coordinate app/index, tutor and Playground owners. Prefer an audio-clock driven capture path with measured bounded buffering.
2. A/B current and experimental detector on real browser fake WAV capture with exact reference timestamps, then authorized actual kit tests. Add previously unseen room noise, speech, fan, backing audio/guide suppression, changing noise floors, louder tails, soft hats and fast rolls. Evaluate false positives separately; stationary synthetic noise is not speech or realistic acoustic reverb. Compare precision, recall, p95 error, missed events and clipping.
3. Only promote candidate if physical quiet and acoustic accuracy, performance and release regression gates pass. A 100ms refractory interval still imposes a hit-rate limit; no claim of individual drum identification. Calibrate input and output latency separately. Preserve manual/keyboard fallback and optional scoring tolerance.
4. Task 163 remains partial because the whole capture path has not been tested. Tasks 156,157,164–166 remain independently gated. Do not mark physical or timing acceptance complete from this simulation.

Test runner commits 3b4561b, cb15c77, 09e9c46 and subsequent strict gate fix. Exact source readbacks verified. No audio recorded, no network dependencies added.
