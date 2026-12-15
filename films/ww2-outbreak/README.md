# 1939 — How the Second World War Began (2-minute draft test film)

Eight shots, 120 s, 24 fps, 1280×720, Three.js r170 / WebGL2 frames captured with headless Chromium.

| Shot | Time | Subject |
|---|---|---|
| S01 | 0–16 s | Europe on a war-room map table |
| S02 | 16–30 s | The Munich Agreement on a desk (Sep 1938) |
| S03 | 30–44 s | Molotov–Ribbentrop Pact, Berlin–Moscow (23 Aug 1939) |
| S04 | 44–58 s | Gleiwitz radio tower at night (31 Aug 1939) |
| S05 | 58–76 s | Schleswig-Holstein fires on Westerplatte, 04:45 (1 Sep) |
| S06 | 76–90 s | Dive bombers over Wieluń (1 Sep) |
| S07 | 90–104 s | Tanks cross the Polish border |
| S08 | 104–120 s | Britain and France declare war (3 Sep) |

Rebuild (from repo root, after `npm install` and `pip install -r requirements-dev.txt`):
```bash
python3 scripts/production_gate.py init runs/ww2-test --author <id>
python3 films/ww2-outbreak/render.py --software --out runs/ww2-test/frames --frames 0:2880
python3 films/ww2-outbreak/sound.py runs/ww2-test/audio
sh films/ww2-outbreak/make_voice.sh runs/ww2-test/audio
python3 films/ww2-outbreak/master.py runs/ww2-test
```

Status: **draft**. All vehicles, the tower and the town are procedural proxies (`assets.json`), materials are not calibrated
against references, and no independent reviewer has inspected the preview. `production_gate.py prepare … preview` correctly
reports `BLOCKED: unverified material`. Claims and sources: `SOURCES.md`.
