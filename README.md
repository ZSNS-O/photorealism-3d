# Aby Studio Skills
Portable, reference-driven Three.js/WebGL2 cinematic production skills for Claude Code, Codex, Gemini CLI and Antigravity. Contains the full production handbook, modular standards, 17 reusable skills, learning workflow, context tooling and task templates. Includes an executable calibration starter and production tooling; not a full scene-generation engine or multi-agent launcher.

## Start
Clone this repository and open it in your agent, or copy its instruction/skill/standards/context files into an existing target repository after checking for conflicts. Do not overwrite existing AGENTS.md, CLAUDE.md or GEMINI.md; merge consciously. If used as a separate reference repo, tell the agent the target path and use read-only kit references. Run `python scripts/validate.py` and `python -m unittest discover -s tests -v`. Python 3.10+. Install `requirements-dev.txt` for image checks, browser capture and tokenizer.

| Runtime | Instructions | Skill path |
|---|---|---|
| Codex | AGENTS.md | .agents/skills |
| Claude Code | CLAUDE.md | .claude/skills |
| Gemini CLI | GEMINI.md | .gemini/skills |
| Antigravity | AGENTS.md (explicit if not discovered) | .agents/skills |

Ask your agent: “Use the photorealistic-studio skill. Audit my target repo, render a verified baseline, plan the next work packages, and use the learn and context-management skills at handoff.” Runtime-native invocation varies: Codex may accept `$photorealistic-studio`; Claude and Antigravity may expose `/photorealistic-studio`; Gemini supports skill activation. If discovery fails, explicitly read the SKILL.md. Antigravity has its own `/learn`; use the repository skill by path to avoid conflicts.

## Production gates
Start each film with `python scripts/production_gate.py init runs/film --author NAME`. This creates the production record and lists the required skills. Follow the [render and delivery checks](production/gates.md). The launcher checks files, skills, a short decoded preview and independent visual findings before executing your renderer. Release checks the resulting video and a separate playback decision. Calibration remains available without a production record.

## Runnable calibration
See [starter](starter/README.md) for a grey/chrome/glass sphere scene, chart, HDRI support, Playwright capture, quantitative QC and MP4 encoding. Run `npm install`, `python -m pip install -r requirements-dev.txt`, and `python -m playwright install chromium` before the starter. Run the one-frame test before a full video. No rendered sample is claimed until actual capture succeeds.

Current reference scene: the 4K CC0 [Lythwood Field](https://polyhaven.com/a/lythwood_field) panorama, ground-projected with `GroundedSkybox`, with no extra sun on the overcast sky. Exposure is calibrated by bisection until the 18% grey sphere reads display luma about 0.46 (`--calibrate`). The spheres are seated in the lawn with occlusion decals and instanced grass blades. `--lens` adds depth of field, vignette, colour fringing and seeded grain. CI renders a ten-second 24 fps clip and a 1920×1080 still with `--lens` on `[video-pilot]` commits or on manual dispatch, and uploads them as `calibration-evidence`. Quality gates check clipping, grey balance, grey luma 0.38–0.55, sharpness and static flicker; a deliberately overexposed render must fail them. See [validation status](starter/validation-status.md) for what has actually been verified and the known visual limits.

Quick start:
```bash
python scripts/fetch_asset.py lythwood_field --choice hdri/4k/hdr --out assets/local/sky.hdr
python scripts/render_starter.py --calibrate --seconds 0.125 --hdri /assets/local/sky.hdr --out runs/cal
python scripts/render_starter.py --lens --exposure <from runs/cal/calibration.json> --width 1920 --height 1080 --seconds 0.041667 --hdri /assets/local/sky.hdr --out runs/still
python scripts/render_starter.py --lens --motion --seconds 10 --exposure <same> --hdri /assets/local/sky.hdr --out runs/shot
python scripts/encode_starter.py runs/shot output/shot.mp4
```

## Solo mode and renderer policy
[Lightweight solo mode](production/solo-mode.md) keeps the evidence gates without unnecessary agent handoffs. [Renderer policy](production/renderer-policy.md) retains WebGL2 by default; WebGPU is a proposal only.

## Assets
Use [asset pipeline](assets/README.md) to fetch selected CC0 Poly Haven files and optimize local GLBs with installed glTF Transform and KTX tooling. Keep source files and licenses.

## End-to-end video production
Activate `production-workflow` for a complete video, from research/animatic through rendering, optional local enhancement, audio, editing, captions and final QC. See [production DAG](production/workflow.json), [open tool registry](production/tools.json), [workflow standard](standards/modules/production-workflow.md) and [tool guide](standards/modules/open-video-tools.md). All 3D frames remain Three.js/WebGL2. Use `templates/production.json` for a per-run record. No paid services or platform upload by default. The gate wraps a project-supplied renderer. Editing, visual decisions and task scheduling remain agent or reviewer responsibilities.

## Example scoped context
`python scripts/context_pack.py --skill lighting-atmosphere --task-id LIGHT-01 --budget 6000 --query lighting --output context-packet.md`

Add `--task-file brief.md --handoff previous.json` when resuming; these are mandatory packet inputs when supplied.

## Learn
Copy `templates/lesson.json` to `memory/candidates/<id>.json`; fill with actual evidence. Run `python scripts/lessons.py validate <id>`. A different reviewer confirms the regression and then runs `python scripts/lessons.py approve <id> --reviewer <reviewer-id>`. Search via `python scripts/lessons.py search lighting`. Candidate and approved files are auditable; no auto-promotion. See `context/LEARNING.md`.

## Maintenance
Edit canonical `.agents/skills`, run `python scripts/sync_skills.py`, then validate and test. `standards/handbook.md` is the original production specification; modular copies are for progressive disclosure. Update corresponding module and handbook together (validator detects drift). Role/model preferences are not verified; orchestration requires runtime integration in the target engine. No credentials or downloaded third-party assets are included.

## Sources
- [Codex skills](https://developers.openai.com/codex/skills/), [Claude Code skills](https://code.claude.com/docs/en/skills), [Gemini CLI skills](https://geminicli.com/docs/cli/skills/), [Antigravity skills](https://antigravity.google/docs/skills/), [Agent Skills specification](https://agentskills.io/specification).
- Rendering, asset licensing and GIS references are in `standards/modules/sources.md` and `standards/modules/open-assets.md`.
