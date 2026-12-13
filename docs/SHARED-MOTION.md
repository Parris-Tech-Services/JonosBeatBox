# Shared reduced-motion preference — P0 task 193

13 December 2026. Commit 2d833d3ff25bd5bd141bd1826de8ce44aa693af2 integrates the shared preference in all three application pages. Existing system reduced motion is a minimum, never overridden by an app switch. Users can request calmer visuals even when the operating system does not. Preference persists locally under beatbox-motion-v1 and reacts to OS and storage changes. That key is explicitly included in the app's confirmed data reset; no external requests or services.

Free Play replaces continuous Canvas effects, crossfades, decorative bursts and flashes with a calm text-based view while keeping the hit counter, tempo, microphone and rhythm scoring operational. Drum Studio uses quarter-beat stepped notation movement and suppresses decorative microphone pulses. Playground uses its existing reduced stage renderer, with the same persistent effective preference. CSS transitions and animations respect both local and OS preferences. These changes are not a certification of WCAG flash compliance.

## Verification

- Reproducible transformer 340bc47, [integrate-shared-motion.cjs](../tools/integrate-shared-motion.cjs): 11/11 deterministic preference fixtures, 12 structural checks (three pages), scripts compile, original script count and unique IDs retained.
- Actual-source musical regressions: 42/42 Tutor and 297/297 musical polish passed in deterministic JS runtime. Static runtime audit zero findings on all three transformed pages.
- Exact committed page blobs: index 753d733eae866c07a7fe2145481f4955320f05d4; tutor dfcbba929fd9a712650392896ca1f394feef2d37; lab 81ece673f6ce69ffa6143c6b0aa26e63d746bf29. Readback confirmed.
- Native Chromium 144.0.7559.96 ran a reconstructed in-memory checkbox fixture of the shared function: actual click, live OS media query changes, disabled override while OS requests reduction, retained local choice, and removal of the local choice all passed. This used mock storage and synthetic markup, not the complete app.
- [Browser test tool](../tools/test-shared-motion-browser.py) commit fb21fae includes the corresponding fixture and a full-app route-fulfilled test against exact local checkout. Full-app mode has not run here. Run both engines with --app. Existing tests/browser-privacy.cjs should be extended to seed and erase the new key when the shared test owner releases the claim.

Remaining: real current full-app browser and physical sensory acceptance, all-mode flash analysis, visual review and stable release gate. Prior browser-access tests for keyboard, forced colours and OS reduced motion are useful historical evidence but are not tests of this exact new commit. Task 193 remains partial.
