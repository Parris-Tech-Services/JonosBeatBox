# Illustrated adventure worlds

Five original AI-generated illustrations commissioned by the owner on 13 December 2026. The optimized 800 × 450 WebP sources are stored in assets/world-art. They are intended to be embedded in the existing Adventure world cards in beat-lab.html so the restricted three-file updater and offline operation do not need extra routes or permissions.

| World | Bytes | Exact Git blob |
|---|---:|---|
| rhythm-forest | 123558 | a4d474c89e827246e3860830ff67708a0bf12d39 |
| neon-city | 96726 | 1f70431e18c018fd720b7223a03874442ca99066 |
| space-dome | 84936 | f807c49cbc79929fa44ded29340b07d3fd3c4534 |
| volcano-stage | 86238 | 8455bfe90584b98196414b2f1d87ced0c29dee54 |
| galaxy-arena | 98156 | 85b0bf4d3d571cea82dfb17cbdfbc0f80cfb4a45 |

The card grid uses three columns on wide displays, two on medium displays and one on small displays. Existing mission and progression scripts are preserved. The earlier SVG scenery remains as fallback. No external requests or animation are added.

Verification: five WebP files decoded locally with Pillow; local Git hashes matched the uploaded blobs. The integration candidate preserves both original script blocks, maps five illustrations in world order, is idempotent and fits the 2 MiB update budget. Run `node tools/integrate-world-art.cjs --write` to embed and `node tools/integrate-world-art.cjs` to verify in a checkout. Native browser screenshot review and Lenovo acceptance remain pending; task 188 remains open. DeepSeek owns stable publication.
