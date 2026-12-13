# Adventure world navigation repair

User reported 13 December 2026: Adventure > Rhythm Forest > Play Warm up opens Rhythm Arcade without indicating the selected world. Root cause confirmed in stable sequence 30 (aa36e5c): show("arcade") sets generic heading, and startArcade selects mission world only when Flow intensity is not off. The stage entry button's generic label is repeated on all five cards.

## Candidate behaviour
- World cards retain three guided missions; an explicit "Explore [world name] · Free play" button opens each world regardless of locked missions.
- Mission and free-play headings display the world name, Adventure world number and mission name/number or free-drumming description. Adventure remains the selected activity. Stage has matching name and accessible label.
- "Back to five worlds" is available before audio starts, during the session, after Stop and after results, for both guided and free-play entry.
- World/stage selectors are locked during a world visit; mission game/level are locked so selecting another game cannot accidentally alter the mission. Stop/restart/retry retain the mission. Ordinary Arcade restores the normal heading and controls.
- A mission entered while Flow is off shows the selected static world background without enabling streak effects or awarding Flow XP. Free-play world entry keeps the existing explicit Gentle opt-in. No scoring, microphone or stable update changes.
 
## Apply and verify
The active Creature Quest development session owns beat-lab.html. Do not write that page without an explicit handover. This patch is standalone; run from the latest checkout:
```sh
node tests/world-navigation.test.cjs
node tools/integrate-world-navigation.cjs beat-lab.html
node tests/world-navigation.test.cjs
```
The transform fails closed if the source anchors changed. Stable 30 candidate passed 92 actual inline-source deterministic app checks (78 pre-existing, 14 additional world routes/context/stop/restart tests). Updated transform also compiles and is idempotent against current main including Creature Quest diagnostic export. Native browser tests and actual visual/world artwork confirmation still required, particularly all 15 guided missions, Flow-off static background, retry/results, compact viewport, accessibility and C260. Do not publish to stable without integrated release approval. No installed-device change claimed.

