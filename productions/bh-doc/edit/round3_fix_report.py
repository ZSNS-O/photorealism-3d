"""BH-EDIT-01 correction round 3: D4 (disclosure panel), D5 (cards repeating captions), N4 (spaghetti caption linger).
Writes edit/round3-fix-report.json from measurements on the final animatic-frames, edit/animatic-report.json (measure_animatic.py) and
the round-2 report ('before'). usage: python3 edit/round3_fix_report.py   (after render + build_animatic.py + measure_animatic.py)"""
import json, subprocess, wave
from pathlib import Path
from PIL import Image
import numpy as np
HERE = Path(__file__).resolve().parent.parent
FR = HERE / "animatic-frames"
AR = json.loads((HERE / "edit/animatic-report.json").read_text()); M = {**AR["frames"], "sentence_boundary_check": AR["sentence_boundary_check"]}
R2 = json.loads((HERE / "edit/round2-fix-report.json").read_text())
led = json.loads((HERE / "edit/shot-ledger.json").read_text()); sid = {s["id"]: s for s in led["shots"]}
narr = json.loads((HERE / "narration.json").read_text())
cues_new = json.loads((HERE / "edit/caption-cues.json").read_text())
cues_old = json.loads(subprocess.run(["git", "show", "HEAD:productions/bh-doc/edit/caption-cues.json"], capture_output=True, text=True, cwd=HERE, check=True).stdout)
SING = led["events"]["singularity_frame"]
lum = {f: float(np.asarray(Image.open(FR / f"{f:06d}.png").convert("L"), dtype=float).mean()) for f in range(1130, 1176)}
step = {f: lum[f] - lum[f - 1] for f in range(1131, 1176) if f != 1170}
fr = list(range(1014, 1104, 6)); npdir = FR / "noprobe-s13"
subprocess.run(["node", str(HERE / "render.cjs"), "--out", str(npdir), "--noprobe", "1", "--frames", ",".join(map(str, fr))], check=True, capture_output=True)
curve = []
for f in fr:
    a = np.asarray(Image.open(FR / f"{f:06d}.png").convert("RGB")).astype(int); b = np.asarray(Image.open(npdir / f"{f:06d}.png").convert("RGB")).astype(int)
    d = (a - b).clip(0).sum(2); k = np.unravel_index(d.argmax(), d.shape); curve.append({"frame": f, "peak_pixel_rgb": a[k].tolist()})
with wave.open(str(HERE / "animatic/L10.wav")) as wv:
    sr = wv.getframerate(); x = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(float) / 32768
w10 = int(0.01 * sr); env = np.array([np.sqrt((x[i:i + w10] ** 2).mean()) for i in range(0, len(x) - w10, w10)])
runs, st = [], None
for i, v in enumerate(env < 0.01):
    if v and st is None: st = i
    if not v and st is not None: runs.append((st * 0.01, i * 0.01)); st = None
l10 = next(l for l in narr["lines"] if l["id"] == "L10")
runs_abs = [(round(l10["start_s"] + a, 2), round(l10["start_s"] + b, 2)) for a, b in runs if b - a >= 0.08]
cut = sid["S17-end"]["start"]
clause = min((r for r in runs_abs if r[1] - r[0] >= 0.4), key=lambda r: abs(r[0] - cut / 24))   # the >= 0.4 s silence nearest the cut
changed = [{"line": o["line"], "text": o["text"], "old": [o["start_s"], o["end_s"]], "new": [n["start_s"], n["end_s"]]} for o, n in zip(cues_old, cues_new) if o["text"] == n["text"] and (o["start_s"], o["end_s"]) != (n["start_s"], n["end_s"])]
d4 = M["d4_disclosure_hold"]; r2 = R2["n1"]
rep = {"task_id": "BH-EDIT-01", "round": 3, "fixes": ["D4 disclosure panel", "D5 cards repeating the caption", "N4 spaghetti caption linger"],
       "carried_over_to_BH-BUILD-01": ["D6", "D7", "D8", "D9", "D10", "D11", "N2", "N3"], "narration_json_changed": False, "caption_text_changed": False,
       "d4": {"panel_words_including_title": d4["words_incl_title"], "panel_text": d4["panel_text"], "credit_line": "Three.js · WebGL2 (2 words, small, outside the count)", "fully_visible_frames": d4["fully_visible_frames"], "fully_visible_s": d4["fully_visible_s"],
              "visible_from_cut": "title and panel ramp in over 2 frames at the S16/S17 cut (f1318 opacity 0, f1319 0.5, f1320 1.0) and hold to f1439", "panel_bottom_fraction_of_frame": d4["panel_bottom_fraction"],
              "reading_rate_check": {"body_words_excl_title": d4["words_body_excl_title"], "measured_rule": "hold >= body words / 4 words per s (240 wpm, the rate the L2 review used)", "required_s": d4["reading_240wpm_s_for_body"], "hold_s": d4["fully_visible_s"], "passes_240wpm": d4["fully_visible_s"] >= d4["reading_240wpm_s_for_body"],
                                     "coordinator_rule_words_over_3_plus_2_s": d4["rule_words_over_3_plus_2_s"], "passes_coordinator_rule": d4["fully_visible_s"] >= d4["rule_words_over_3_plus_2_s"],
                                     "caveat": "The 5.0 s minimum the coordinator required is met, and 240 wpm is met (4.75 s needed), but words/3+2 (9.3 s) is NOT met: it cannot be met inside a 60.0 s film without removing the singularity collapse. The voice (L10) is still speaking for the first 3.5 s of the hold (to 58.39 s)."},
              "traceability": sid["S17-end"]["revision"]["traceability"],
              "dropped_from_old_panel": "Old panel (about 48 words: lists of computed and illustrative items, tidal 1/r^3, aberration, Doppler) reduced to the four essential facts; the star/supernova/galaxy/disk-turbulence/probe items are no longer listed individually (covered only by the word 'illustration' and the on-screen ILLUSTRATIVE tags in S02-S04, S11-S13, S15-S16). 'score' is not in the panel because the animatic has no score; only voice and sound placeholders exist."},
       "boundary_move_S16_S17": {"old_frame": 1332, "old_s": 55.5, "new_frame": cut, "new_s": round(cut / 24, 3), "singularity_frame_old": 1332, "singularity_frame_new": SING, "S16_len_s": round(sid["S16-singularity"]["frames"] / 24, 3), "S17_len_s": round(sid["S17-end"]["frames"] / 24, 3),
              "evidence": {"line": "L10", "line_start_s": l10["start_s"], "line_end_s": l10["end_s"], "source": "RMS envelope (10 ms) of animatic/L10.wav, silence = RMS < 1 % FS", "silent_runs_over_0.08s_abs_s": runs_abs, "clause_gap_abs_s": list(clause),
                           "cut_in_clause_gap": bool(clause[0] - 0.02 <= cut / 24 <= clause[1]), "text_before": "and for a black hole as big as Sagittarius A-star,", "text_after": "the fall lasts only about half a minute of your own time.",
                           "note": "L10 is one sentence (a single full stop), so no cut inside L10 can be at a sentence end; the cut is at the clause break (the only silence of 0.4 s or more after 52.11 s in the line; the earlier one, 51.62-52.11 s after 'singularity,', is 2.8 s before it). The old cut 1332 was 0.10 s after that silence ended."},
              "side_effects": "S16 shortened 3.25 s -> 2.67 s; the dive timeline is ledger-driven so the interior (S15/S16) runs 7 % faster (singularity_frame 1332 -> 1318); N1 and D1 re-measured below."},
       "d5": {"removed_or_changed": {k: v["round3_D5"] for k, v in ((s["id"], s["revision"]) for s in led["shots"] if "revision" in s and "round3_D5" in s["revision"])},
              "kept": "S02 'A red supergiant', S03/S04 cards, S05/S07/S08/S09 labels (carry what the voice does not say), S13 clocks, S14 HUD, S15/S16 countdown; C3 (S07 card), C4 (S08 'Underside' label), C5 (S09 card) and the C8 detail 'as you near the horizon' (S13 card) still appear on screen"},
       "n4": {"cue": "tides stretch you like spaghetti before the horizon.", "line": "L07", "changed_cues": changed, "sentence_end_s_measured_from_L07_wav": M["sentence_boundary_check"]["sentence_gap_abs_s"][0], "cue_end_s_now": M["sentence_boundary_check"]["spaghetti_caption_cue_end_s"],
              "cut_s": M["sentence_boundary_check"]["cut_s"], "ends_before_cut": M["sentence_boundary_check"]["spaghetti_cue_ends_by_sentence_end"], "method": "build_animatic.py takes the end from the largest mid-line silence of animatic/L07.wav; text unchanged"},
       "regression": {"d1_mean_luma_max_abs_step_1130_1175_excluding_cut_1170": round(max(abs(v) for v in step.values()), 2), "d1_limit": 12, "d1_round2_value": R2["regression"]["d1_mean_luma_max_abs_step_1130_1175_excluding_cut_1170"], "d1_step_1149_to_1150": round(lum[1150] - lum[1149], 2),
                      "d2_probe_peak_rgb_every_6_frames": curve, "d2_round2_values": R2["regression"]["d2_probe_peak_rgb_after_every_6_frames"],
                      "n1_ring_in_frame": M["ring_in_frame"], "n1_round2_frames_out_of_frame": R2["n1"]["frames_out_of_frame_after"], "n1_max_frame_diff_S15_S16": M["max_frame_diff_S15_S16_excluding_cuts"], "n1_round2_max_frame_diff": r2["max_frame_diff_S15_S16_excluding_cuts_1170_1254"]["after_max"],
                      "d3_sentence_boundary_check": M["sentence_boundary_check"]},
       "measure_animatic_checks_added": ["D4 hold: words <= 25 incl. title, fully visible >= 5.0 s and contiguous to the last frame, >= 240 wpm reading time, panel above y = 0.80, panel text present in overlay.js and equal to the ledger", "N4: spaghetti cue ends at/before the L07 sentence end and the S12 cut", "N1 ring/diff checks now follow the ledger singularity_frame"]}
(HERE / "edit/round3-fix-report.json").write_text(json.dumps(rep, indent=1) + "\n")
print(json.dumps({k: rep[k] for k in ("boundary_move_S16_S17", "n4")}, indent=0)[:3000]); print(json.dumps(rep["regression"], indent=0)[:3500])
