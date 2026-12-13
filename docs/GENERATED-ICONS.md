# Generated BeatBox artwork — original visual identity (task 183)

Owner-requested AI-generated artwork, 13 December 2026. Nine coordinated, transparent neon drum-themed illustrations: app, Free Play, Practice, Create, Arcade, Jam Along, Adventure, Settings and Help. Midnight navy, turquoise and violet establish the family; only the Arcade reward uses a strong gold accent.

- [Optimised app assets](../assets/generated-icons): nine 256×256 WebP files, total 196,564 bytes, generated locally with Pillow Lanczos resizing and WebP quality 86/method 6.
- [Original artwork](../assets/generated-icons/originals): nine unmodified 1254×1254 PNGs, total 16,030,349 bytes. Preserve as source art, not runtime assets.
- Commits `42ce490` (WebP) and `ea2533d` (PNG). All 18 Git blobs matched the locally computed hashes and were verified in the main tree. All nine resized WebP files decoded at the expected dimensions. Images are AI-generated for this project, not downloaded third-party icons.

## Application integration

Use the optimised WebP illustrations for substantial home and activity cards, ideally displayed at 64–112 CSS px or larger. Do not put detailed art on tiny transport controls; keep existing clear line icons and text labels for Start/Stop, mute, Back and other functional controls. Use identical padding and optical alignment, no per-icon animations, and maintain focus rings and contrast in both themes. Decorative images in already-labelled controls use empty alt text. Keep the existing simple SVG available for tiny desktop shortcuts.

The current application-only updater allows three HTML pages. To retain offline operation without changing the deployment trust boundary, embed only the necessary optimised images as data:image/webp;base64 URLs in the self-contained pages (the existing image CSP permits data:). Do not use GitHub raw URLs or require network access at runtime. Do not inline or install the 16 MB original set; keep the runtime pages comfortably within the publisher/updater byte caps. Coordinate application claims before modifying pages, and verify on the actual native display, both themes, offline network trace and release size. The generated asset set does not itself modify the app, stable manifest, installer or Lenovo. Task 183 remains partial until application integration, further activity artwork and visual acceptance are done.

## Integration progress — 13 December 2026

**Merged on main:** [Drum Studio](../drum-tutor.html) (5163b98) and [Playground](../beat-lab.html) (e336a9c) now display the generated brand, studio and activity illustrations, including all five Playground cards. The Studio hero changes illustration between Practice and Create using the existing pressed state. No gameplay JavaScript, IDs, links or button attributes changed. The embedded WebP assets require no new server route, CDN, runtime dependency or release allowlist entry. Existing text labels remain; decorative images have empty alt text.

The reusable [integration tool](../tools/integrate-generated-icons.cjs) (f750255) transforms the three current pages and verifies image identity, count, HTML size, idempotence and unchanged scripts/IDs/links/buttons. It requires explicit page arguments to avoid writing pages claimed by another agent.

**Evidence:** 14 structural checks on Drum Studio, 15 on Playground; exact committed content readback verified. Current static runtime audit returned zero findings on both integrated pages. Local Chromium 144.0.7559.96 decoded all nine exact WebP assets at 256×256 in an offline, CSP-restricted image fixture with zero HTTP(S) requests and zero page errors; local image Git blob hashes match the repository. This is not a full browser run of the integrated application. Direct GitHub checkout and raw source download were unavailable in the test container.

**Free Play remains pending:** another active claim (task 156, app:index) owns the page for audio analysis changes. The transformer passed 16 structural checks against the then-current Free Play source, but has not written that page. When the active owner has released or explicitly handed over the claim, claim app:index and rerun against the latest main:

```sh
node tools/integrate-generated-icons.cjs index.html
node tools/audit-runtime.cjs
```

Then run native Chromium and Firefox application smoke tests across all three pages at native Lenovo resolution and smaller viewports, in both themes, checking icon decoding, card fit, keyboard focus, actual activity navigation, audio operation and zero unexpected external requests. Check the installed version separately from main; do not publish stable until the designated release owner verifies the integrated candidate. Keep original images out of runtime packaging. The existing desktop icon and installer remain untouched under physical owner reservations. Task 183 is partial.

## Browser acceptance gate — follow-up

Commit `0d7d43c`: [test-generated-icons-browser.py](../tools/test-generated-icons-browser.py) adds an isolated, three-page HTTP test with restrictive CSP, read-only update route allowlist, exact image byte and decoded dimension checks, decorative accessibility attributes, card clipping checks, keyboard selection and screenshots across 1600×900 (provisional C260 native), 1366×768, 1280×720 and 390×844, both themes. It records browser version and actual source SHA-256. Full suite is 24 page/viewport/theme combinations plus Playground activity captures.

**Verified here:** native Python compilation; actual Chromium image-decoding and exact-byte checks passed on three synthetic fixtures (9, 7 and 8 image instances), using the real nine generated artwork files. The committed test blob cb84d6e574a4c65b9a68a6f1b2c993c17bb52090 exactly matches the tested script. The full fixture HTTP run stopped at browser navigation with ERR_BLOCKED_BY_ADMINISTRATOR; no full-app browser pass is claimed. GitHub checkout also remains unavailable here. Firefox is not installed. Do not substitute synthetic fixture results for release acceptance.

Run from a full reviewed checkout on a permitted local machine:

```sh
# Before Free Play is integrated:
python3 tools/test-generated-icons-browser.py --engine chromium --pages drum-tutor.html beat-lab.html
# After the active Free Play claim is handed over and integration completed:
python3 tools/test-generated-icons-browser.py --engine chromium
python3 tools/test-generated-icons-browser.py --engine firefox
```

Requires Python Playwright and installed supported browsers. Review generated screenshots manually; the automated checks do not prove aesthetic quality or full WCAG compliance. No stable manifest or physical installation changed by this follow-up.

**Stable publication confirmed:** sequence 14 (v1.0.13), immutable source `d710f1eca5a9eed439e627e2ea3c51a84b2c6a70`, contains all seven Studio and eight Playground image instances; its index still contains none. This release was published by the separate release owner, not by the artwork QA task. Device adoption is not independently confirmed. Both art-bearing HTML assets are below the 2 MiB per-file limit.

## Home artwork integrated

Commit `81c1db97194260d24511ed4855f673896117a850` completes the Free Play icon integration on main, including Settings and Help. All nine optimized icons are embedded, and all three pages now contain the artwork (24 total instances). Home: 16 artwork checks, 10 grouped-settings checks and 3 CSS checks passed; all four original JavaScript blocks unchanged. Full visual/browser and device acceptance remain open; no new stable publication by this batch.
