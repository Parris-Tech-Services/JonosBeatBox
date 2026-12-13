# BeatBox production artwork — 59-asset tracker

Owner-requested sequence, 13 December 2026. This is an asset-production sublist of master task 183 (not a substitute for visual, gameplay or physical acceptance). **31/59 artwork designs prepared; 39 numbered optimized WebP files in the production-art directory.** None of these new assets are yet integrated into the runtime. Existing Adventure card illustrations are separate.

1. [x] Welcome splash hero — artwork prepared, repository asset only
2. [x] Home / Play-now hero — artwork prepared, repository asset only
3. [x] Full drum kit composition — artwork prepared, repository asset only
4. [x] Kick drum — artwork prepared, repository asset only
5. [x] Snare drum — artwork prepared, repository asset only
6. [x] High tom — artwork prepared, repository asset only
7. [x] Mid tom — artwork prepared, repository asset only
8. [x] Floor tom — artwork prepared, repository asset only
9. [x] Hi-hat — artwork prepared, repository asset only
10. [x] Crash cymbal — artwork prepared, repository asset only
11. [x] Ride cymbal — artwork prepared, repository asset only
12. [x] Rhythm Forest stage background — artwork prepared, repository asset only
13. [x] Neon City stage background — artwork prepared, repository asset only
14. [x] Space Dome stage background — artwork prepared, repository asset only
15. [x] Volcano Stage background — artwork prepared, repository asset only
16. [x] Galaxy Arena background — artwork prepared, repository asset only
17. [x] Echo Me artwork — artwork prepared, repository asset only
18. [x] Lane Match artwork — artwork prepared, repository asset only
19. [x] Beat Memory artwork — artwork prepared, repository asset only
20. [x] Quick Reflex artwork — artwork prepared, repository asset only
21. [x] Boss Groove artwork — artwork prepared, repository asset only
22. [x] Rock band artwork — artwork prepared, repository asset only
23. [x] Funk band artwork — artwork prepared, repository asset only
24. [x] Pop band artwork — artwork prepared, repository asset only
25. [x] Electronic band artwork — artwork prepared, repository asset only
26. [x] March band artwork — artwork prepared, repository asset only
27. [x] Pulse effect tile — artwork prepared, repository asset only
28. [x] Rainbow effect tile — artwork prepared, repository asset only
29. [x] Fire effect tile — artwork prepared, repository asset only
30. [x] Ice effect tile — artwork prepared, repository asset only
31. [x] Neon effect tile — artwork prepared, repository asset only
32. [ ] Strobe effect tile
33. [ ] Galaxy effect tile
34. [ ] Bubbles effect tile
35. [ ] Particles effect tile
36. [ ] Waves effect tile
37. [ ] Aurora effect tile
38. [ ] Matrix effect tile
39. [ ] First Beat badge
40. [ ] Lesson Pro badge
41. [ ] Arcade Hero badge
42. [ ] World Explorer badge
43. [ ] Band Player badge
44. [ ] Beat Creator badge
45. [ ] Sound Engineer badge
46. [ ] Practice Champ badge
47. [ ] BeatBox Master badge
48. [ ] Drum Basics illustration
49. [ ] Beats & Timing illustration
50. [ ] Groove Building illustration
51. [ ] Fills & Transitions illustration
52. [ ] Play a Song illustration
53. [ ] Beat Creator studio background
54. [ ] Drums track icon
55. [ ] Bass track icon
56. [ ] Keys track icon
57. [ ] Guitar track icon
58. [ ] Synth track icon
59. [ ] Sound Engineer console hero artwork

## Integration contract

- All kit overlays use the same 960×640 coordinate system as the optimized master kit. Normal and hit layers share a silhouette. Original full-resolution extracts were locally verified for matching position; optimized WebP is lossy RGB with transparency. Test visual compositing on actual browsers. Do not use independently generated angled product art. Individual pieces are visible-region overlays, not full hidden geometry.
- Welcome image includes decorative baked-in Play artwork; do not treat the painted button as an accessible interactive control. Home art is text-free. Use real labelled controls.
- The originally proposed effect, badge and lesson names above are art direction, not confirmed features; reconcile each with actual app mode IDs and achievement keys before generation or integration. Do not add a strobe effect or unsafe flashing; replace that planned tile with a suitable existing effect. Do not imply unimplemented instruments or achievements exist.
- Runtime remains offline and the updater allowlist unchanged. Test asset decoding, placement, reduced motion, contrast, and native browser/device performance before publication. Never add large originals to the shipped payload.

## File integrity

| File | Bytes | Git blob SHA-1 |
|---|---:|---|
| 01-welcome-splash.webp | 114610 | `07ac73d2f70c9b6f8aaa46d525131ac4f3396a88` |
| 02-home-studio.webp | 149134 | `c217b3b2dbb7398eb807c25247c61baba1d576b2` |
| 03-master-kit.webp | 244244 | `1b992cd4c85509b11c8c87f0b0026b54cfaacdda` |
| 04-kick-normal.webp | 35400 | `dc5f4498acb6339013c3949ed18496504886e3f0` |
| 04-kick-hit.webp | 35506 | `7bc0726ea60b172fee2f7be62b9761d2e7fda7d3` |
| 05-snare-normal.webp | 15374 | `a12196ecad0dcdc14e4dd54a38a6590a61d49b9a` |
| 05-snare-hit.webp | 13816 | `8db8176ba6d39d7940bd7736cb83a7a4fc3868bb` |
| 06-high-tom-normal.webp | 19706 | `a69f2d962f4857b2d0ea00db38a3e658cc54cadb` |
| 06-high-tom-hit.webp | 19790 | `585c9910d3d8441421003d8a495507ec9522a8e6` |

| 07-mid-tom-normal.webp | 18998 | `eaead0b4d578004bffb487d64b38f9f0bad061b6` |
| 07-mid-tom-hit.webp | 19344 | `55b71b72ec79a9f74559bfd309315673ccf92a76` |

| 08-floor-tom-normal.webp | 25974 | `4de1f809fdc60dce3ddc2ea542aac19533e0c8ab` |
| 08-floor-tom-hit.webp | 26744 | `76434c55a1b63c1ed3e4607b143a4cc2810c82e1` |

| 09-hi-hat-normal.webp | 7702 | `61b06dfa12ca5595d0718df79309bdb6714be3aa` |
| 09-hi-hat-hit.webp | 7788 | `b7623eb7895ccbaf3434fff3f37298d28dc6bc3a` |

| 10-crash-normal.webp | 15316 | `e02511dc0536a2ffc4d40f0389dc6c17804f02d2` |
| 10-crash-hit.webp | 15276 | `e471f6b81e6b37d31853b1d861fe9fadcc3e66a1` |
| 11-ride-normal.webp | 14706 | `dc8854804a0821bf8a873ab9f24c06a5218a5e71` |
| 11-ride-hit.webp | 14896 | `e02f31e215796a96999404cb3b60469216f697ff` |
| 12-rhythm-forest-stage.webp | 141280 | `fd0f0503b26fb35ec734044f855744cb22f62a77` |

| 13-neon-city-stage.webp | 137534 | `2eccddbed2d934e1ecefb5701ad4c987b9cb8458` |
| 14-space-dome-stage.webp | 140688 | `0e47d07ea3dc222f049991bd29132496bb442966` |

| 15-volcano-stage.webp | 65808 | `bda6c01a20d9145487095442ff1068f1b923f253` |

| 16-galaxy-arena-stage.webp | 101084 | `612176e4cdf80031b84922ac6f20e2adb67c3591` |

| 17-echo-me.webp | 63066 | `41bdc2582a3bf12cdab6f781ae60815c6297d1b1` |

| 18-lane-match.webp | 93174 | `ba58a6c612c7a11d7b542a9d4a4a86c119ae35ee` |

| 19-beat-memory.webp | 78638 | `de10d4a4aabd15745654cd7f0d48760f14a38160` |

| 20-quick-reflex.webp | 94010 | `74c5aeccc2253aed09a3bcfc2d6031180ba2badb` |

| 21-boss-groove.webp | 105944 | `a41fbba5a46800eab75535047aa5f56b5feaafc4` |

| 22-rock-band.webp | 122348 | `33eaca89ad928a2b4d6b9e28ae4fe8c0522e7224` |

| 23-funk-band.webp | 129372 | `5389ed8fd0aedac9f360567039d1546434e6f19a` |

| 24-pop-band.webp | 133760 | `dd0e00e9f6a20034f55d8410ee670ff43798d24b` |

| 25-electronic-band.webp | 130836 | `b9bae324b24792a4d2b3ccbac70e4d8d7488e9a6` |

| 26-march-band.webp | 144322 | `b2b77b2ba1501c48ed80dbaf662f453055ac8f77` |

| 27-pulse-effect.webp | 46052 | `cc579423fb74b027eeaef9e3cd5f6fca68c0559e` |

| 28-rainbow-effect.webp | 60090 | `9df94538c2a2fe3bdf1bb891383b854506eede9d` |

| 29-fire-effect.webp | 69104 | `ed19165fa3619823eebf3259082bf7e75cba63eb` |

| 30-ice-effect.webp | 107924 | `f5d2d8122339592a8fd3cde17cdb0f22c783714b` |

| 31-neon-effect.webp | 69884 | `453ea6b9b8e967c1b2e11221ddf3506f246375ef` |

The thirty-nine numbered Git blob SHAs returned by the repository API match the locally computed hashes exactly. These are optimized production copies. No stable release, installer, or gameplay changed.

### Playable stage backgrounds

12: Rhythm Forest, 960×540 WebP; no baked-in instruments or controls. Local composite preview with the 960×640 master kit scaled to 540×360 and positioned at (210,93) on the 960×540 background was visually inspected. This placement is illustrative, not an implemented gameplay layout. Stage art is separate from the existing Adventure card illustrations. Runtime integration remains pending.

13: Neon City, 960×540 WebP; empty performance platform, separate instrument layers, no baked-in controls. Local composite with the same master-kit placement as stage 12 visually inspected. Ready for future stage integration; does not alter the active DeepSeek application work.

14: Space Dome, 960×540 WebP; separate playable stage with empty performance area. Local master-kit composite uses the same 540×360 kit at (210,93). Asset generation only; native stage routing and release remain separate.

15: Volcano Stage, 960×540 WebP; original volcanic arena, clear central basalt performance platform, no baked-in controls or instruments. Runtime integration remains pending.

16: Galaxy Arena, 960×540 WebP; original orbital arena with a clear circular performance platform, cosmic panorama and static lighting; no interactive controls or playable instruments baked in. Runtime integration remains pending.

### Arcade mode artwork

17: Echo Me, 960×540 WebP; original call-and-response drum illustration, text-free, intended for the mode card rather than interactive controls. Runtime integration remains pending.

18: Lane Match, 960×540 WebP; decorative rhythm-lane illustration with five colourful note lanes and drums. Not a playable interface or a specification of actual lane counts. Runtime integration pending.

19: Beat Memory, 960×540 WebP; text-free decorative arcade illustration of colour-coded drums and a repeating recall sequence. Runtime integration pending.

20: Quick Reflex, 960×540 WebP; decorative arcade mode illustration with a stopwatch, illuminated drum targets, title and illustrative stars. Do not use the painted stars as live scores or accessible controls; runtime integration pending.

21: Boss Groove, 960×540 WebP; original robot drummer challenge illustration. Baked-in title and health bar are decorative only, not live controls or status. Runtime integration pending.

### Band artwork

22: Rock Band, 960×540 WebP; original cartoon rock ensemble concert illustration with decorative title lettering. Mode-card artwork only; use actual accessible UI labels and do not infer supported instruments from the illustration. Runtime integration pending.

23: Funk Band, 960×540 WebP; retro concert illustration with drummer, bass, vocals and saxophone. Decorative band artwork only; runtime integration remains pending.

24: Pop Band, 960×540 WebP; original cartoon pop concert ensemble with decorative title lettering. Mode-card artwork only; use accessible UI labels and do not infer supported instruments from the illustration. Runtime integration pending.

25: Electronic Band, 960×540 WebP; original electronic music concert illustration with decorative title, electronic drums, pad controller, vocals and keytar. Mode-card artwork only; runtime integration pending.

26: March Band, 960×540 WebP; original cartoon marching ensemble and parade illustration with decorative title lettering. Mode-card artwork only; runtime integration remains pending.

### Effect preview artwork

27: Pulse, 960×540 WebP; static decorative preview with concentric rings and a musical waveform. Does not implement an animated effect or imply an available effect ID; reconcile with existing runtime effects before integration.

28: Rainbow, 960×540 WebP; static decorative effect preview, not an animated or interactive effect. Runtime integration remains pending.

29: Fire Effect, 960×540 WebP; static decorative preview with warm flame rings, a glowing musical note and equalizer motifs. No animation or flashing baked in; runtime integration pending.

30: Ice Effect, 960×540 WebP; static crystalline musical-note tile with frozen rings and snowflakes. Decorative preview only; runtime integration pending.

31: Neon Effect, 960×540 WebP; static magenta and cyan musical-note preview with neon rings, waveforms and equalizers. No animation or flashing baked in; runtime integration pending.

### Integration candidate

An isolated [production art integration tool and handoff](PRODUCTION-ART-INTEGRATION.md) has been prepared and source-transformation tested. The 31 designs remain asset-only in the shipped pages until the active application lease is handed over and browser/device acceptance completed.
