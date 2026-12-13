# BeatBox design quality standard and acceptance checklist

Owner-requested whole-app audit, 13 December 2026. The canonical work queue is MASTER-BACKLOG.md tasks 174–200; this document defines their design contract, not another parallel task queue. Existing task IDs remain unchanged; refinements do not mean a second implementation is required. All new tasks are open until evidenced.

## Baseline and gap

Published stable sequence 5 is v1.0.4 (source 3e715551940c6a9ab0c7645ecca88a482c6ba1e2). It addresses startup false hits and includes the sound desk and 30 lessons. The owner photo of v1.0.3 shows Free Play with dense toolbars, small labels and little visual identity. No private photo is committed. Current inspected main blobs: index 13fd524f02784e1f1c96360d00124ea25549caa8, tutor 4dea306210b6a9f10d0f694d332037839be7d789, lab 3d6c9699552ef65a98d5b6b291bf4035952b1311. Playground has a stronger card-based layout and themed stage; Free Play still has competing header actions and an effect strip. Source inspection is not a fresh visual rendering, accessibility certification, child test or performance measurement.

| Principle | Current assessment | Acceptance tasks |
|---|---|---|
| Hierarchy, scale and focal point | Partial; startup has competing controls | 176–178,185–189 |
| Colour harmony and contrast | Shared palette partly used; contrast not established | 175,180,194 |
| Typography | Inconsistent small labels | 175,181,194 |
| Spacing, alignment, balance, Gestalt grouping | Dense Free Play; grouping varies | 178,182,190 |
| Cohesion, consistency, recognisable controls | Partial across studios | 175,179,183,190–192 |
| Character and purposeful detail | Playground improved; startup underdeveloped | 177,183–189,197 |
| Motion, performance and responsiveness | Effects exist; full safety/performance gate pending | 184,193,198 |
| Accessibility and clarity | Partial, no whole-app verification | 194–196 |
| Child-friendly first use and emotional experience | Not validated with child; no coercive mechanics | 177,186,188,196–197 |
| Real visual acceptance | Prior tests insufficient for whole-app claim | 174,195,199–200 |

## Art direction

A premium offline musical arcade rather than a generic dashboard. Midnight navy surfaces, turquoise primary actions, violet secondary accents, warm gold rewards; meaningful lighting in performance areas, restrained interface elsewhere. Familiar brand, original illustrated activity cards and a large stage. Use local system fonts and inline/vector assets; no CDN or remote media. Consistent typography, spacing and semantic tokens; common navigation, settings and transport. Keep child-facing play simple; professional mixing and diagnostic controls remain accessible but not the default. The numerical sizes/targets below are project choices, not all requirements of the cited guidelines.

### Proposed starting tokens (verify contrast and readability)
- Dark page #080d18, panel #111b2c, raised #1e2c43, text #f1f5ff, secondary #b4c4d9, accent #63ead1, violet #b6a0ff. Light page #eaf0f8, panel #ffffff, text #142238, secondary #50627a, accent #006b60, violet #6541b5. Semantic warning/error/success roles must be tested separately; no colour-only states.
- 4/8/12/16/24/32px spacing, limited radii, one local system font family; 16px body/controls starting point, 14px secondary, 24–32px headings; larger for distance. Child-facing primary targets aim ≥44×44 CSS px. No fixed clipping; zoom and native screen checks.
- One main action and a clear visual focal point. Controls show normal, focus, selected, busy, disabled, error and success when relevant; labels and state persist across navigation.
- Use motion for feedback, not distraction. Avoid flashes; respect system and user reduced motion, use static alternatives. Use performance evidence before adding expensive effects.

## Execution and coordination

Codex Mac leads visual/gameplay software, real browser screenshots and accessibility. DeepSeek owns C260, sound desk/PR #7 reconciliation, update infrastructure, physical performance and stable publication. Claim exact files/task IDs under AGENTS.md; communicate overlap before edits. Preserve current functionality, mic safety, 30 lessons, all arcade/band/adventure modes, creative progress, sound desk, local version manager and rollback. Keep current three-page allowlist unless reviewed migration. No arbitrary remote requests, personal data, copyrighted bundled tracks, paid services or new privileged actions. Do not blindly merge old PRs; reconcile the current main before editing.

Implement in waves: baseline + shared tokens + home/Free Play first (174–182), activity and settings flows next (183–192), accessibility/motion/responsive and failure tests throughout (193–197), real browser/device performance and release evidence (198–200). Priority P0 means core gift-ready quality, not permission to bypass existing safety gates. P1 work must be assessed and exceptions recorded at release.

## Proof of completion

For each task record source/commit, affected page, before/after screenshots where visual, test command/results, explicit limitations and owner. Review a fixed matrix of desktop native and compact viewports, light/dark/high contrast, keyboard, reduced motion, actual idle and deterministic simulated hits, real microphone where authorised. Record actual metrics and user feedback rather than invented scores. Do not mark tasks complete from code existence, mocks, CSS changes or passing syntax alone. Owner's visual judgement is an additional gate, not a substitute for functional and accessibility verification. No actual child-user testing claim without consent/evidence. Existing release gate still applies.

## Numbered design backlog

174. [ ] [P0] **Baseline and design review.** Capture actual Free Play, Tutor, Playground, all four Playground activities, Sound Desk and Settings before changes; record source SHA, viewport, theme and state. Audit screenshots against every principle in DESIGN-QUALITY.md; document specific defects, not generic aesthetics. (Design acceptance refinement of tasks 36,83,120; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

175. [ ] [P0] **Single shared visual system.** Define reusable semantic colour, type, spacing, radius, elevation, icon and state tokens across all three shipped HTML pages; preserve offline inlining. Compare computed styles and shared theme persistence, including dark/light/high contrast. (Design acceptance refinement of tasks 36,105; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

176. [ ] [P0] **Purposeful visual hierarchy.** One main action per screen; make stage or active gameplay dominant, place key status beside it, downplay diagnostics. Test initial view without scrolling on native display; reviewer identifies primary action without explanation. (Design acceptance refinement of tasks 102–104; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

177. [ ] [P0] **Beautiful startup/home screen.** Build a stage-led welcome with large original illustrated Play, Practice, Create, Arcade, Jam and Adventure choices, a clear quick-start action and settings/help. Every card opens working content; no modal tutorial prerequisite or extra server routes. (Design acceptance refinement of tasks 43,102; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

178. [ ] [P0] **Free Play transformation.** Replace toolbar-heavy initial view with a large framed live stage, clear Start/Stop, current effect and mic status. Group 11+ effects into intuitive categories with local previews; move advanced adjustments into accessible Settings. Preserve every existing mode and control. (Design acceptance refinement of tasks 76–82,102–104,171; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

179. [ ] [P0] **Navigation and transport consistency.** Use identical labelled Home/Back, activity navigation, Settings, Help and Start/Stop conventions; show current activity and restore focus on return. Test route changes, unsaved creative state and no duplicate running audio/mic sessions. (Design acceptance refinement of tasks 98,102,108; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

180. [ ] [P0] **Colour harmony and semantic roles.** Use restrained midnight blue, turquoise and violet with warm reward accents, not competing rainbow chrome; reserve functional colour for action/status and let stage art vary. Verify normal, hover, focus, disabled, selected, error and light/dark/high-contrast pairs. (Design acceptance refinement of tasks 36,79,83,105–106; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

181. [ ] [P0] **Typography and distance readability.** Use one offline system font family, limited type scale, clear headings and tabular timing/level numbers. Start at 16px body/control text, 14px secondary and 24–32px titles; increase where native-distance tests demand it. No critical instructions in tiny text. (Design acceptance refinement of tasks 36,83,103; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

182. [ ] [P0] **Spacing, alignment and grouping.** Use consistent 4/8/12/16/24/32px spacing tokens and alignment grid; group related controls, reduce competing borders, allow whitespace. No clipped controls or unexplained empty dead space; inspect native and small viewports. (Design acceptance refinement of tasks 36,103–104; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

183. [ ] [P1] **Original visual identity.** Create coherent locally drawn drum icon, original activity illustrations, distinctive stage scenery and recognisable labelled icons with consistent stroke weight; avoid generic UI clutter, licensed artwork or web fonts. Tie branding across existing pages and About. (Design acceptance refinement of tasks 36,40,49; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

184. [ ] [P1] **Neon stage artistry.** Refine perspective, depth, drum shapes, skin highlights, stage lights, idle ambience and impact decay; give low/mid/high distinct shape and motion. Clearly label family estimates; no claim of exact individual drums; no aggressive flash. (Design acceptance refinement of tasks 76–82,171; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

185. [ ] [P1] **Practice screen design.** Make scrolling notes/lanes, beat marker and next instruction primary; group 30 lessons by level with searchable or grouped selector, simple transport, optional coach/timing/Wait Mode. Preserve original lessons, metronome, tap tempo and practice controls. (Design acceptance refinement of tasks 86–90,92,100; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

186. [ ] [P1] **Arcade design and feedback.** Give all five games coherent ready/listen/count-in/play/results states, large cue lanes, restrained feedback, early/late/missed text and retry/next. Avoid colour-only cues, punitive scores and manipulative streaks; verify each game end-to-end. (Design acceptance refinement of tasks 89,93,95,101,106; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

187. [ ] [P1] **Jam Along design.** Show band identity and four arrangement sections with clear count-in, active section, tempo and instrument mute/solo state. Stage is primary, advanced mix controls secondary. Preserve all five styles, four modes, original offline audio and guide suppression. (Design acceptance refinement of tasks 86–93,104; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

188. [ ] [P1] **Adventure and progress design.** Give five worlds distinct original visual character; show 15 missions, progress, clear unlock reasons and optional cosmetic rewards. Keep free play accessible, no pressure, no network; verify persisted achievements and reset scope. (Design acceptance refinement of tasks 95,101; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

189. [ ] [P1] **Beat Creator design.** Retain the 4×16 sequencer and original playback, improve visual beat grouping, selected/accent/current states, clear transport and accessible keyboard/touch pad labels. Preserve import/export, undo and saved grooves. (Design acceptance refinement of tasks 91–92,98–99; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

190. [ ] [P0] **Settings information architecture.** Organise Appearance, Sound, Accessibility, Software updates, Help/About; show advanced sound desk as a deliberate separate destination. Preserve all settings and defaults, keyboard access, local privacy and recovery; no placeholder actions. (Design acceptance refinement of tasks 104,109,172–173; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

191. [ ] [P1] **Professional sound desk polish.** Use a consistent channel-strip grid, labelled input/output routing, legible meters/scales, faders, mute/solo, clipping indication and device hotplug states. Preserve real underlying controls; distinguish digital dBFS/estimates from calibrated SPL, do not claim whole-OS control without verification. (Design acceptance refinement of tasks 65,66–75,85; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

192. [ ] [P0] **Update and version UX.** Show actual semantic version and release sequence, checking/download/current/offline/error/pinned states, last successful check, confirmed reload and safe retained-version selection. Test desktop fallback when older releases lack picker; preserve anti-downgrade floor and restricted updater. (Design acceptance refinement of tasks 49,172–173; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

193. [ ] [P0] **Motion and sensory safety.** Animation must communicate a beat, cue, progress or transition; avoid perpetual unnecessary movement, full-screen flashes or abrupt luminance changes. Respect OS and local reduced motion on every page; verify static equivalents and WCAG flash criteria. (Design acceptance refinement of tasks 78,82,105; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

194. [ ] [P0] **Accessibility and interaction states.** Meet WCAG 2.2 AA relevant contrast targets (4.5:1 normal text, 3:1 large text and required non-text controls), visible focus, labels, keyboard/escape and no colour-only feedback; aim ≥44×44 CSS px for child-facing primary controls. Test screen-reader status without announcing each hit. (Design acceptance refinement of tasks 83,103,105–109,121; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

195. [ ] [P0] **Responsive layout and scaling.** Test actual Lenovo native resolution, 1366×768, 1280×720, 390×844 and 200% browser zoom; verify no document horizontal overflow except purposeful sequencer/desk subregions, no inaccessible clipped controls, safe scrolling and restored fullscreen. (Design acceptance refinement of tasks 103,108,120; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

196. [ ] [P0] **First-run and failure experience.** Quick start without manual, optional short guided first beat, clear permission/calibration, listening, paused, disconnected, offline and unavailable states; always offer pads or keyboard fallback. Measure time to first playable feedback; target ≤10s after permission, not a guaranteed startup time. (Design acceptance refinement of tasks 25–29,100,109,122; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

197. [ ] [P1] **Microcopy and emotional design.** Use short encouraging verbs, consistent labels, constructive corrections and simple instructions. Rewards celebrate playing and creativity rather than performance pressure; no accounts, ads or recording. Provide adult help without cluttering child-facing UI. (Design acceptance refinement of tasks 95–96,100–101,109; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

198. [ ] [P0] **Performance-aware visual quality.** Measure candidate against current baseline using same device/settings/input and repeatable duration; report median/p95 frame interval, CPU/memory and dropped/late audio events. Keep lightweight Canvas2D and bounded effects; target smooth ≥25fps on C260 where baseline permits, no >10% regression without explicit review. Do not invent benchmark results. (Design acceptance refinement of tasks 53–65,156,164–168; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

199. [ ] [P0] **Real-browser visual regression.** Run native Chromium and Firefox with deterministic synthetic inputs, fixed viewport/theme/state and offline network trace; capture before/after idle, hit, practice, arcade, jam, adventure, creator, desk, settings and version states. Review screenshots manually, preserve actual test results and distinguish skipped tests. (Design acceptance refinement of tasks 119–122,170; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

200. [ ] [P0] **Owner visual acceptance and release.** Provide a concise screenshot contact sheet and per-principle checklist mapped to exact commit; obtain owner design acceptance before claiming whole-app redesign complete. Release owner runs existing regressions, verifies actual installed version/hashes and native display; keep previous stable available. No claim of beauty from passing syntax tests alone. (Design acceptance refinement of tasks 127,130,139–140,172–173; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

## Research sources (adapted to this web-based offline game)

- Apple Human Interface Guidelines, design principles and layout: https://developer.apple.com/design/human-interface-guidelines/design-principles/ ; https://developer.apple.com/design/human-interface-guidelines/layout
- Nielsen Norman Group, visual design principles (scale, hierarchy, balance, contrast, Gestalt) and typography/grid/palette: https://www.nngroup.com/articles/principles-visual-design/ ; https://www.nngroup.com/articles/why-does-design-look-good/
- Google Material Design 3 theming and semantic colour/type roles: https://developer.android.com/codelabs/m3-design-theming
- Google Building for Kids, familiar navigation, simple interaction and supportive feedback: https://developers.google.com/building-for-kids/designing-engaging-apps
- Xbox Accessibility Guidelines (text, contrast, navigation and motion): https://learn.microsoft.com/en-us/xbox/accessibility/guidelines
- W3C WCAG 2.2, relevant AA criteria and flash safety: https://www.w3.org/TR/WCAG22/
- Playwright visual comparisons: https://playwright.dev/docs/test-snapshots

These sources support the principles; BeatBox-specific visual choices, targets and acceptance conditions are proposed engineering decisions, not claims of compliance or endorsements.
