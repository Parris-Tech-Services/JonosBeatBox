# Independent music and worlds modules — 12 December 2026

Implemented on main: [music core](../modules/music-core.js) (99ba59d), [visual worlds](../modules/visual-worlds.js) (6156419), [tests](../tools/test-studio-modules.cjs) (81e3440). 30 core checks passed in the JS tool runtime using the same test body and source strings, with a mock Canvas context. Exact remote readback of all three files was verified. Run `node tools/test-studio-modules.cjs` locally for Node's native assertions.

## Integration contract

- Music core: 30 original progressive exercises; validated schema-1 beat interchange; six bounded, deterministic percussion PCM sounds; metronome subdivisions, accent data and silent-bar configuration; tap tempo; loop ranges; single audio-clock conversion; timing scoring; call-and-response data; bounded local-only session history. No DOM or network.
- Worlds: Galaxy Pulse, Neon Tunnel, Starburst, Virtual Drum Stage. Feed `create({lite:true,reducedMotion:false})`, `select(id)`, `update({bands,hit,dt})` and `render(ctx,width,height,{brightness})`. No independent render loop or microphone. Particle/ring caps, reduced motion, quiet decay. Broad frequency energy is not instrument identification.
- App integration owner must inline or explicitly allowlist modules in the local launcher and stable updater, preserve the original effects and existing audio detection, wire actual UI and Web Audio scheduling, add accessible controls and test on Firefox/C260. Do not load modules from CDN or publish a separate unintegrated app.
- Lesson notation and duration engraving, silent-bar scheduling, named beat library, timer/break UI, tutorial UI, history persistence and real mic scoring remain integration work. The modules are not complete user-facing features. No actual browser/physical acceptance claimed. Timing score is one-to-one chronological matching, not instrument recognition; test latency before using it for feedback.
- Existing beat-lab.html already provides step sequencing and synthetic sound/JSON controls; reuse rather than duplicating that application.

Tasks 76/78/86/87/88/90/91/92/93/95/96/99/100 remain partial. Integrator should claim tasks and reconcile current app, then record evidence against the original IDs.
