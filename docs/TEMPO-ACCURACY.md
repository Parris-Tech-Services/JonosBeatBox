# Tempo estimation — task 158

13 December 2026. Implemented independent offline tempo estimator (a0bd02e), deterministic suite (6e89914), and Free Play candidate generator (151f33e), all on main. The app:index resource is owned by another agent; no concurrent index edits or release publication were attempted.

## Why change
Existing Free Play folds individual hit intervals into 60–180 BPM and takes their median. This can be misleading when hits subdivide a beat, a beat is missed, or the player stops. Single room microphone onsets cannot uniquely identify meter, musical tempo, or drum identity. Do not treat hit count as ground-truth strike accuracy.

## Implementation
- Bounded last 16 valid inter-hit gaps; compare candidate pulses 60–180 BPM against subdivision and missed-beat grid with robust fit, penalty and minimum support. Reject insufficient/irregular data; debounce short gaps for tempo only, preserve normal hit counting.
- Explicit half/double pulse alternatives where supported. Practice reference is used only to resolve a compatible octave interpretation, not fabricate tempo from the slider. Estimate is distinct from the selected practice target; never move the target to match the player during scored practice.
- Streaming state resets on a pause or user reset, and read(now) returns insufficient after 2 seconds idle. Candidate UI distinguishes last BPM from current pulse estimate; exposes details to diagnostics. Estimates are not confidence-calibrated measurements or a guarantee of true musical BPM.
- Recompute only on new accepted hits or changed practice reference, not every rendered frame. Pure JavaScript, no dependencies, no recording, no network.

## Verified evidence
- 42/42 deterministic module tests passed in JS runtime: eight tempos (60–180), jitter, missed beats, mixed subdivisions, ambiguous half/double interpretation, conflicting practice reference, extra hits, irregular data, bounce, silence, reset and immutable returned state. First attempt failed two tests; stricter octave reference and regularity gates resolved them.
- Generated candidate from index blob 106e648845a53e9ead8da4653da59346639e18c0; both current inline script compilation and 10 targeted integration checks passed. Includes real candidate helper functions with simulated timestamps, measured vs slider distinction, last BPM label, stale diagnostics, reset, compatible and contradictory reference, removed legacy state, preserved other inline scripts, duplicate integration refusal. Exact committed source readback verified. Native browser, full existing regression suite and physical acoustic performance NOT verified here.
- Repeat module suite: node tools/test-tempo-estimator.cjs. Generate candidate: node tools/integrate-tempo-estimator.cjs index.html /tmp/beatbox-tempo.html. Generator refuses existing output and changed anchors. Review diff and rerun full app behaviour tests with BEATBOX_HTML=/tmp/beatbox-tempo.html, browser tests, runtime audit and physical tests before integration. Run current baseline too; do not change timing expectations blindly.
- Integrate only under app:index claim or coordinated handover. Preserve current visual redesign, settings/update panels and all prior changes. Do not republish until release owner verifies. Actual scoring remains against selected practice tempo intentionally; task 158 is partial until live integration and agreed scoring behaviour are verified. Task 163 independently claimed by another agent; no interference with their calibration tests.

## Physical gate
Compare exact same input/volume at 60/90/120/160 BPM, quarter-note and subdivision patterns, quiet room, missed and extra onsets. Report precision/recall and actual BPM error separately, explicitly disclose ambiguity; target <=5 BPM only on known regular pulse. The new estimator cannot correct missing or false microphone onsets by itself. Do not claim current acoustic accuracy or C260 performance from deterministic tests.
