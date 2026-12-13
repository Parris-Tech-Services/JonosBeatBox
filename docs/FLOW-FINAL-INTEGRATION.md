# Flow roadmap: final integration evidence — 13 December 2026

Candidate: PR #25, tested code revision 339782ea7c7026fcf8196eaf5d9b1492ac4c63aa. Stable sequence 31 (3e09e71) is a separate earlier release. No stable manifest or installer modifications in this PR.

## Implemented and tested

- Shared 5 XP per accepted eligible hit, seven tiers (0/5/10/20/35/50/100), local persistent XP and personal best, session XP, level thresholds 100 × (level − 1)^2, separate progress bars.
- Free Play, Arcade, Adventure, Jam, Creature Quest and Tutor share the progression engine. Tutor resolves unique accepted target times, rests, misses, Wait Mode and pauses; fixed Wait Mode latency-offset issue.
- Five distinct layered worlds, bounded effects, embedded artwork and kit, reduced motion suppresses hit overlays. Eight kit overlays cap at 25% opacity and decay with elapsed time.
- Adventure world identity and explicit back navigation preserved through mission restart; normal Arcade clears context.
- 21 cosmetic choices across five categories, locked/equipped states and optional appearance reset. Initial treatments are procedural, not a bespoke full art pack.
- Portable JSON backup, schema validation, same-key migration, idempotent restore using max XP/best rather than adding totals, denied-storage in-memory recovery and scoped deletion.
- Flow stays opt-in/Off by default for sensory safety. Existing local updater probes are allowed; artwork is embedded and has no external asset fetch.

## Acceptance ledger (not a claim of all 24 gates passing)

| Tasks | Evidence | Remaining acceptance |
|---|---|---|
| 201–202 | Shared engine and tempo-aware timeout, 1769 engine assertions; synthetic tempo fixtures | Real-kit timing, subdivisions and false-trigger measurements |
| 203–204 | Guided matcher parity, unique target cursor, miss/timeout/restart, retained XP; native Tutor and Free Play tests | Full real-kit guided scoring and device observation |
| 205 | Accepted-event path and duplicate-ID rejection | Acoustic noise, speech, playback and genuine roll accuracy |
| 206–209 | Persistent XP, level curve, milestone HUD, 21 cosmetics, export/restore; 23 integration assertions, existing reward/HUD suites, browser integration | Owner review of appearance and milestone comfort |
| 210–215 | 35 rendered states in both native browser engines; five illustrations decoded, distinct bounded world layers | Manual review at native display; full flash analysis |
| 216–217 | HUD with two progress bars, world navigation, offline embedded art and kit; keyboard/reduced-motion/forced-colours coverage | Owner review, actual 200% zoom, before/after review |
| 218–220 | Elapsed-time local hit decay, visibility guard, pause/resume, accepted-hit timing and reduced-motion suppression | Full WCAG general/red-flash analysis, device timing and recovery |
| 221–222 | Existing regression suites, native keyboard/pads, fake mic lifecycle, cross-page XP, idempotent backups, scoped deletion | Real supported hardware, retained-version rollback and re-upgrade on disposable profile |
| 223–224 | Physical handoff checklist in FLOW-C260-ACCEPTANCE.md | Baseline/candidate 60-minute soak, actual kit and display, owner approval, publish and verify exact stable install |

Previous full workflow success: [49076627298](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49076627298) (production artwork + Tutor). [49076740582](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49076740582) verified all feature suites and new visual assertions but failed on two existing localhost updater JSON requests; test now explicitly permits only those two known endpoints, retaining the no-external-asset assertion. Exact final candidate CI: [49077013962](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49077013962). Consult actual final result before merge or release.

The old release registry entries for 223/224 record publication, not full physical acceptance. Do not treat those entries as evidence of 60-minute measurements, flash certification or owner approval. Keep the physical gates open until that evidence is present. DeepSeek owns physical C260 verification and stable publication. No audio data or private device data belongs in this repository.
