# Core unit tests — task 117

Run from any checkout with Node 18+:

```sh
node tools/test-core-unit.cjs
```

No npm install, browser, hardware, network, recording or paid runner required. A failed assertion produces a nonzero exit. The suite executes the actual repository modules and extracts the existing Beat Creator validation/restore functions from the first inline script, not a parallel implementation. The adjacent named anchors fail closed if code changes; review the extraction if a future refactor changes them.

## Verified completion

13 December 2026: 93/93 checks passed, zero failures, by executing the exact committed run function with the fetched source in a JS runtime and reading back the committed test file. Native Node CLI was not run against the full current checkout because GitHub DNS is unavailable in this local container. The suite uses standard CommonJS and Node built-ins for its native entry point. Test commit a32981f29acea9aada11ad853cdded2116a8dc1c; blob 399763e2c4fa30f21d152b50eaf93a23c2167878.

| Input | Tested blob |
|---|---|
| modules/music-core.js | 4c6014e1f7862bf7681357a1034495bd7e5feb39 |
| modules/tempo-estimator.js | b0f803ee7903795b92746cb759d1b9d88cb07e82 |
| audio-detector.js | bf4c04dbd74c193a5fb9276e85aed899b303fe10 |
| modules/playground.js | 43c8c32079fc221ceb21a4a02e7b221b7df23571 |
| beat-lab.html | 33e68371d5731929367101ec294afb1c915c9d8a |

Coverage: 30 original lesson round trips; malformed patterns; six deterministic PCM sounds at four sample rates, finite/limited samples and zero velocity; Web Audio clock conversion maths; measured tempo/missed beats; timing accuracy, metronome and reset; both RMS and flux detectors with synthetic silence/transients and clipping; malformed progress; actual creator saved pattern/tempo/swing restoration, bad schemas and bounds, no write or mutation on rejection.

Task 117 asks for a reproducible unit harness for audio maths, hit detection, tempo and settings validation. The delivered harness satisfies that scope. It does not prove actual capture latency, drum-family accuracy, real browser rendering, actual storage durability, comprehensive Free Play/desk settings sanitisation, or child usability. Those belong to their respective tasks. Tempo estimator remains an independent candidate until integrated. No installed app code or stable channel changed.

Also run the existing app behaviour, detector, studio, Playground, recovery, updater and browser suites as applicable to every candidate. Do not report simulated tests as physical acceptance.
