# CC0 asset acquisition and browser derivatives
Poly Haven assets are CC0; API terms are separate and require clear source attribution. See https://polyhaven.com/license and https://polyhaven.com/our-api. The script downloads only an explicitly selected file and records source, license, checksum and bytes. It does not crawl or silently install assets.

```bash
python scripts/fetch_asset.py sunset_jhbcentral
# inspect returned keys, then use an exact key (example; confirm before use)
python scripts/fetch_asset.py sunset_jhbcentral --choice hdri/1k/hdr --out assets/local/sky.hdr
python scripts/render_starter.py --hdri /assets/local/sky.hdr --out runs/hdri --seconds 0.041667
```
For a scan choose a suitable self-contained GLB where available. Multi-file glTF and ambientCG ZIP packages require manual acquisition and license manifest; no automatic unpacking. ambientCG: https://ambientcg.com/ (CC0 assets). Always check item and rights. Preserve originals. With an explicitly installed compatible glTF Transform CLI and KTX-Software:
```bash
python scripts/optimize_glb.py assets/local/scan.glb assets/local/scan-browser.glb --ktx2
```
Draco compresses geometry, UASTC/KTX2 compresses textures; normal/roughness maps need visual inspection. GLTFLoader needs matching local DRACOLoader and KTX2Loader decoders; call detectSupport(renderer) before loading. See https://gltf-transform.dev/cli. Record source and derivative hashes, license and validation; check geometry, materials, animation and texture quality before replacing original. Download/API and compression integration not yet exercised in this environment.

Use `loadBrowserAsset(renderer, '/assets/local/scan-browser.glb')` from `starter/load-assets.js` to load compressed derivatives with local pinned Draco and Basis decoders. Inspect the returned model under matched cameras and lighting. This helper is not a proof of successful compressed model loading until tested with an actual GLB.
