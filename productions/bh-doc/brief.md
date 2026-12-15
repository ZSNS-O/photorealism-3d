# Brief — "Falling Into a Black Hole" (production `bh-doc`)

Owner: L0 orchestrator (Claude, Opus 5.5). Mode: **team mode** (user-selected 2026-12-15).
Role substitution approved by the user: Codex / Antigravity roles are unavailable here, so L1 Technical
Director, L2 Independent Visual Director and all workers are Claude subagents running **Sonnet 5.5, effort high**
(user instruction). Every reviewer is a separate agent context from the author and never edits construction files.

## Target
- 60.0 s, 24 fps, 1440 frames, 1920×1080, 16:9, English narration + English captions.
- Delivery: master PNG frame sequence (sRGB display-referred), MP4 H.264 yuv420p Rec.709 limited + AAC 48 kHz,
  soft-caption master and a burned-caption delivery. Loudness −14 LUFS integrated, ≤ −1 dBTP (project choice).
- Renderer: Three.js r170 + WebGL2 only (software WebGL2 via ANGLE/SwiftShader here, no GPU). FFmpeg encodes only.
- Audience: general public, curious teens/adults, YouTube-style explainer. No prior physics knowledge.

## Promise
In one minute the viewer learns, accurately, what happens on a fall into a black hole: where black holes come from,
why light bends around them, why the black hole's size decides whether you are torn apart, what a distant friend sees
versus what you experience, the horizon crossing, and the unavoidable end at the singularity.

## Fact / illustration boundary (must be disclosed on screen at the end)
- Computed: light paths through Schwarzschild spacetime (photon orbit equation), gravitational + Doppler shift of the
  disk, aberration for the infalling camera, tidal-stretch factor scaling ~ 1/r³.
- Illustrative: star surface, supernova, galaxy, disk turbulence and brightness, the view inside the horizon,
  time compression of orbital motion, the falling "probe" standing in for a person.

## Story beats (editorial worker turns these into a frame-accurate shot ledger and timed animatic)
1. Hook (≈0–4 s): a question over a striking image.
2. Origin (≈4–12 s): massive star → core collapse → supernova → black hole.
3. Where / how big (≈12–18 s): our galaxy, Sagittarius A*, scale comparison.
4. Anatomy (≈18–28 s): shadow / event horizon, photon ring, lensed far side of the disk, Doppler-bright side.
5. Size decides your fate (≈28–37 s): small black hole spaghettifies; giant one does not at the horizon.
6. Two points of view (≈37–45 s): distant friend sees you slow, redden and freeze; your clock runs normally.
7. Crossing (≈45–50 s): first-person dive, no wall, no flash.
8. Inside and the end (≈50–60 s): every path leads inward; universe shrinks behind you; singularity; disclosure card.

Style: documentary pacing with varied shot sizes and 2–6 s shots, chapter cards, labelled diagrams, a HUD for the dive.
Avoid excessive cuts, transitions or effects (standards/modules/production-workflow.md). Keep captions clear of graphics.

## Claim-to-source table (references worker must attach a local, licensed or reference-only copy for each)
| ID | Claim used in narration/graphics | Planned source |
|---|---|---|
| C1 | Stellar black holes form when a massive star's core collapses (supernova) | NASA Science "Black Holes" / NASA Space Place |
| C2 | Sagittarius A* ≈ 4 million solar masses, ≈ 26,000–27,000 light-years from Earth | EHT 2022 press release (ESO eso2208) |
| C3 | Sgr A* event horizon is smaller than Mercury's orbit | derived: r_s = 2GM/c² ≈ 1.2×10⁷ km vs 5.8×10⁷ km |
| C4 | Gravity bends light; the far side of the disk appears above/below the shadow | NASA SVS black hole visualization (Schnittman 2019) |
| C5 | Approaching side of the disk appears brighter (relativistic beaming) | NASA SVS / NASA Goddard visualization notes |
| C6 | Inner disk gas orbits at a large fraction of light speed (~0.5 c at ISCO, local static frame) | derived from Schwarzschild ISCO |
| C7 | Tides near a stellar-mass black hole spaghettify; near a supermassive one you cross the horizon intact | NASA Science / PBS NOVA |
| C8 | A distant observer sees an infaller slow, redden and fade at the horizon; the infaller's clock runs normally | standard GR text; NASA explainer |
| C9 | Inside, all future paths lead to the singularity; for Sgr A* the trip takes under ~1 minute of proper time | derived: (4/3) GM/c³ ≈ 26 s, max πGM/c³ ≈ 62 s |

## Budget and limits
- No paid services, no uploads, no publishing. Open/free tools only (production/tools.json).
- Max render time 3 h wall clock total for final frames; max 3 correction rounds per review; ≤ 3 concurrent agents;
  never two renders in parallel with an enhancement job.
- Stop and report blocked on: missing license, missing evidence, reviewer rejection after 3 rounds, budget exhaustion.

## Baseline (preserve)
- Previous work `films/blackhole/` (v1–v3, ungated drafts) is the code baseline; it is not evidence for this run.
- Starter smoke passed 2026-12-15: `runs/baseline` 1 frame, `runs/baseline-qc.json` no failures (grey luma 0.475).
- `python scripts/validate.py` PASS; `npm run check` PASS.

## Known process failures to avoid (from the previous ungated drafts)
Rendered outside `production_gate.py render`; no independent preview or QC review; URL-only references;
no animatic lock; captions not ASR-checked. These are recorded as a learn candidate.
