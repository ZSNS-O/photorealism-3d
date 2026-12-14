## 19. Construction M — open-source video production tools

Tool registry: `production/tools.json`. Official project links below are discovery references, not blanket commercial permissions. Pin versions and model hashes, inspect licenses/voice cards, verify installed binaries and required GPU support, and use only approved local packages. No automatically downloaded executables or paid APIs. A missing optional dependency means use the native fallback; a missing required dependency blocks delivery.

| Tool | Production purpose | Fallback |
|---|---|---|
| [FFmpeg](https://ffmpeg.org/ffmpeg-filters.html) / [ffprobe](https://ffmpeg.org/ffprobe.html) | Encode, probe, filter, audio and technical QC | Block automated export if unavailable |
| [Kdenlive](https://kdenlive.org/) / [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO) | Editorial, shot interchange | JSON shot timeline + FFmpeg |
| [Audacity](https://www.audacityteam.org/) | Audio cleanup and mixing | FFmpeg filters or manual recording |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) / [Piper](https://github.com/OHF-Voice/piper1-gpl) | Optional local TTS | Rights-cleared human narration |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | Local speech captions | Script-based captions + manual alignment |
| [Video2X](https://github.com/k4yt3x/video2x) / [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) | Optional super-resolution | Native render or ordinary scaler |
| [RIFE](https://github.com/hzwer/ECCV2022-RIFE) | Optional intermediate frames | Native output cadence |
| [VMAF](https://github.com/Netflix/vmaf) | Compression quality regression | Visual review + decode and matched SSIM |
| [OpenColorIO](https://opencolorio.org/) | Optional color transforms | Existing verified Three.js color pipeline |

### Example reproducible commands
Run from the target project's working directory; examples require existing inputs and a compatible FFmpeg build. Inspect `ffmpeg -version`, `ffmpeg -encoders`, and `ffmpeg -filters` first. Do not overwrite masters; `-n` refuses existing outputs.
```sh
ffprobe -v error -show_streams -show_format -of json master.mp4
ffmpeg -v error -xerror -i master.mp4 -map 0:v:0 -map '0:a?' -f null -
# Example: zero-based contiguous PNGs; already display-transformed Rec.709 source only.
ffmpeg -n -framerate 24 -start_number 0 -i frames/%06d.png -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart delivery.mp4
# Loudness analysis only; use measured values for second pass.
ffmpeg -i mix.wav -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null -
```
Color metadata is not a color conversion; ensure the input transform and RGB-to-YUV conversion are appropriate before tagging. Check frame and audio duration rather than using -shortest to hide mismatch. The video enhancement CLI differs by version; read installed help and record the actual invocation rather than copying an unverified command.

### Release and budget defaults
Suggested short test: 3 seconds, native 24 fps, 720p preview, one matched 1080p crop/segment, review before 1080p final. Prefer local software and no paid services; track actual render and post times and disk space. Benchmark Apple Silicon/Windows/Linux hardware independently; Vulkan/CUDA/model support is not guaranteed. License terms for code, weights, audio, assets and adapters differ. Record commercial-use basis, attribution, source URL, version/hash, and any restrictions in the asset manifest. Never use an ambiguous voice or noncommercial media for a monetized release.
