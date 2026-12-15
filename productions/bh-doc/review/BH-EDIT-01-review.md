# BH-EDIT-01 editorial-lock review (L2 Visual Director, l2-visualdir-sonnet-01)

Reviewed: commit 6fc2cae (HEAD da23b3a adds only decisions D6-D9; no animatic, ledger, narration or scene file differs). Independent of the author (w-c-sonnet-01); no construction file edited. Full verdict: `BH-EDIT-01-review.json`.

**Decision: changes_requested (round 1).** No critical defects; 4 major defects block lock. Edit is not locked and no 1080p render may start.

## What I inspected
- ffprobe/decode: 480x270, 24 fps, 1440 frames counted, 60.000 s video and AAC audio, clean decode. mp4, ledger, narration, srt and contact-sheet hashes equal the author's.
- 101 frames extracted from the mp4: first/+12/middle/-13/last of every shot, the frame before every cut, every 4th frame 1120-1180, every frame 1144-1153; per-shot contact sheets, 2x crops, and `animatic-contact.png`.
- Measured luma and frame difference for all 1440 frames; tracked the probe by pixel in S11-S13; recovered voiced speech segments from the audio and compared them with shot boundaries.
- Not evaluated: real-time playback feel (no player), voice quality by ear, caption ASR, 1080p text size.

## Major defects (fix 1-2 per round, none may be waived)
1. **D1 S14/S15, f1149->1150 (round 1).** The horizon crossing is a one-frame pop: luma 27 -> 10.6, picture, HUD and cards vanish together, then a full-screen "EVENT HORIZON CROSSED" banner sits on black for 1.2 s. Not the calm "no wall, no flash" crossing. Hypothesis: interior shader branch and overlay switch on the same frame with no blend.
2. **D2 S13, f1014-1103 (round 1).** The probe stays pure white and bright in every sampled frame while narration, caption and card say it turns red and fades. Hypothesis: freezingProbe() time constant leaves the probe at 2.4 rs when the shot ends.
3. **D3 S11/S12 cut at f912 (round 2).** The giant-hole picture and the card "you cross the horizon intact" appear while the voice still says "tides stretch you like spaghetti" until 39.3 s (caption to 39.8 s): 1.3 s of contradiction. Move the cut to the sentence boundary (about f950).
4. **D4 S17, f1356-1439 (round 2).** The disclosure panel (about 48 words) is fully visible for only 3.0 s. Content is right; it cannot be read. Cut to about 25 words, start with the title, hold at least 5 s.

## Minor defects (round 3 / later)
D5 card and caption repeat the same sentence in 9 shots; D6 S07 opens near-black for 1.08 s and stays dark; D7 S11 small hole looks bigger than S12's giant one, S12 probe barely moves; D8 exposure pumping at cuts 828/912/1014 (luma jumps 65-72); D9 low-contrast SUPERNOVA title, hard-edged HUD panel; D10 disk texture frame-to-frame churn in S10/S12/S14 (real-time not evaluated); D11 placeholder voice about 190 wpm, 64.6 s at natural speed (accepted proxy per D9, not final timing).

## Checks
pacing **fail** (D3); continuity **pass**; variety **pass** (6 of 7 shots between 23.5 and 48.75 s show the same disk, so S11 and the graphics must carry variety); graphics_and_captions **pass** (no collisions, hierarchy consistent; duplicates are minor); facts **pass** (all wording within claims.json and D1-D9); disclosure **fail** (D4); technical **pass**.

## Positives
17 shots, 8 subject types, a different camera move in nearly every shot, chapter cards, scale diagram, two-clock explainer, HUD dive and interior view directly answer the "same clip" feedback. Screen direction is consistent (bright side screen-left, infall right-to-left). Labels in S08 land on the right features.

## Next
Round 1: fix D1 and D2 only, with before/after frames (1140-1175 every 2 frames; S13 at 1030/1060/1085/1103) and a luma/probe-colour table. Then round 2 (D3, D4). Reviewer re-inspects actual pixels each round; max 3 rounds.

## Correction round 1 re-review (commit 298acd0)
Re-checked D1 and D2 only, on my own decode of the new `animatic.mp4` (sha256 1ffccd43...; 480x270, 24 fps, 1440 frames, 60.000 s, clean decode).

**D1 horizon crossing: resolved.** Mean luma 1130-1175 now moves smoothly (max step 4.22; 1149->1150 is +1.2, was -16.8). The outside disk stays visible through the crossing, a blurred interior ring fades in from f1144, HUD/card fade over about 20 frames, the banner is smaller and sits over a picture, and the S14->S15 cut is continuous (59.6 -> 57.7).

**D2 S13 probe: resolved.** Probe peak RGB: f1014 (255,255,255), f1060 (250,243,238), f1075 (225,203,172), f1085 (181,139,103), f1098 (97,54,23), f1103 (73,30,2): white -> orange -> dim red, as narration says. Clocks now diverge 3.7 vs 2.5.

**Boundaries/narration: unchanged.** All 17 shot ids/start/end identical to 7e0e080; `narration.json` sha256 0ab17769... unchanged; captions and srt byte-identical. So D3 and D4 are still open (major). Frames 0-1013 unchanged.

**New defects from the fix**
- **N1 (major, regression), S15/S16 f1207-1234 and f1254-1273:** the window ring is out of frame for 48 frames (2.0 s; old animatic: 9 frames), after a whip out at f1196-1199 (the 31.6 frame-diff the author flagged). Voice says "every path leads inward" over empty starfield. Also unreported: S16 (1254-1326) changed too. Suspected cause: wider interior window plus the camera turn pointing away.
- **N2 (minor), f1144-1190:** thick blurred interior ring; banner overlaps HUD and the white ring; HUD keeps showing "0.96 rs / 100.0% c" below the horizon; card lingers to about f1164.

**Verdict: changes_requested** (D3, D4 and N1 open). Suggested round 2: N1 and D3; round 3: D4 plus minors.

## Correction round 2 re-review (commit 4a70b15)
New `animatic.mp4` sha256 e142af5e...; 480x270, 24 fps, 1440 frames, 60.000 s, clean decode. `narration.json`, caption cues, `.ass` and `.srt` unchanged. Only the S11/S12 boundary moved (912 -> 950; S11 4.75 s, S12 2.67 s).

**N1 (window ring out of frame): resolved.** Bright-pixel fraction (own method, outside HUD/card/caption zones) is under 0.3% only at f1331-1332 (the singularity), versus 48 frames in round 1; minimum 2.1% over 1170-1325. Within-shot frame diff max 4.7 (S15) and 5.3 (S16), was 30.6. Frames inspected: smooth sweep, ring shrinks to a small circle by f1328.

**D3 (S11/S12 sentence contradiction): resolved.** Audio: 'spaghetti' sentence ends 39.32 s, 'At a giant one' starts 39.86 s; the cut at f950 (39.58 s) sits in that gap. The placeholder L07.wav confirms the 0.5 s gap. The giant-hole card appears about f965 and the label about f975; S12 at 2.67 s still reads (hole, round probe, card, label, caption).

**D1/D2: no regression.** Luma step max 3.04 across the crossing; probe RGB white -> (229,199,168) -> (102,52,14) -> (72,32,10) at f1014/1075/1098/1103.

**New minors:** N3 the S15 ring is only a partial arc whose curvature inverts until about f1296; N4 the 'spaghetti' caption lingers 5 frames after the cut and the S12 card lags 0.6 s, S11 is now a 4.75 s dark locked shot.

**Verdict: changes_requested.** D4 (S17 disclosure readable for only 3.0 s) is untouched and major. Round 3: fix D4 (and D5 if cheap); then I re-inspect.

## Round 3 / final review (HEAD 034d847; reviewed mp4 sha256 582c50fb...)
Reviewer: l2-visualdir-sonnet-01. 480x270, 24 fps, 1440 frames, 60.000 s, clean decode. `narration.json` byte-identical to my first review; only the stated boundaries moved (S11/S12 912->950, S16/S17 1332->1318).

**Decision: changes_requested.** One major defect remains (D12); everything else verifies.

**Verified.** D4 hold and readability: panel 100% visible f1320-1439 = 5.0 s, 22 words (19 body, 4.75 s needed at 240 wpm), clear of the caption band; about 20 px cap height at 1080p, acceptable. D5: cards removed in S06, S10, S11, S12, S14, S15, S16; S01 title no longer duplicates the caption; S13 card 'As you near the horizon' completes C8. N4: 'spaghetti' cue ends 39.31 s. N1: only f1317 (the singularity dot) below 0.3% bright pixels; within-shot diff S15 6.7, S16 4.7; the faster interior (singularity f1318) reads as a clean collapse. D1: luma step max 2.75. D2: probe (255,255,255) -> (226,199,169) -> (100,49,20) -> (77,35,11). D3: cut f950 still inside the 39.32-39.86 s audio gap. Carried minors D6-D11, N2, N3 are in the handoff.

**D12 (major): the end panel no longer states the brief's boundary.** brief.md requires computed vs illustrative to be disclosed at the end. The new panel says only 'A GLSL ray-traced Schwarzschild illustration' and 'The view inside the horizon is illustrative'; star, supernova, galaxy, disk detail, time compression and the probe are no longer named, and two lines are production notes ('Voice and sound: placeholders' will be false in the final film; 'Sources: references dossier'). Per-shot ILLUSTRATION tags partly cover it but are tiny. Fix is text-only (about 20 words, same 5.0 s): 'Computed: light paths around the black hole. Illustrative: star, supernova, galaxy, disk detail, the view inside the horizon, the probe.' Needs L0 authorisation for a round 4, or an L0 decision that the brief is met.

**New minors.** N5: the S11 'You (a probe)' label is clipped by the right frame edge for about 1.5 s (f850-885). N6: L10 is spoken over 3.3 s of the 5.0 s panel; acceptable for the animatic, fix at the final voice. Handoff open_defects list is stale (still mentions D3/D4 and the S01 duplicate) and should add N5, N6.

## Round 4 / final (user-authorized, decisions.md D11; HEAD 135e76b; reviewed mp4 sha256 5d7b7f11...)
Reviewer: l2-visualdir-sonnet-01. 480x270, 24 fps, 1440 frames, 60.000 s, clean decode.

**Decision: approved (editorial lock).** No critical or major defect remains.

- **Only the panel changed.** Frames 0-1317 match the round-3 mp4 (4d47b60): median difference 0.00, max 0.17 (encode noise); audio md5 identical; only frames 1319-1439 differ. Ledger boundaries, narration, captions unchanged.
- **D12 resolved.** Panel at 270p and 4x zoom: "ABOUT THIS FILM / Computed: light paths around the black hole. / Illustrative: star, supernova, galaxy, disk detail, interior view, time compression, the probe." The Illustrative list names all seven brief.md items; the Computed side lists only light paths (shift, aberration, tidal omitted for reading budget), which is incomplete but not misleading. Production-note lines are gone, so nothing becomes false at final audio. 19 body words, fully visible f1320-1439 = 5.0 s (4.75 s needed at 240 wpm), clear of the caption band, same size as round 3 (about 20 px cap height at 1080p; keep at least that).
- **Handoff.** open_defects refreshed (N5, N6 added; stale D3/D4 gone); carried-over list holds D6-D11, N2, N3, N5. The ids D10/D11 collide with L0 decisions D10/D11: write them as L2-D10/L2-D11 when copied into BH-BUILD-01 / BH-AUDIO-01.

**Lock scope.** Shot ids, frame boundaries (ledger sha256 da5a3e49...), 24 fps, 60.0 s, singularity_frame 1318, horizon_cross_frame 1150. Non-blocking carry-overs: final-voice re-time per sentence (L2-D11, N6; any boundary change needs a new review), lookdev minors (L2-D6, D7, D8, D9, D10, N2, N3, N5), 1080p legibility check of the panel. This is not the independent preview decision on rendered 1080p frames and not the final playback review; real-time playback and voice quality were not evaluated by me.
