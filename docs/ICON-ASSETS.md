# BeatBox application icon — task 40

13 December 2026. Original neon drum kit vector [beatbox-icon.svg](../assets/beatbox-icon.svg) retained unchanged. Three transparent, optimized raster sizes were rendered from the exact SVG blob cbf142793ed87a6fdd2e7949a2f543644fc3240e using CairoSVG 2.8.2 and Pillow (32-colour palette, no dithering).

| Asset | Size | Bytes | Git blob |
|---|---:|---:|---|
| [32 px](../assets/beatbox-icon-32.png) | 32×32 | 594 | ccd88d14cacad14a8b2de39320c2b5ae07650b31 |
| [64 px](../assets/beatbox-icon-64.png) | 64×64 | 1,163 | 5c612e7e125f772869475910f83836fdfcfd8529 |
| [128 px](../assets/beatbox-icon-128.png) | 128×128 | 2,379 | 62886711bcc13b3011bffd3f9e6c9e32012e0d7e |

All three decoded successfully in native Pillow, verified PNG dimensions and transparent corner pixels; the 128px rendering was visually inspected. Total raster payload 4,136 bytes. Main commit 0f1ae4d adds the three images; all three remote blob hashes and sizes match local outputs. No new artwork, network, runtime dependency, or private content.

## Reproduce

Development-only tools (not required on the Lenovo). In an environment with CairoSVG and Pillow installed:

```python
from pathlib import Path
import io
import cairosvg
from PIL import Image
for size in (32, 64, 128):
    target = Path(f"assets/beatbox-icon-{size}.png")
    rgba = Image.open(io.BytesIO(cairosvg.svg2png(
        url="assets/beatbox-icon.svg", output_width=size, output_height=size
    ))).convert("RGBA")
    rgba.quantize(colors=32, method=Image.Quantize.FASTOCTREE,
                  dither=Image.Dither.NONE).save(target, optimize=True)
    Image.open(target).verify()
    assert Image.open(target).size == (size, size)
    assert Image.open(target).convert("RGBA").getpixel((0, 0))[3] == 0
```

## Integration handoff

DeepSeek owns installer and physical desktop. During reviewed maintenance, install the SVG as a root-owned readable application icon in the standard local icon hierarchy or a fixed managed asset path; optionally install these PNG fallbacks at matching sizes. Update the desktop entry Icon field from the wallpaper to the dedicated icon, preserving Exec, ownership, autostart and recovery. Check panel and desktop icon at normal display scaling. Do not modify the three-page application-only updater allowlist for desktop assets. Actual installed shortcut/icon acceptance remains pending with the desktop owner. Task 40's asset creation is complete; no deployed change is claimed.
