# Flow HUD and player progression — tasks 207, 208, 216

Independent, ready-to-integrate UI component. 573 Flow HUD checks passed in the deterministic V8 runtime. No edits to claimed app pages, scoring engine or stable release.

Inline the exact factory from modules/flow-hud.js, instantiate once, include its exported CSS in the existing inline stylesheet and mount into the existing status area, replacing the preview's simpler HUD. Example:

```js
const HUD = BeatBoxFlowHUDFactory();
const panel = HUD.mount(document.getElementById("flow-hud-host"));
// In existing rendering loop only:
panel.update(flowSnapshot, performance.now(), {active: !document.hidden});
// On view teardown:
panel.destroy();
```

The host supplies its authoritative Flow snapshot (including level, progress, next, milestone, session/lifetime XP, best, paused). No extra scoring, storage, listeners, timers, audio, network or animation. Two accessible progress bars show streak-to-next-tier and XP-to-next-level. Current streak, level, best and both XP totals have visible text, independent of colour. The sole polite live region reports genuine tier/level milestones and the new record at the end of a record-breaking run (the number updates on each hit without announcement spam). Batched threshold crossings announce the highest visible tier once. Existing progress on mount, pause, hidden view and reset does not replay old notices. Off hides the panel. Visual notice expires after 2.4 seconds of host updates.

Use only one HUD per active play view. Do not add a second render loop. Keep controls/notes visible at 1600×900, 1366×768, 1280×720, 390×844 and 200% zoom; host may place the component outside the canvas. Test native browser layout/keyboard/forced colours and owner readability. The current mock DOM checks do not establish full-app accessibility or visual acceptance. Run node tests/flow-hud.test.cjs alongside the integrated app CI. Tasks remain open until full acceptance.

## Native browser evidence

[CI run 49073583726](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49073583726) completed successfully: native Node tests, both standalone overlay browser fixtures and both HUD browser fixtures. Chromium and Firefox passed six viewport widths (including a half-width reflow proxy for 200% zoom, not actual browser zoom), two labelled progress bars, milestone deduplication, keyboard traversal, forced-colours mode and offline operation. Actual integrated page layout, manual visual review and physical C260 acceptance remain open.
