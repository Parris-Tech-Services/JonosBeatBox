# Flow world overlays — tasks 212–215

Standalone implementation prepared ahead of DeepSeek's app integration. Does not alter index.html, beat-lab.html, modules/flow.js, artwork, microphone or stable channel.

| World | 5 | 10 | 20 | 35 | 50 | 100 hits |
|---|---|---|---|---|---|---|
| Neon City | City lights | Holographic signs | Street trails | Skyline equaliser | Electric arches | Festival skyline |
| Space Dome | Distant stars | Planet orbits | Comets | Aurora ribbons | Orbital systems | Celestial crown |
| Volcano Stage | Fissures | Embers | Lava streams | Plume | Molten terraces | Ember crown |
| Galaxy Arena | Star clusters | Constellations | Rings | Nebula ribbons | Spiral galaxies | Celestial celebration |

All layers are original procedural Canvas2D art. Existing illustrations remain the base; the renderer is transparent and adds six cumulative layers. It reserves the central kit/notes area, uses at most 0.30 alpha per primitive, smooth low-speed motion and small local hit accents. No timers, new audio capture, network, random effects or added image bytes. Off/zero tier draws nothing; fractional engine energy gives a smooth fade; reduced motion uses the exact static tier.

## Integrate

- Inline BeatBoxWorldLayersFactory from modules/flow-world-layers.js into the self-contained candidate pages while holding their resources. Instantiate once; call `WorldLayers.draw(ctx,w,h,flowSnapshot,now,reduced)` after the actual world backdrop and before kit/cue rendering. For world IDs 1–4 replace the generic previous overlay loop, do not stack both. World 0 remains owned by the Rhythm Forest integration. Keep backdrop/kit render paths intact. Call only when visible and Flow is enabled; use the existing frame loop.
- Snapshot expects world (1–4), tier (0–6), energy (continuous 0–6), intensity (off/gentle/dynamic/spectacular) and pulse (0–1). No score/XP effects; no retained particles.
- Production stage artwork may have different perspective from the existing five card illustrations. Review composition against the actual stage art, tweak anchors as needed and keep the protected central region. The normalized overlay coordinates are initial art-direction choices, not final owner acceptance.
- Run `node tests/flow-world-layers.test.cjs`, `node tests/browser-flow-world-layers.cjs` with Playwright installed, plus full app CI and native C260 acceptance. Independent browser fixture uses the existing offline world illustrations, not the installed application. Its conservative pixel-change screen does not establish WCAG 2.3.1 compliance. Full flash/red-flash analysis and manual review remain separate gates.
- 20,234 deterministic assertions passed in the V8 runtime: finite parameters, bounded work, seven cumulative states, reset, intensity, static reduced motion, partial energy and no changes for unsupported worlds. Native Node assertions and both native browser fixtures passed in [CI 49073241469](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49073241469). Each browser rendered 56 world-tier/size combinations (112 total across Chromium and Firefox), with exact reset, no changed pixels in the protected central kit region, static reduced-motion equivalence, and zero external requests. At maximum tier, 96–160 drawing primitives per frame; during 30 alternating-pulse frames per world/size, zero pixels exceeded the fixture's 0.20 luma-difference threshold; worst mean frame luma difference 0.0001274. This is a fixture measurement, not an integrated app, performance or WCAG compliance result. Tasks stay open until actual integrated acceptance.

