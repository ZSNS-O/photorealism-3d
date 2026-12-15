# BH-REVIEW-PREVIEW round 2 notes (L2 visual director, l2-visualdir-sonnet-01)

Reviewed ae17c53 (worker) + a2d5bf6 (L0). Reviewer is not the author. Decision: approved. Per-shot notes with frame refs are in `preview-review.json` (17 of 17).

## Verified myself
- Halo seam (P1): my own sweep at r=1.15R and 1.3R, centre and R from the render manifest, f84/108/132/150/168: max adjacent 1-degree step 0.8-1.2 percent (limit 2). Pixel check at 1:1 of the left limb in f84 and f150: smooth. (A first attempt with R estimated from the bright disc gave 6-8 percent at random angles; that was my method error, the limb is irregular. With the manifest R the result matches the author's 1.13 percent.)
- Red supergiant: orange, convection cells, hot spot, soft irregular limb, caption now consistent.
- Supernova: filament shell, blue core, red rim; my high-pass energy 15.1 / 12.8 vs Crab 22.9 (author 11.6 / 9.8 with a different mask); old 1.2-2.6.
- Probe: 1080p renders of f930/1000/1020/1040/1050/1060/1090 enlarged 3x; shaded bus + dish + boom, terminator present, stretched in S11 (aspect about 7), about 45 px in S12/S13.
- preview-motion.mp4: exactly 160 frames, 1920x1080, 24 fps, bt709/tv, decodes cleanly; peak diff 30.4 (f1153), S15 max 16.9.
- Determinism: f100 and f980 re-rendered byte-equal to determinism.json.
- Stills: 11 of 17 byte-identical to round 1; 6 regenerated as claimed.
- Gate simulation: in a scratch copy with the four stage records complete, `prepare` succeeds.

## Judgements
- 0.9g dimming (S13): accepted. The probe is labelled illustrative; the body still reddens and dims toward the shadow edge and stays visible. L0 should record it in decisions.md.
- Supernova vs the Crab: accepted as an illustration (labelled ILLUSTRATION); minor, not blocking.
- Saw-tooth on the bus top face f1040-1060: minor (about 3-4 px teeth on a 45 px object, 0.8 s); fix before the master render if cheap, not blocking.
- D14 (end-card hero): confirmed. The ledger diff is exactly shots[16].heroes [] -> ["end-card"]; the file was reformatted so its sha256 is now b6e05ca44d7078e73a75a3e93f45a9d942ceb61535db5bd97b502d566b9b12b0 (was da5a3e49...). Record the new lock hash. The end-card is a 2D author-generated asset with legibility evidence.
- Skill-log notes in production.json: read; consistent with what was built. No objection.

## Stage records L0 may mark complete
assets, lookdev, motion and preview. Remaining minors (m1-m7 in preview-review.json) do not block these records or the render stage.

## Stamping (required for `production_gate.py check`)
The gate fingerprint covers the stage records, so it cannot be computed before L0 marks the stages. `prepare` creates the file exclusively, so:
1. L0 marks assets, lookdev, motion, preview complete (evidence lists must exist; do not list preview-review.json as evidence, it is created by prepare) and commits.
2. L0 moves the current `preview-review.json` out of the way (git mv to a path outside the run or delete; it stays in git history) and runs `python3 scripts/production_gate.py prepare productions/bh-doc preview`.
3. The reviewer (me, l2-visualdir-sonnet-01) copies reviewer, decision, blockers, checks and shot_notes from this round into the freshly prepared file, after confirming that git diff since ae17c53 touches no scene or evidence file other than the stage records. L0 must not fill in the checks itself.
