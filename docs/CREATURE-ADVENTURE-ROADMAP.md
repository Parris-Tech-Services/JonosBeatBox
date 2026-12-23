# Creature Quest adventure roadmap — 24 December 2026

Independent original game, using attributed Tuxemon assets, not Pokémon branding. Current main includes 40 forms, 15 families, five habitats, dedicated arena, shared Flow XP, eight-beat practice and arcade modes; stable sequence 36 is behind main. See CREATURE-EXPANSION.md and MASTER-BACKLOG.md. This priority overlay maps to existing tasks, without claiming completion.

1. **Creature-specific rhythm encounters (241, 229, 231).** Give each family a distinct beat/rest motif, use one accepted input path, guided timing, positive retry, no XP for rests or count-in. Start with companion patterns inside Creature Quest; then wild encounters, deterministic discovery/friendship, and saved completion without double-awarding XP. Test rests, early/late/extra input, duplicate hits, cancellation, reload, keyboard/pads and acoustic input.
2. **Adaptive difficulty (89, 203).** Optional beginner/intermediate/advanced tempo, pattern length and timing windows; adapt slowly, allow fixed difficulty; separate hardware errors from ability.
3. **Musical bosses (241, 95).** Reuse Boss Groove, multipart call-and-response with safe retry and no lost progress.
4. **Creature musical abilities (231, 241).** Steady beat, syncopation, fills, quiet dynamics and memory; avoid requiring unverified drum-family recognition.
5. **Evolution ceremonies (231, 239).** Skill milestones, accessible static alternative, older forms selectable, no extra XP writes.
6. **Rhythm world exploration (234–238).** Connect five habitats and existing adventure missions; visible route and discovery requirements.
7. **Focused practice (89, 247).** Repeat short sections at slower tempos; original rudiments, rest patterns, count-in and timing feedback.
8. **Companion care (239).** Optional musical interaction and positive feedback; no neglect, time pressure or punishment.
9. **Cooperative play (241).** Local alternating call-and-response; shared goals, no online identity, no required second device.
10. **More creatures (226, 245).** Audit remaining 114 candidate forms individually, credit exact sources/licences, preserve performance and coherent family chains.

Design references: Taiko no Tatsujin: Rhythmic Adventure Pack (rhythm RPG encounters); Patapon (rhythmic commands); Rhythm Doctor (accessible one-input patterns); Rock Band practice (slower sections). Inspiration only; no third-party game code, sound or copyrighted character art copied. Proposed timings and difficulty need validation.

Release gate for every milestone: deterministic tests, real Chromium/Firefox, reduced motion, no network or recording, shared progression/privacy, real kit and low-spec C260 acceptance, release-owner stable publication and actual adoption. A main commit is not a device update.

## Milestone 1 implementation — 24 December 2026

Main commits 4507c1b2 (sensitivity), e7b16c4d (companion rhythms), 446ec67d (wild encounters), 49c019d3 (tests). Select a habitat, choose Meet a wild creature, follow its eight-slot pattern; a clean round befriends that starter and saves the friendship. Learned rhythms are retained locally. Errors and rests grant no XP; accepted intended hits use existing Flow only. Existing evolution XP rules remain. All 16 family/standalone motifs are distinct. [Native acceptance](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/51456674765) and [full regression](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/51456674725) passed. Software milestone 1 implemented; real acoustic testing, low-spec hardware acceptance, stable publication and installed adoption still pending. Next milestone: 2 adaptive difficulty.

## Verified design references

- [Bandai Namco — Taiko no Tatsujin: Rhythmic Adventure Pack](https://www.bandainamcoent.com/games/taiko-no-tatsujin-rhythmic-adventure-pack): rhythm battles and recruitable creatures.
- [Bandai Namco — Patapon 1+2 Replay](https://en.bandainamcoent.eu/patapon/patapon-12-replay): four rhythmic commands, classes, adjustable difficulty and timing.
- [7th Beat Games — Rhythm Doctor](https://7thbe.at/): individual rhythmic patterns and simple input.
- [Harmonix — Rock Band 4 practice mode](https://www.harmonixmusic.com/blog/practice-makes-perfect-practice-mode-comes-to-rock-band-4): selected sections and adjustable speed.

## Free Play Creature Quest — 24 December 2026

Owner requested a Creature Quest effect directly in Free Play. The dedicated transport button and Effect selector use the same 40-creature collection, mission/XP/friendship discovery gates, selected companion and evolution as the adventure. Playing accepted hits uses the existing single Flow XP path (5 XP per accepted hit; simulated demo earns none). Entering the mode enables Gentle Flow if it is off; exiting restores the selected normal effect and switches Flow off. A compact, locally embedded 64×64 front crop for each of the 40 original sprites is pixel-exact to the source art; no extra runtime network requests, files or update assets. Attribution remains in the companion panel and full Creature Quest credits. Reduced motion uses a static sprite, other modes and saves remain available. Main app commit 9df4a9fe; full regression 51461496334 successful; existing Creature Quest and sensitivity acceptance runs passed. Final feature-specific browser and immutable release gates recorded separately before publication. Real acoustic and physical adoption are not verified here.

Published **stable sequence 38** (manifest cf985f94; immutable source 6d0d2a675861249d5a21f0036c5acf1d5fcf994e). [Free Play acceptance](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/51461655909) completed with 20 Chromium + 20 Firefox checks and all 40 pixel-exact sprites; [immutable payload verification](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/51461704411) completed successfully. Main manifest readback verified. Actual laptop adoption and acoustic response still need on-device confirmation; no OS changes.
