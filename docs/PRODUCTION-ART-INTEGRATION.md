# Production art integration candidate

**Partial, not applied to live application pages.** Tasks 183/184. The flow-development lease owns `app:index`, `file:beat-lab.html` and `file:modules/playground.js`; do not overwrite or release its claim. This independently claimed tool is the ready-to-apply implementation. The transform was executed in memory against exact main source commit `e4a651e02c97ec344808b9543282aba24e42212a` and the real GitHub WebP assets, with 34 canvas mock assertions and 18 structural checks. Page result: [{"page":"index.html","characters":1241054,"checks":9,"sourceBlob":"af6ea0056307c5cbdcad69a29654e27fe888d419"},{"page":"beat-lab.html","characters":1703051,"checks":9,"sourceBlob":"ca1b32727c8f9188b248532c3dd99a2bf0715d4c"}]. No browser app or physical test is claimed.

## Implementation

- Home invitation uses art 02 as a studio background and cropped art 01 as top banner, hiding the painted Play button; retains existing real transport and dismissal logic. No new modal or forced delay.
- The complete master kit supplies all normal artwork (including all eight normal component regions), so only the eight hit overlays load. Exact 960×640 draw rectangles; no sprite repositioning or full-screen flashes. The five actual detection families map to kick, both rack toms, floor alone, snare and all three cymbals. Reduced motion renders no animated hit overlays; current text/pad feedback remains. Existing procedural rendering is fallback on load/decode failure. Fixed illustrated kit colours; existing procedural stage ambience/palette remains on non-forest Playground stages.
- Rhythm Forest appended as stage 5, keeping five existing stage IDs; its free-play and mission entry selects it. Other worlds retain current behaviour until their art is ready. Existing game rules, mic pipeline, data storage, update routes, buttons and links unchanged by this tool. No remote media or server paths.
- Images inlined into each appropriate HTML page, conservative 1.95M-character cap; actual byte cap must also be checked by release QA. No separate runtime file or installer dependency.

## Apply once app leases are handed over

Re-read AGENTS.md, current claims and latest main. App resource owner must integrate or hand over exact resources before touching pages. From reviewed checkout run:

```sh
node tools/test-production-art.cjs
node tools/integrate-production-art.cjs index.html beat-lab.html
node tools/test-production-art.cjs
```

Transformer fails closed if source anchors changed. Reconcile current inline/module drift and flow changes; do not overwrite generated pages from a stale snapshot. Run existing app and browser suites; inspect all routes, native 1600×900, compact, light/dark, reduced motion, real microphone/keyboard/pads, selected stage and update payload. Check CSP, image decode, offline requests, hit feedback, frame rate and actual device adoption. Only release owner publishes stable after acceptance. Current work is an isolated candidate, not a released app change.

## Offline Chromium renderer fixture

Chromium 144.0.7559.96, headless, offline, CSP restricted to inline script and data images. Local copies of the production WebPs and the renderer implementation were used in a standalone canvas fixture (not the full application). All 10 images decoded at their expected dimensions. All five family strikes changed pixels relative to idle (25,522 / 15,267 / 10,019 / 6,143 / 14,588). Reduced-motion output was pixel-identical to idle. Compact 390×300 canvas rendered successfully. Zero page errors and zero HTTP(S) requests. This is renderer evidence only; source integration and actual app/Lenovo acceptance are still outstanding.

## Full application acceptance candidate

Added `tools/browser-production-art.cjs` and a separately scoped GitHub Actions workflow. It serves the actual transformed application pages in memory in Chromium and Firefox, at desktop and compact viewports. It checks actual renderer use, each drum family, stage and mission routing, reduced motion, preserved routes, byte limits and unexpected requests. No app file is modified. It also corrects a stage-selection carryover bug when switching from Forest to other missions and clears hit energy under reduced motion. CI results are required; adding a test is not evidence that it passed. Screenshots and reports are written to the runner's temporary directory. Physical mic and Lenovo acceptance remain separate.

### Additional sprite and CI evidence

All eight local optimized normal/hit pairs decoded at 960×640. Alpha arrays are exactly equal within each pair; zero pixels with alpha >127 fall outside the master kit's nonzero alpha. Pairwise alpha >127 overlap is at most 2 pixels (kick/snare 2, high tom/floor 1), with all other pairs disjoint. Mean absolute RGB change on the visible region ranges from 17.14 to 44.41. These are local asset checks, not real microphone accuracy.

Candidate commit `08173da` has [full-app CI run 49072431760](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49072431760), observed completed / success. Do not treat the CI launch as release approval. Main application pages remain reserved by flow development at this observation.

## Owner-requested DeepSeek handoff — 13 December 2026

The owner explicitly requests DeepSeek take the next artwork integration slice (assets 1–12). Candidate `08173da` passed [full-app Chromium and Firefox CI](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49072431760), including the deterministic and actual transformed-page browser steps. This is not stable release approval. DeepSeek should read the latest claims and coordinate with the Flow owner for explicit handover of `app:index` and `file:beat-lab.html`; never steal a lease merely because its expiry time passes. Until handover, prepare and test in memory or a disposable local fixture, without editing claimed files. After handover, claim 183/184 and relevant page resources, pull current main, run the documented transformer against the current code, reconcile changed anchors and preserve all Flow work. Verify the three pages and real input, run the deterministic and browser suites, commit and push, then use the existing verified stable release process with rollback and confirm actual Lenovo adoption. Keep the existing microphone settings and startup behaviour unless a separately tested change is needed. The five detected drum families must remain labelled honestly; eight artwork layers do not establish eight-way microphone recognition. Prioritise this slice before further artwork or unrelated XP changes. Record version, hashes, tests, device result and any blocker. ChatGPT releases the artwork tooling/docs claim; this note does not transfer the other session's app lease or claim that DeepSeek has received or acted on it.
