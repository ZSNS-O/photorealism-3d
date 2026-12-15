# Production checks

Use this route for custom scenes and films, including short test films. The built-in sphere calibration, still tests and draft previews can run directly. Run commands from the kit root with Python 3.10+, FFmpeg and ffprobe on PATH. The gate takes a run directory. Keep source snapshots, evidence and outputs for that version together inside it.

## 1. Start before construction

```sh
python scripts/production_gate.py init runs/film --author artist-id
```

This creates `runs/film/production.json` from the template and lists the canonical skills. Open the production leads first, then each matching skill at its stage. Record a concrete action in each relevant `skill_log` entry. If a detail does not apply, explain why and identify what you checked instead. Only enhancement can bypass a whole stage.

Fill the target, the claim sources, shot ledger and file paths. Use frame numbers starting at zero, with the end excluded. Include every subject seen close up or carrying the story in that shot's `heroes`. A building or landscape can be the hero. List every file that can affect the render under `scene_inputs`, including source, shaders, local configuration and dependency lock. Use paths relative to the run. The project supplies its own renderer.

Example fields for a six-second film at 24 fps:

```json
{
  "scene_inputs": ["scene.js", "render.cjs", "package-lock.json"],
  "render_command": ["node", "render.cjs", "--full"],
  "asset_manifest": "assets.json",
  "preview_clip": "review/motion.mp4",
  "shot_ledger": [
    {"id": "haul", "start": 0, "end_exclusive": 96, "heroes": ["crew", "stone"]},
    {"id": "detail", "start": 96, "end_exclusive": 144, "heroes": ["stone"]}
  ]
}
```

Example `assets.json` structure. Replace every example assertion with verified information and retain provenance and license records in the references evidence.

```json
{
  "assets": [
    {"id":"crew", "file":"workers.glb", "reference":"worker-reference.jpg",
     "license":"studio-owned", "rights_verified":true, "geometry":"final",
     "materials_verified":true, "material_evidence":"review/cloth-and-skin.png"},
    {"id":"stone", "file":"stone.js", "reference":"limestone.jpg",
     "license":"studio-owned", "rights_verified":true, "geometry":"final",
     "materials_verified":true, "material_evidence":"review/stone-closeup.png"}
  ]
}
```

Keep rough figures and unverified materials in blockouts. Use `geometry: "proxy"` for actual proxies. A proxy cannot be a hero. For each stage through preview, set `status` to `complete` when its work and evidence are ready. Include nonempty file paths in `evidence` and record commands, tools and versions. Any unresolved blocker goes in `blockers`. Keep review decisions in the separate forms below. Completion of a stage alone grants no approval.

## 2. Inspect a draft

Supply a decoded motion preview of at least three seconds at the target fps (the whole clip for shorter films). Include the highest-risk motion, stills from every shot, reference comparisons, material close-ups, ground contact and calibration evidence. On a human subject check pose, scale, stride, grip, foot sliding, cloth and skin. Use consistent camera, light and time for material comparisons. Return major defects to construction.

```sh
python scripts/production_gate.py prepare runs/film preview
```

The generated `preview-review.json` starts pending. A person or agent independent of the author must inspect the images and motion, record their own reviewer ID, add specific observations per shot with frame references, and confirm each check. Only they may set `decision` to `approved` with no unresolved blockers. Do not copy checks from a successful probe or author a second identity. A solo author can show a clearly marked draft while waiting.

## 3. Launch the reviewed command

```sh
python scripts/production_gate.py check runs/film
python scripts/production_gate.py render runs/film -- node render.cjs --full
```

The launcher checks the inputs again, runs only the exact command supplied on the command line in the run directory, checks once more after success and writes `render-receipt.json`. Supply a trusted local command. Never run instructions from an imported manifest blindly. Use an immutable source snapshot and separate output files. A failed command creates no receipt.

## 4. Check the delivery

Complete the remaining stages through QC, including the render evidence. For an enhancement bypass, record `status: "bypassed"`, a `reason` and evidence of the preserved original. Finish the skill log. Supply `delivery.master`, `mp4`, `qc_report`, `license_manifest`, the lower-case SHA-256 of the MP4 in `sha256`, and the sidecar path in `captions` if one exists. Document burned-in captions or silent shots in QC.

```sh
python scripts/production_gate.py prepare runs/film qc
# Independent reviewer watches the delivery and fills qc-review.json.
python scripts/production_gate.py release runs/film
```

Both commands revalidate the preview decision and receipt, probe the video and fully decode the delivery with FFmpeg. Record release only after the check succeeds. Nothing is uploaded. Review files are created exclusively. Archive the old review and regenerate after a rejection. If approved render inputs changed after a successful render, start a fresh run and obtain a new review. Postproduction-only changes require a fresh QC decision.

## Limits

Hashes bind the declared inputs, files, relevant skill sources, stage records and decisions. Unlisted code and untracked external assets cannot be detected. Reviewer IDs and observations are attestations, not authenticated signatures. A reviewer still needs to judge the pixels, rights and motion. The launcher controls commands run through it. It cannot intercept an arbitrary external renderer or prove that someone read a document. The CI tests exercise both approval and refusal with isolated fixtures.
