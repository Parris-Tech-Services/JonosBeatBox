# Comparable software — what it teaches us

**Why this document exists.** The 145-item master backlog was written without surveying comparable
software: its Sources section cited only files in this repository. That is a real gap, because
several of our weakest spots are already solved, in the open, by projects designed for exactly the
same problem — a microphone and a canvas in a browser.

This document records what was actually read, separates **verified** from **general knowledge**,
and turns each finding into a backlog task.

## Verified sources (fetched and read)

| Project | What it is | What applies to us |
| --- | --- | --- |
| [aubio](https://aubio.org/manual/latest/py_analysis.html) | Onset, tempo, pitch and note detection library with Python bindings | Analysis runs on a fixed **hop of 512 samples ≈ 11.6 ms** at 44.1 kHz by default — see finding 1 |
| [Butterchurn](https://github.com/jberg/butterchurn) | WebGL implementation of Milkdrop, a browser visualiser | `createVisualizer(audioContext, canvas, {width,height})`, `connectAudio(audioNode)`, `loadPreset(preset, blendSeconds)` |
| [projectM](https://github.com/projectM-visualizer/projectm) | Cross-platform, Milkdrop-compatible visualiser (native, OpenGL) | Proof that a preset-driven visualiser is viable on modest hardware; useful as a fallback if the browser engine disappoints |

### aubio — the analysis cadence point

aubio's `onset`, `tempo`, `pitch` and `notes` classes all default to `buf_size=1024, hop_size=512`.
At 44.1 kHz that is **11.6 ms of audio per analysis step**.

Our app analyses **once per rendered frame**: `if(now-lastFrame<(lite?40:32))return;` in
`index.html`. In lite mode that is **40 ms** — 3.4× coarser than the reference implementation's
default. This is not a stylistic difference; it is the reason hit timing is quantised and the
reason a transient can fall entirely between two samples.

It also confirms the fix direction: decouple analysis from drawing (task 56), target a hop of
≤ 12 ms, and let the renderer consume whatever the analyser has produced.

**Measured, 2026-12-07.** The claim above was checked rather than assumed. Driving the app's own
onset decision over a synthetic 120 BPM click track (`tests/app-behaviour.test.mjs`, test 17):

| Sampling interval | Clicks detected | Worst timing error |
| --- | --- | --- |
| 11.6 ms (aubio's default hop) | 8 of 8 | **10.4 ms** |
| 40 ms (current lite-mode frame rate) | 8 of 8 | **20.0 ms** |
| silence | 0 false onsets | — |

So the detector logic is sound and the sampling cadence halves its accuracy. Fixing the hop is not
a rewrite of the detection algorithm — it is a change to when the algorithm is allowed to run.
That is why task 156 is P0 and task 157 (changing the method) is not.

### Butterchurn — the engine and preset point

Its API is almost exactly our architecture: an `AudioContext`, a canvas, and a microphone
`audioNode`. Specifically:

- `createVisualizer(audioContext, canvas, {width, height})` — size-driven, like our `resize()`
- `connectAudio(audioNode)` — accepts a mic source node, i.e. the same input path we already build
- `loadPreset(preset, blendSeconds)` — **presets cross-fade over a duration**, rather than cutting

Two concrete consequences:

1. **Mode changes should blend, not cut.** A hard switch between visual modes is jarring on a
   drum-driven display; a blend of a second or two is both calmer and trivially implementable.
2. **A preset engine is a realistic option**, and `butterchurn-presets` means variety we could
   never hand-write. The open question is purely cost on Bay Trail — which must be measured, not
   assumed.

## Second sweep — verified sources

| Project | What it is | What applies to us |
| --- | --- | --- |
| [Tone.js](https://github.com/Tonejs/Tone.js) | Web Audio framework with DAW-style features | A **global transport for synchronising and scheduling events** — the correct mechanism for a metronome and beat grid |
| [hydra](https://github.com/hydra-synth/hydra) | WebGL live-coding visuals, modular-synth inspired | Multiple **framebuffers** for mixing/compositing cheap visual richness; explicitly **Chrome/Chromium with WebGL only** — a warning about GPU assumptions |
| [p5.sound](https://github.com/processing/p5.js-sound) | Processing's Web Audio addon | **Archived and deprecated in December 2023** — a caution, not an adoption |

### Tone.js — timing belongs on the audio clock, not the frame clock

Tone.js advertises "a global transport for synchronizing and scheduling events" as a core
feature. That is the industry answer to a problem we currently have: the metronome and the
scoring use `performance.now()` inside `requestAnimationFrame`, so every beat carries frame
jitter (32–40 ms in our own render loop) and drifts further under GC pauses.

Audio events must be **scheduled ahead of time on the audio clock**, not fired from the render
loop. This matters most for the rhythm game: the child hears a click and is scored against a
timestamp derived from a different clock than the one that produced the sound.

### hydra — cheap richness, and an honest warning

hydra composes visuals from multiple framebuffers with chained transforms, producing rich
feedback effects for little code. Worth evaluating as an optional mode.

The more useful signal is its limitation: it "only works on Chrome or Chromium, on machines with
WebGL". Bay Trail is a 2013-era GPU. Any WebGL-dependent design needs a **detected fallback**, not
an assumption.

### p5.sound — the cautionary one

The repository announces that it was sunsetted, archived and deprecated in December 2023, with a
new version built elsewhere. Adopting it would tie a Christmas gift to an abandoned library. The
transferable lesson is a rule: prefer small, vendored, auditable code over heavy dependencies.

## General knowledge (not verified in this review — treat as hypotheses)

These are patterns common to rhythm-training and music-toy apps. I have **not** fetched or
confirmed sources for them, so they carry less weight than the above:

- practice apps usually show a running tempo estimate and let the player set the target from it
- scoring windows are usually user-adjustable (tight/medium/loose) rather than fixed
- most kiosk-style toys auto-cycle their visuals when idle
- calibration against a click track is standard for anything measuring timing

Where these overlap existing tasks (23, 34, 78, 89) the task already covers them; only the
genuinely new items became tasks below.

## New tasks derived from this research

Added to `MASTER-BACKLOG.md` as **156–163**. Note that 156 is the single most important item
here: it is the root cause behind several separate symptoms.

| Task | Item |
| --- | --- |
| 156 | Analysis hop ≤ 12 ms, decoupled from rendering |
| 157 | Selectable onset method, defaulting to spectral flux |
| 158 | Auto tempo from beat tracking, shown and used for scoring |
| 159 | Evaluate Butterchurn as an optional second engine |
| 160 | Blend between modes instead of cutting |
| 161 | Curated preset pack as an optional visual mode |
| 162 | Record analysis parameters in diagnostics |
| 163 | Click-track calibration test asserting onsets within ±12 ms |

From the second sweep:

| Task | Priority | Item |
| --- | --- | --- |
| 164 | **P0** | Metronome and beat grid scheduled on the audio clock with lookahead (Tone.js) |
| 165 | P1 | One clock shared by sound, scoring and visuals |
| 166 | P1 | Fixed buffer/hop overlap-add analysis (1024/512) — implements 156 |
| 167 | P1 | WebGL detection with a Canvas2D fallback (hydra's limitation applied to us) |
| 168 | P2 | Evaluate framebuffer-feedback visuals |
| 169 | P1 | Never depend on archived libraries (p5.sound) |
| 170 | P1 | Zero-network runtime enforced by a test |

## What this does not claim

Reading three projects is not a market survey. The gaps that remain:

- no user testing of any comparable app, and no observation of a child using one
- no evaluation of the Android/iPad drum-practice category, which is where comparable features
  (streaks, calibration, note reading) are actually common
- no hardware comparison for the visualiser cost claim on Bay Trail — only a specification
