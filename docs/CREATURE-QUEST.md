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

## Native Playground implementation

Commit `6eaaaac` integrates the six creatures directly into `index.html` and `beat-lab.html` (no fourth updater file). Entry from Home and Playground; existing stage, pads, keyboard and existing mic detector used. The new eight-beat timing matcher awards 5 XP through the existing Flow accept path for each matched beat, and breaks streak on missed targets. No second capture stream. Start practice explicitly enables Gentle Flow if Off; mic remains off until Start mic is pressed. Changing activity, tempo, Flow setting, calibration or hiding the tab stops the round. Earlier forms remain selectable, with Rockitten → Rockat → Jemuar thresholds 200/320 Flow XP. Legacy standalone XP is retained as a discovery-only floor of five times preview XP, not added to Flow, preventing migration double credit. Optional companion display on other Playground stages, fixed position and no animation. Six sprite sheets are embedded locally, with original creator credits. Existing global privacy deletion now includes the creature save key. New deterministic module checks: 33 passed in connector runtime; native browser workflow is required. No stable publication or physical deployment by ChatGPT; DeepSeek is release owner. The existing stable package remains unchanged.

The previous P0 visual CI was rejecting locally installed production-art paths from DeepSeek's stable v1.0.30; the fixture now fulfils only the exact source-listed local artwork paths from repository bytes, while still rejecting unknown and remote requests. The musical-polish partial-script mock now declares the new companion callbacks. These are fixture fixes, not relaxed runtime network policy.

### Verified native acceptance and handoff

[Creature Quest live acceptance run 49074407348](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49074407348), commit `1257931`: success. 25 standalone logic checks, six exact sprite sheets, 33 native logic/source checks, 28 Chromium and 28 Firefox browser checks passed. Browser tests cover navigation, lock/evolution, 8 accepted timed inputs with no duplicate XP, persistence, legacy no-double-credit, compact viewport, reduced motion and optional stage companion. Fake microphone lifecycle and synthetic accepted detector boundary are not actual acoustic recognition. The full regression suite had a privacy contract fixture mismatch after adding the creature key; corrected in `d7e4b60`. Final full-suite run [49074514590](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49074514590) must pass before release. DeepSeek: claim app resources after handoff, review native visual layout and acoustic kit response, verify stable allowlisted package includes the exact current pages and existing local art, publish only after full gates and confirm installed version/hashes on Lenovo. Preserve the currently working microphone calibration and rollback. Do not publish the standalone fourth page.
