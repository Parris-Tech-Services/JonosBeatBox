# Generated BeatBox artwork — original visual identity (task 183)

Owner-requested AI-generated artwork, 13 December 2026. Nine coordinated, transparent neon drum-themed illustrations: app, Free Play, Practice, Create, Arcade, Jam Along, Adventure, Settings and Help. Midnight navy, turquoise and violet establish the family; only the Arcade reward uses a strong gold accent.

- [Optimised app assets](../assets/generated-icons): nine 256×256 WebP files, total 196,564 bytes, generated locally with Pillow Lanczos resizing and WebP quality 86/method 6.
- [Original artwork](../assets/generated-icons/originals): nine unmodified 1254×1254 PNGs, total 16,030,349 bytes. Preserve as source art, not runtime assets.
- Commits `42ce490` (WebP) and `ea2533d` (PNG). All 18 Git blobs matched the locally computed hashes and were verified in the main tree. All nine resized WebP files decoded at the expected dimensions. Images are AI-generated for this project, not downloaded third-party icons.

## Application integration

Use the optimised WebP illustrations for substantial home and activity cards, ideally displayed at 64–112 CSS px or larger. Do not put detailed art on tiny transport controls; keep existing clear line icons and text labels for Start/Stop, mute, Back and other functional controls. Use identical padding and optical alignment, no per-icon animations, and maintain focus rings and contrast in both themes. Decorative images in already-labelled controls use empty alt text. Keep the existing simple SVG available for tiny desktop shortcuts.

The current application-only updater allows three HTML pages. To retain offline operation without changing the deployment trust boundary, embed only the necessary optimised images as data:image/webp;base64 URLs in the self-contained pages (the existing image CSP permits data:). Do not use GitHub raw URLs or require network access at runtime. Do not inline or install the 16 MB original set; keep the runtime pages comfortably within the publisher/updater byte caps. Coordinate application claims before modifying pages, and verify on the actual native display, both themes, offline network trace and release size. The generated asset set does not itself modify the app, stable manifest, installer or Lenovo. Task 183 remains partial until application integration, further activity artwork and visual acceptance are done.
