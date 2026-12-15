"""BH-EDIT-01 round 4 (D11): D12, S17 end-panel text only. Compares the per-frame sha256 of animatic-frames with edit/round4-before.json
(round-3 render) and reads the measurements from edit/animatic-report.json. usage: python3 edit/round4_fix_report.py"""
import hashlib, json
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
B = json.loads((HERE / "edit/round4-before.json").read_text())["frame_sha256"]
now = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((HERE / "animatic-frames").glob("[0-9]*.png"))}
changed = sorted(int(k[:6]) for k in B if now[k] != B[k])
AR = json.loads((HERE / "edit/animatic-report.json").read_text()); F = AR["frames"]
led = json.loads((HERE / "edit/shot-ledger.json").read_text()); s17 = next(s for s in led["shots"] if s["id"] == "S17-end")["revision"]
d4 = F["d4_disclosure_hold"]
rep = {"task_id": "BH-EDIT-01", "round": 4, "authorization": "decisions.md D11", "scope": "D12 (S17 end-panel text) + handoff hygiene; nothing else changed",
       "d12": {"panel_text": d4["panel_text"], "credit_line": "Three.js · WebGL2 (unchanged, outside the count)", "words_including_title": d4["words_incl_title"], "words_body": d4["words_body_excl_title"], "max_words": 25,
               "fully_visible_frames": d4["fully_visible_frames"], "fully_visible_s": d4["fully_visible_s"], "reading_240wpm_s_for_body": d4["reading_240wpm_s_for_body"], "margin_s": round(d4["fully_visible_s"] - d4["reading_240wpm_s_for_body"], 2),
               "panel_bottom_fraction": d4["panel_bottom_fraction"], "layout": "same CSS box, font size and position as round 3; only text-wrap: balance added to the paragraphs so the second line does not leave 'probe.' alone on a line",
               "removed_from_round3": ["A GLSL ray-traced Schwarzschild illustration.", "Voice and sound: placeholders.", "Sources: references dossier."],
               "traceability": s17["traceability"],
               "not_listed_for_budget": "computed items other than light paths (gravitational and Doppler shift, aberration, tidal scaling) are not listed; every illustrative item of brief.md lines 23-24 is listed",
               "text_matches_ledger_and_overlay_js": d4["text_found_in_overlay_js"]},
       "splice": {"frames_rendered_via_render_cjs": [1318, 1439], "frames_whose_png_changed": [changed[0], changed[-1]], "changed_count": len(changed), "frame_1318_is_black_cut_frame_unchanged": 1318 not in changed,
                  "frames_0_1317_pixel_identical_to_round3": not [f for f in changed if f < 1318], "method": "per-frame sha256 of all 1440 PNGs before (edit/round4-before.json) vs after the splice; plus a fresh re-render of frames 0, 700, 1150, 1290, 1300, 1310, 1317 with the new code compared byte-for-byte with the stored frames (all identical)",
                  "manifest": "manifest-960-1439.json entries for 1318-1439 replaced by the new render"},
       "measure_animatic": {"pass": AR["pass"], "failures": AR["failures"], "png_count": F["png_count"], "all_480x270": F["all_480x270"], "shot_id_matches_ledger_every_frame": F["shot_id_matches_ledger_every_frame"], "ring_in_frame": F["ring_in_frame"], "max_frame_diff_S15_S16": F["max_frame_diff_S15_S16_excluding_cuts"], "luma_step_S14_S15": F["luma_step_inside_S14_S15"], "sentence_boundary_check": AR["sentence_boundary_check"]},
       "regression_note": "D1, D2, N1, D3, N4 frames are all < 1318 or caption/ledger data and are byte-identical to round 3, so their round-3 measurements stand; measure_animatic.py re-ran them on the spliced set (above).",
       "handoff": "open_defects refreshed: D3, D4 and the S01 title item removed; N5, N6 added; D6-D11, N2, N3 stay carried over"}
(HERE / "edit/round4-fix-report.json").write_text(json.dumps(rep, indent=1) + "\n"); print(json.dumps(rep["splice"], indent=0)[:900]); print(rep["measure_animatic"]["pass"])
