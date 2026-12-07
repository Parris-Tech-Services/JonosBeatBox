# Fun, UX and game feel — what the research says, and what we built

**Why this exists.** The app was accurate-ish but not *fun*. Rather than guess at "juice", this
records the principles actually consulted, the decision each one drove, and how each decision is
tested.

## Sources consulted

| Source | Principle taken |
| --- | --- |
| [Game feel](https://en.wikipedia.org/wiki/Game_feel) (Wikipedia, summarising Steve Swink, *Game Feel*, 2008) | Interacting must feel satisfying even with plot, points and art removed. Response should be immediate. **Polish** = animation, visual effects, sound, cinematic and tactile effects; particle effects, screen shake and squash-and-stretch are what make an action feel physical |
| Flow theory and the MDA framework (cited in the same article) | Match challenge to ability; MDA lists **sensation** ("game as sense-pleasure") as a first-class aesthetic |

The single most useful sentence for a drum toy: *"responsive control is an important aspect of game
feel"* — a noticeable delay makes it feel sluggish. That is why the hit window and the analysis
cadence matter more than any visual.

## Decisions, and what drove each

| Decision | Principle | Why it matters here |
| --- | --- | --- |
| Hit window 95 ms → **45 ms** | Responsiveness; input latency | 16th notes at 160 BPM are 94 ms apart — the old window discarded the drummer's own fast playing |
| Lite mode at **native resolution** | Response clarity | A soft, upscaled image reads as "broken" before anything else is judged |
| **Particles on every hit** | Polish / visual effects ("particle effects… enhance the inherent connection") | Confirms the hit physically; costs almost nothing |
| **Zone-coloured screen edge flash** | Visual effects + feedback | Tells him *which* drum registered, not just that something did |
| **Combo counter, quietly reset** | Competence without punishment | Rewards flow; a pause simply starts again, with no "you failed" text |
| **Celebration at 10/20/30/50/100** | Sense-pleasure; achievable milestones | Frequent, cheap, delightful; no leaderboards, no streak pressure |
| **Personal best stored on the device** | Progress that belongs to him | Survives restarts; nothing leaves the machine |
| **`prefers-reduced-motion` disables particles** | Accessibility | A drum kit plus flashing is the highest photosensitivity risk in this project |

Deliberately **not** built: failure states, timers that punish, streak-loss messaging, online
leaderboards, or audio feedback that would loop back through the microphone.

## Playtest

**Honestly labelled: a simulated playtest, not a child playtest.**

The harness drives the real page script in a stubbed DOM and asserts behaviour:

- 5 continuous hits build a combo of 5; a 3-second pause resets it to 1 *without* penalty text
- the hit counter keeps accumulating across a combo reset
- broad-band energy classifies kick / snare / hats, and **silence classifies as nothing** (no false zones)
- a hit spawns particles; with reduced motion enabled, it spawns none
- a 10-hit combo triggers a celebration
- a personal best of 7 is written to storage and **restored on relaunch**

Result: **22/22 passing** (`node tests/app-behaviour.test.mjs`).

What this cannot tell us: whether a ten-year-old finds it fun, whether the zone colours are
distinguishable on the C260's actual panel, or whether particle load costs frames on a J1800.
Those need the machine and a person, and are recorded as open tasks rather than claimed.

## Cautions for the hardware they will meet

- Particles are capped at 360 alive at once, and are skipped entirely in reduced-motion mode.
- The screen-edge flash is a *border*, not a full-screen strobe, keeping flash area small.
- Zone detection is labelled approximate in the UI, because one microphone cannot truly separate a
  kick from a floor tom.

## References

- <https://en.wikipedia.org/wiki/Game_feel>
- <https://en.wikipedia.org/wiki/Flow_(psychology)>
- <https://en.wikipedia.org/wiki/MDA_framework>
