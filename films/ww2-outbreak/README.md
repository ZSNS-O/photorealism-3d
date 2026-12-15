# 1939: How the Second World War began — 2 min test film (DRAFT)

A 122 s documentary-style test film: Munich (Sep 1938) → occupation of Prague (Mar 1939) → Molotov–Ribbentrop Pact (23 Aug) →
Gleiwitz (31 Aug) → Wieluń and Westerplatte (1 Sep) → invasion → Britain and France declare war (3 Sep) → Soviet invasion (17 Sep),
Warsaw (28 Sep), Kock (6 Oct). 1280×720, 24 fps, 2928 frames, Three.js r170 / WebGL2.

**Status: draft, self-reviewed, independent review pending.** Explicit solo mode (`production/solo-mode.md`). Frames were rendered
outside `production_gate.py render` because there is no independent preview approval, so there is no render receipt.

## Watch it in the browser
```bash
npm install                    # repo root (three 0.170.0)
npm run serve                  # repo root, then open http://127.0.0.1:8000/films/ww2-outbreak/index.html
```
Click PLAY. Playback is driven by `audio/mix.mp3`; press `c` to toggle captions. `?t=45` shows a single moment.

## Shots
| Time (s) | Scene | Content |
|---|---|---|
| 0–50.4 | War-room map | Title; Munich with plaques for Hitler, Chamberlain, Daladier, Mussolini; Sudetenland annexed; Bohemia-Moravia occupied, Slovakia a client state, Carpatho-Ukraine to Hungary, Memel; Anglo-French guarantee; pact plaques in Moscow (Ribbentrop, Molotov, Stalin) and the Narew–Vistula–San line |
| 50.4–66.0 | Gleiwitz, night | Wooden radio tower and station; the staged "attack" |
| 66.0–78.2 | Westerplatte, dawn | *Schleswig-Holstein* firing on the depot |
| 78.2–88.6 | Map | German thrusts from Pomerania, East Prussia, Silesia, Slovakia; Wieluń/Danzig/Gleiwitz markers; Hitler's false "since 5:45" claim |
| 88.6–100.6 | London | Wireless set, clock at 11:15; "this country is at war with Germany" |
| 100.6–122 | Map | Soviet thrusts; Poland divided along the 28 Sep line; end title, credits |

## Historical sources
Facts are listed with sources in `production.json` (`source_claims`) and in the project fact sheet. Wording follows its
"avoid" list: "peace **for** our time", "shortly before 5 a.m.", Britain/France declare on 3 Sep, the Soviet invasion is included,
the secret protocol is not presented as public in 1939.

## Map data and its limits
`data/europe-1938.json` is built by `tools/prep_map.py` from historical-basemaps (A. Ourednik, **GPL-3.0**, licence copied in `data/`).
The source puts Gleiwitz and Beuthen in Poland and Bratislava in Germany, both wrong for 1938–39, so the script corrects them by hand.
All hand corrections, the Moravia/Slovakia line and both partition lines are **approximate** (good to tens of km, not exact).
Free City of Danzig is shown only as a city marker.

## Reproduce
```bash
python tools/prep_map.py world_1930.geojson world_1938.geojson   # from historical-basemaps/geojson
python tts.py MODEL_DIR        # Kokoro kokoro-v1.0.onnx + voices-v1.0.bin (kokoro-onnx model-files-v1.0 release)
python score.py                # procedural score + effects, ducked mix -> audio/mix.wav, audio/mix.mp3
node render.cjs --out frames --width 1280 --height 720   # 2928 frames; add --start/--end to split across processes
./encode.sh frames delivery
```

## Known limitations
- The cast appears as name plaques, not portraits or figures (no likenesses; no placeholder people in shot).
- Tower, ship and radio are procedural proxies; the ship is a stylised silhouette, not a measured *Schleswig-Holstein*.
- Narration is TTS (voice `bm_george`). Polish names use respellings in `tts.py`; pronunciation not checked by ear or ASR.
- Captions are per narration line, not word-aligned.
- Software WebGL (SwiftShader); no motion blur or temporal anti-aliasing.
