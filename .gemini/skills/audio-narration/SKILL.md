---
name: audio-narration
description: "Produce local narration, audio stems, sound design and checked captions."
---
# audio-narration
Run from the target repository root. Read AGENTS.md; resolve kit paths relative to its root. Load only relevant task context.

## Procedure
Use rights-cleared recorded voice or verified Kokoro/Piper model and voice; check language, names and pronunciation. Record license and consent. Mix dialogue, ambience, Foley, music; inspect peaks, noise, intelligibility, two-pass loudness and sync. Use whisper.cpp or manual captions; check names, timings and text on locked edit. Return WAV stems, mix, SRT/VTT and license evidence.

## On-demand references
- `standards/modules/production-workflow.md`
- `standards/modules/open-video-tools.md`

## Output
Actual artifacts, commands, observed evidence, limitations, reviewer status and compact handoff; do not fabricate results.

## Implementation recipe
```sh
ffmpeg -i voice.wav -af "highpass=f=70,loudnorm=I=-16:TP=-1:LRA=11:print_format=json" -f null -
ffmpeg -i voice.wav -i ambience.wav -filter_complex "[1:a]volume=0.15[bed];[0:a][bed]amix=inputs=2:duration=first:normalize=0" -ar 48000 -c:a pcm_s24le mix.wav
```
These are examples, not mandatory values. -16 LUFS is an example dialogue target; measure final mix separately and avoid clipping. Run a measured second loudness pass where appropriate. Preserve original recordings. Inspect speech intelligibility, ambience consistency, pronunciation, timing and rights. Local TTS must use rights-cleared voice; whisper.cpp captions require manual review. If audio drifts, check sample rate, frame cadence, edit boundaries, and measured durations; do not conceal with -shortest.
