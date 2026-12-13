# Creature Quest — first implementation slice

Tasks 225–245 in MASTER-BACKLOG.md. Candidate is `creature-quest.html`, self-contained and offline; **not installed or linked in the current shipped app**. DeepSeek currently holds the app pages and owns release/physical integration. New isolated page avoids conflict. Six real Tuxemon sheets imported unchanged, including four starters and two Rockitten evolutions. Full per-creature credits are in `assets/tuxemon/ATTRIBUTION.md` and the page.

- Deterministic 8-beat visual practice (60/90/120 BPM); 180 ms inclusive timing window; duplicate taps blocked; each accepted beat earns 1 independent preview XP on round completion. No missed-beat deductions or reward for silence. No microphone access, uploads, network requests, purchases or daily streak pressure.
- Collection, unlocks, equip, local save with bounded values, cancel and tab-hide safety. Original Rockitten → Rockat → Jemuar evolution family, but musical unlocks are BeatBox-specific. All other forms/relationships need individual review.
- Six source-identical PNG sheets; front frames clipped from 128×88 sheet layout. Original code and UI; no Pokémon content or upstream game source copied.

## Reproduce

```sh
node tools/test-creature-quest.cjs
node tools/build-creature-quest.cjs --check
```

The logic function was executed in the connector runtime with 25 passing assertions. Git blob hashes were verified against the upstream pinned revision. Browser tests, accessibility/visual review, actual hardware, Flow migration, entry navigation and stable delivery remain unverified. Do not add a new update file to the allowlist without the release owner's reviewed offline packaging and rollback. The isolated candidate uses its own storage key until shared progression integration.
