# Validation status

- Initial smoke run [49372370921](https://github.com/ZSNS-O/photorealism-3d/actions/runs/49372370921) completed successfully, including browser capture and encoding. This is technical smoke evidence, not independent visual acceptance.
- Original photographic pilot [49372509265](https://github.com/ZSNS-O/photorealism-3d/actions/runs/49372509265) failed in the ten-second step with `KeyError: 'hdr/1k/hdr'`.
- The first correction [49373981962](https://github.com/ZSNS-O/photorealism-3d/actions/runs/49373981962) passed all 15 Python unit tests, including the new grey-luma and invalid-provider-key tests. It rejected the overexposed variant, but also failed the corrected-frame gate with the original lighting. Do not report that run as passing.
- Commit `1db8f5b88e3b6f10839a682472eebbaf7a29365b` adds lower initial lighting, bounded measured exposure calibration, visible GroundedSkybox and a shadow-only floor. [New video pilot 49374147206](https://github.com/ZSNS-O/photorealism-3d/actions/runs/49374147206) was observed in progress. Actual calibration values, final quality result, MP4 playback inspection and sun alignment are not verified here.
- Local npm DNS failure prevented local Three.js installation. A two-frame synthetic FFmpeg fixture was encoded and decoded successfully earlier; that is not a 3D render.
- Lesson `polyhaven-hdri-key` is a candidate with unit regression evidence. Do not promote until a distinct reviewer checks the evidence; live acquisition still needs verification.
