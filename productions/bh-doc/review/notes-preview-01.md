# BH-REVIEW-PREVIEW notes (L2 visual director, l2-visualdir-sonnet-01)

Reviewed BH-BUILD-01 at commit 258d9f0. Reviewer is not the author (w-c-sonnet-01). Decision: changes_requested. The per-shot notes with frame references are in `preview-review.json` (`shot_notes`, 17 of 17).

## What I checked myself
- `review/preview-motion.mp4`: 161 decoded frames, h264 1920x1080, 24 fps, bt709/tv tags, no decode errors; sha256 6cc6e4d4...9c4d80. Handoff says 160 rendered frames (f1100-1259) plus a concat repeat; the last two frames differ by 0.017, consistent.
- All 83 handoff output hashes match the files.
- Determinism: I re-rendered f1128 and f1200 at 1080p (Chromium 158.0.8127.88, SwiftShader): sha256 equal to `evidence/determinism.json`.
- fix-measurements spot checks: peak frame diff 30.4 at f1153-1154 (author 30.1); S15 within-shot max 16.9 at f1183; cut exposure jumps 11.4 / 0.8 / 0.6 / 11.7 / 2.4 at f744 / 828 / 950 / 1014 / 1104 (reproduced exactly); S07 luma 3.09 at f477, 3.21 at f478.
- Contact sheets of all 42 stills, motion sheets of f1100-1259, refcompare boards, my own 1080p runs of f790-801 and f980-991 (steady diffs 2.2-3.2, no strobing), and f850-885 for the label clip.
- Gate: `python scripts/production_gate.py prepare productions/bh-doc preview` prints `BLOCKED: S02-star: unverified material for red-supergiant`, so no gate fingerprint exists. `preview-review.json` carries an explicit UNSTAMPED sha256 and cannot pass `check`.

## Answers
1. Non-final heroes: all three are major (see P1, P2). Red supergiant: pale yellow-cream hard-edged ball, not red, no granulation, plus a straight halo seam at the left limb (f84, f150). Supernova: white blur plus lilac annulus, no filaments, geometry proxy. Probe: glow sprite, geometry proxy. Fixes are in `shaders.js` (stellar) and a small modelled probe, or an L0 decision to reclassify (changes the locked ledger; I do not waive).
2. Verified against references: black-hole, accretion-disk, starfield, galaxy - agree. Notes: hair-streaked disk vs smooth reference; galaxy has two arms plus a thin outer arm (reference concept four); starfield shows no lattice at 4x brightness (Clark-Evans 0.75-1.05).
3. Side effects: S14 crossing is a smooth diff ramp (17-30) with no single-frame pop; S15/S16 max 16.9 within the 20 limit; the warm orange disk matches the NASA SVS references and is a construction choice, not an editorial change.
4. Ledger deviations: S11 15 -> 34 rs and the ring angular-speed profile are acceptable construction choices (shot id, boundaries, action and intent unchanged; ledger sha da5a3e49 intact; the size contrast asked by L2-D7 is now visible). L0 should record the deviation in decisions.md.
5. Carried defects: L2-D7, D8, D9, N5, HUD-below-horizon resolved; N2 improved; L2-D6 partly (still near black); L2-D10 improved; N3 mitigated (straight band f1165-1176 remains); banner/HUD text overlap f1152-1190 remains (minor).
6. Evidence size: 108 MB of stills is more than needed; keep at least one lossless still per shot (17-20 files) or JPEG q92 plus the frames cited in review. Everything is regenerable (`make_preview.py stills`) and determinism is confirmed.

## Fix first
- P1: S02-S04 stellar heroes (f78-239). Test: gate prepare passes; star limb hue within the reference band; halo angular sweep has no step above 2 percent luma; supernova shows filament high-pass energy and a blue core against the Crab crop.
- P2: probe (f828-1103). Test: 1:1 crop at f1000 and f1090 shows a shaded body at least 20 px with a terminator; S11 f930 shows a stretched body rather than a smear.

## Not evaluated
Full 1080p motion of S01-S09, S16 (after f1259) and S17 was not decoded by me; the full 1440-frame render has not been run (`render.sh` smoke-tested only).
