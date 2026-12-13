# BeatBox Flow implementation and acceptance

13 December 2026. Preview implementation for tasks 201–224. **Not a stable release.**

## How to try

- Free Play: expand **Flow worlds · optional preview**, select Gentle, Dynamic or Spectacular and a world. Play the kit or tap a beat. Flow replaces the classic visual effect while enabled; Off restores it. Demo input earns no Flow XP.
- Playground: open a world from Adventure using **Play Flow stage**, or select a world and intensity in the live stage. All five original world illustrations are reused offline. Arcade and Adventure missions use the existing optimal timing matcher; XP is settled when a timing-window group is closed, not while a match is ambiguous. Dense overlapping timing windows may delay a visible streak update.
- Seven streak tiers at 0/5/10/20/35/50/100; 5 XP for an accepted hit; local lifetime XP and personal best persist. Free Play inactivity is tempo-aware (900–2800 ms, 1600 ms fallback). A miss or inactivity resets the streak, with 900 ms scene decay (instant in reduced motion). Session XP is separate from lifetime XP. All classic modes remain accessible.
- Preview starts Off on a fresh profile; choosing a Flow stage opts into Gentle. Preference changes are saved locally; changing world breaks the streak. Guided round setting changes stop that round. Reduced motion keeps static tier layers and suppresses Flow animation/pulse.
- Level N starts at 100 × (N−1)² XP; progress to the next level is shown as a text XP target. No daily streak, leaderboard, rewards requiring an account, or online dependencies. Local data key beatbox-flow-v1 is included in the confirmed global privacy reset. Legacy saves are retained.

## Evidence

- Shared engine: modules/flow.js, inlined identically into index.html and beat-lab.html. Existing three-file restricted update contract unchanged.
- `node tests/flow.test.cjs`: 1,769 deterministic assertions passed using exact fetched branch contents in a V8 JS runtime, including 750 guided-match parity scenarios, no repeated settlement, storage failure, duplicate events, tempo-aware gaps, pause/resume, reset, all 35 world-tier draw traces, reduced-motion static equivalents, both inline copies and size budget.
- Existing `tests/app-behaviour.test.mjs`: 114/114 passed using an equivalent deterministic V8 sandbox adapter; `tools/test-playground.cjs`: 78/78 passed using exact branch content and its existing simulated DOM/AudioContext. No native browser or physical device result is implied by these checks.
- New `node tests/browser-flow.cjs`: CI gate for real Chromium and Firefox, actual in-game art decode, 35 captured world-tier states, keyboard/pad/Free Play inputs, shared XP, inactivity and scoped deletion. Native results must be checked separately.
- Existing art: see WORLD-ART.md for original 800×450 WebP provenance and blob manifest. Procedural accents are original, bounded Canvas2D layers, not additional externally downloaded artwork.

## Remaining acceptance and limitations

- 201–204, 206–208, 210–220: implemented substantially in Free Play and Playground; keep open until integrated browser/visual and relevant physical acceptance is verified. Tutor does not yet participate; Jam remains subject to its existing mic suppression/count-in rules. False acoustic positives cannot be proven absent from software simulation (205). Tier HUD and level target exist; a separate lifetime level bar and more distinctive milestone celebration still need polish (207–208). Some requested detailed scenery effects (e.g. animated animals) are not present; initial overlays are procedural accents, not a completed bespoke art suite (211–217).
- 209: cosmetic unlocking/equipping is not implemented by this preview.
- 219: no full luminance/flash analysis has been performed. The new effects are low-alpha, bounded and reduced-motion aware; this is not a WCAG compliance claim. Existing sensory-safety work remains mandatory.
- 220–222: guided rests and explicit halt handled; additional disconnect/pause/mic/upgrade/rollback/import/export and mobile checks are required. Browser suite intentionally denies live mic, so it does not establish real-kit detection.
- 223: C260 baseline/candidate benchmark, 60-minute soak and physical kit test require device owner. 224: manual screenshot review, owner acceptance, approved stable publication and actual installed-version verification remain mandatory.
- Do not enable or publish this preview in stable until the required release gates pass. Stable sequence 29 was unchanged when this work began. No OS, privileged updater, installer or stable manifest modifications.

