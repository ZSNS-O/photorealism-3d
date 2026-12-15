"""BH-EDIT-01: writes edit/shot-ledger.json from the compact shot table below (frame-accurate, 24 fps, 1440 frames). Run: python3 edit/make_ledger.py"""
import json, math
FPS=24
# (id, start, end, chapter, beat, size, action, position, move, fov, heroes, graphics, sound, lines, claims, continuity, accept, tag)
S=[]
def shot(**k): S.append(k)
shot(id="S01-hook",start=0,end=78,chapter=None,beat="1 Hook",size="extreme wide, long lens",
 action="Slow push toward a distant, glowing black hole with a lensed disk; a question appears over the image and holds to the cut.",
 pos="~150-170 rs from the hole, 7 deg above the disk plane, azimuth 0.3 rad",move="very slow dolly-in (170 to 150 rs), tiny roll 0.02 rad",fov=[13,13],
 heroes=["black-hole","accretion-disk","starfield"],
 gfx=["film title card 'Falling Into a Black Hole' (centre, below the hole), 'A SHORT DOCUMENTARY' kicker; tag COMPUTED LIGHT PATHS (round 3 D5: the title no longer repeats the spoken question, which the caption carries)"],
 sound=["low space drone fades in from silence (0-1 s)","placeholder voice L01 starts 0.5 s"],lines=["L01"],claims=[],
 cont="Establishes the black hole's screen position (centre) and disk tilt (disk plane slightly above horizontal, bright approaching side on screen-left). S06/S08 keep the hole centred.",
 acc="Hole and lensed disk readable at 480x270; title text fully above the caption band; first frame fades from black.")
shot(id="S02-star",start=78,end=144,chapter="01 Origin",beat="2 Origin",size="wide-medium",
 action="A red supergiant fills the frame, convective surface visible; chapter card, label 'A red supergiant'.",
 pos="3.7 to 3.0 star radii from centre, 12 deg elevation, azimuth 0 to 0.35 rad",move="slow push-in with 0.35 rad orbit",fov=[50,50],
 heroes=["red-supergiant","starfield"],gfx=["chapter card 01 Origin (top-left)","label 'A red supergiant' (lower-left card)","tag ILLUSTRATION"],
 sound=["drone continues","soft low swell begins at 5 s"],lines=["L02"],claims=["C1"],
 cont="Star centre-frame, slightly right; the same framing orientation is kept through S03/S04 so the collapse reads as one event.",
 acc="Star surface granulation readable; star is red-orange (about 3000 K look); no on-screen mass or size number.")
shot(id="S03-collapse",start=144,end=192,chapter="01 Origin",beat="2 Origin",size="medium",
 action="Fuel runs out: the star shrinks rapidly and whitens as the core collapses.",
 pos="3.1 to 4.4 star radii, 12 deg elevation, azimuth 0.35 rad",move="dolly-out with small shake rising 0 to 0.004",fov=[50,50],
 heroes=["red-supergiant"],gfx=["card 'The fuel runs out and the core collapses'","tag ILLUSTRATION"],
 sound=["swell rises to a sub-bass pulse"],lines=["L02"],claims=["C1"],
 cont="Match cut of subject: star radius at S02 end equals S03 start; star size shrinks to a point by the S03/S04 cut.",
 acc="Star visibly collapses to a small bright point; no flash yet.")
shot(id="S04-supernova",start=192,end=240,chapter="01 Origin",beat="2 Origin",size="medium",
 action="Supernova flash and an expanding shell; 'SUPERNOVA' title then the lower card 'Some massive stars leave a black hole behind'.",
 pos="4.6 to 5.6 radii, 12 deg elevation, azimuth 0.4 rad",move="slow dolly-out with decaying shake",fov=[55,55],
 heroes=["supernova"],gfx=["big title SUPERNOVA (to 1.15 s into the shot)","card 'Some massive stars leave a black hole behind'","tag ILLUSTRATION"],
 sound=["impact at the flash, then a decaying low tail; brief near-silence at the cut"],lines=["L02"],claims=["C1"],
 cont="Flash peaks within the first 6 frames; shell dims toward the end so the hard cut to the galaxy lands on a quiet frame.",
 acc="Flash not clipped to flat white beyond 6 frames; shell filaments readable; both cards clear of the caption band.")
shot(id="S05-galaxy",start=240,end=354,chapter="02 Where and how big",beat="3 Where / how big",size="extreme wide",
 action="Face-on view of our galaxy; 'You are here' marker, then the central Sagittarius A* marker with its mass.",
 pos="height 44 to 14 units above the galaxy plane, offset (0.15h, h, 0.6h)",move="descending crane over the galaxy, 0.25 rad roll",fov=[46,46],
 heroes=["galaxy","starfield"],gfx=["chapter card 02 Where and how big","marker 'You are here / about 26,000 light-years away'","marker 'Sagittarius A* / about 4 million times the Sun's mass'","tag ILLUSTRATION"],
 sound=["spacious pad; soft rising tone as the camera descends"],lines=["L03"],claims=["C2"],
 cont="Galaxy centre is on the optical axis at the cut to S06, so the next shot reads as 'zooming into the centre'.",
 acc="Both markers readable and above the caption band; galaxy labelled as illustration.")
shot(id="S06-core",start=354,end=474,chapter="02 Where and how big",beat="3 Where / how big",size="wide",
 action="Arrival at the galactic centre: a black hole with a tilted, lensed disk against the star field; card repeats the mass.",
 pos="120 to 72 rs, elevation 48 to 30 deg, azimuth 0.2 to 0.55 rad",move="eased push-in with a gentle 0.35 rad azimuth drift",fov=[18,15],
 heroes=["black-hole","accretion-disk","starfield"],gfx=["tag COMPUTED LIGHT PATHS (round 3 D5: card removed, it repeated the caption; the S05 marker carries the mass)"],
 sound=["pad continues, low drone returns"],lines=["L03"],claims=["C2"],
 cont="Hole centred, as in S01; disk tilt differs (higher elevation) to show a new viewpoint without confusing screen direction.",
 acc="Disk and shadow readable; no claim beyond the safe wording for C2.")
shot(id="S07-scale",start=474,end=564,chapter="02 Where and how big",beat="3 Where / how big",size="top-down diagram shot",
 action="Looking straight down on the hole (disk hidden): dashed ring for Mercury's orbit and a ring for the event horizon, both to scale (Mercury's orbit = 4.9 horizon radii).",
 pos="38 to 34 rs, elevation 84 deg",move="near-static; very slow dolly-in",fov=[30,30],
 heroes=["black-hole","starfield"],gfx=["dashed ring 'Mercury's orbit (to scale)'","ring 'Event horizon (to scale)'","card 'The horizon is about a fifth of the Sun-to-Mercury distance'","tag COMPUTED LIGHT PATHS"],
 sound=["quiet; subtle tick as each ring draws"],lines=["L04"],claims=["C3"],
 cont="Disk is hidden so the rings are not confused with the disk; the lensed shadow is larger than the horizon ring and the card must not call the shadow the horizon (C3 do_not_say).",
 acc="Ring radii in ratio 4.9 : 1 (Mercury a=5.79e7 km vs r_s=1.18e7 km for 4.0e6 Msun, claims.json C3); labels clear of the caption band.")
shot(id="S08-anatomy",start=564,end=690,chapter="03 Anatomy",beat="4 Anatomy",size="medium",
 action="Close look at the shadow and disk; labels: dark shadow, far side of the disk bent over the top, underside bent into view.",
 pos="28 to 25 rs, elevation 6.5 to 9.5 deg, azimuth 0.25 rad",move="slow dolly-in (28 to 25 rs) with a small rise (6.5 to 9.5 deg) so the arched far side and the underside image stay in frame",fov=[32,36],
 heroes=["black-hole","accretion-disk"],gfx=["chapter card 03 Anatomy","three leader-line labels: 'Dark shadow', 'Far side of the disk', 'Underside'","tag COMPUTED LIGHT PATHS"],
 sound=["low pulse follows the camera rise"],lines=["L05"],claims=["C4"],
 cont="Hole stays centred; world up is screen up, as in S01/S06; the brighter (approaching) side is on screen-left, as in S01.",
 acc="Labels point at the right features at 480x270 (checked on frames 600, 640, 680); no label below the caption band; shadow never labelled 'event horizon'.")
shot(id="S09-edge-on",start=690,end=744,chapter="03 Anatomy",beat="4 Anatomy",size="medium close",
 action="Near edge-on orbit: one side of the disk visibly brighter than the other; card names relativistic Doppler beaming.",
 pos="30 to 26 rs, elevation 1.2 to 3 deg, azimuth 1.0 to 1.6 rad",move="orbit 0.6 rad around the hole with roll easing 0.16 to -0.04",fov=[40,40],
 heroes=["accretion-disk","black-hole"],gfx=["card 'Relativistic Doppler beaming / approaching gas looks brighter, receding gas dimmer'","tag COMPUTED LIGHT PATHS"],
 sound=["rising whoosh with the orbit"],lines=["L06"],claims=["C5"],
 cont="Orbit direction matches the disk spin so the bright side is the approaching side; disk spin direction is unchanged in S10.",
 acc="Brightness asymmetry visible; card readable and clear of the caption band.")
shot(id="S10-flyby",start=744,end=828,chapter="03 Anatomy",beat="4 Anatomy",size="close, wide lens fly-by",
 action="Skim just above the disk's inner region; speed and parallax convey fast orbital motion.",
 pos="11 to 8.8 rs, elevation 7.5 to 4.5 deg, azimuth 3.5 to 4.6 rad",move="curving fly-by, 0.18*sin roll",fov=[64,64],
 heroes=["accretion-disk","black-hole"],gfx=["tag COMPUTED LIGHT PATHS (round 3 D5: card removed, it repeated the caption)"],
 sound=["rushing air-like noise, panned; doppler-like pitch swoop"],lines=["L06"],claims=["C6"],
 cont="Camera moves with the disk's rotation direction; disk time-compressed (illustrative).",
 acc="No more than one camera move in the shot; card does not state 0.5c as the speed of all gas.")
shot(id="S11-small-bh",start=828,end=950,chapter="04 Size decides your fate",beat="5 Size decides your fate",size="medium",
 action="A small, stellar-mass black hole (disk hidden): a glowing probe falls toward it and is stretched into a thread.",
 pos="15 rs, elevation 10 deg, azimuth 0.8 rad (static)",move="locked-off camera; probe falls radially (tidal stretch factor 1+160/r^3, capped at 40)",fov=[34,30],
 heroes=["black-hole","probe"],gfx=["chapter card 04 Size decides your fate","probe label 'You (a probe)' then 'Spaghettification'","tag ILLUSTRATIVE - TIDES SCALE AS 1/r^3"],
 sound=["tension drone; stretching creak that rises in pitch"],lines=["L07"],claims=["C7"],
 cont="Probe falls screen-right to left toward the hole; keep that direction in S12.",
 acc="Stretch is clearly visible before the probe reaches the shadow; no mass number shown (C7 do_not_say).")
shot(id="S12-giant-bh",start=950,end=1014,chapter="04 Size decides your fate",beat="5 Size decides your fate",size="medium close",
 action="A giant black hole (full disk): the same probe falls past the shadow edge and stays round.",
 pos="9 rs, elevation 16 deg, azimuth 0.9 rad (static)",move="locked-off camera tracking the probe slowly (target drifts 2.4 to 1.2 rs)",fov=[44,38],
 heroes=["black-hole","accretion-disk","probe"],gfx=["probe label 'You (a probe)'","tag ILLUSTRATIVE - PROBE STANDS IN FOR A PERSON"],
 sound=["drone relaxes to calm; no stretch sound"],lines=["L07"],claims=["C7"],
 cont="Same fall direction as S11 (screen-right to left); probe stays spherical; do not imply long survival inside (C7 do_not_say).",
 acc="Probe visibly round while crossing the shadow edge; card clear of the caption band.")
shot(id="S13-watcher",start=1014,end=1104,chapter="05 Two points of view",beat="6 Two points of view",size="long lens, close",
 action="The distant friend's view: the probe slows, reddens and fades at the horizon while two clocks diverge.",
 pos="40 rs, elevation 9 deg, azimuth 5.2 rad",move="locked camera with slow telephoto push (FOV 30 to 17)",fov=[30,17],
 heroes=["probe","black-hole","accretion-disk"],gfx=["chapter card 05 Two points of view","card 'As you near the horizon' (carries the C8 detail the voice drops; round 3 D5)","clock panel: 'Your clock' vs 'Your clock, seen from far away'","tag ILLUSTRATIVE - PROBE STANDS IN FOR A PERSON"],
 sound=["tone that sinks in pitch and fades out as the probe dims"],lines=["L08"],claims=["C8"],
 cont="Cuts to a different place (distance 40 rs) but the same hole orientation as S01.",
 acc="Probe visibly reddens and dims; on-screen text says slow/red/fade, never 'stops forever' (C8 do_not_say).")
shot(id="S14-dive",start=1104,end=1170,chapter="06 The fall",beat="7 Crossing",size="first-person POV, wide",
 action="Your point of view: first-person dive toward the horizon with a HUD, then the horizon is crossed without any wall or flash.",
 pos="12.4 rs falling to 1 rs (horizon) at frame 1150, elevation 8 to 10 deg",move="dive with a geometric radius law (r = 12.4^(1-u'), u' an eased time; illustrative time law, the HUD speed is the free-fall value at each radius), shake rising to 0.012; after the crossing the camera starts a slow 3 s turn to look back along the infall path (turn runs from horizon_cross_frame+7 to +79 frames, finishing inside S15)",fov=[60,72],
 heroes=["black-hole","accretion-disk","starfield"],gfx=["chapter card 06 The fall","HUD: distance (rs), speed vs local static observer, horizon bar","banner 'Event horizon crossed' at frame 1150","tag COMPUTED LIGHT PATHS"],
 sound=["heartbeat-like pulse speeding up","at the crossing: the sound drops out for 0.5 s, no sting"],lines=["L09"],claims=["C8"],
 cont="Hard cut from S13: the viewpoint switches from the friend to you. Camera path continues unbroken into S15 (only the lens changes).",
 acc="HUD readable; crossing frame matches events.horizon_cross_frame; no flash or visible wall at the crossing.")
shot(id="S15-interior",start=1170,end=1254,chapter="06 The fall",beat="8 Inside and the end",size="wide, looking back",
 action="Inside the horizon (illustration): the whole outside universe is a shrinking, reddening circle behind you.",
 pos="inside the horizon, radius 0.92 to 0.57 rs (falling), looking back along the infall path",move="continuation of the dive path, ultra-wide lens",fov=[74,100],
 heroes=["starfield","black-hole"],gfx=["countdown 'TIME TO SINGULARITY, YOUR CLOCK' from about 0:26 (film time compressed)","tag ILLUSTRATION - VIEW INSIDE THE HORIZON"],
 sound=["muffled low drone; the outside sounds shrink to a thin high tone"],lines=["L10"],claims=["C9"],
 cont="Direct continuation of the S14 camera path; lens starts at 74 deg (S14 ends at 72) and widens to 100 deg so the cut is a continuation of the same move.",
 acc="Window visibly shrinks and reddens; countdown labelled as film-time compressed.")
shot(id="S16-singularity",start=1254,end=1318,chapter="06 The fall",beat="8 Inside and the end",size="tight, looking back",
 action="Closer on the shrinking window: the universe collapses to a point as the singularity is reached.",
 pos="radius 0.57 rs falling to 0 at frame 1318 (singularity_frame)",move="same path; lens narrows 42 to 22 deg (push-in on the window)",fov=[42,22],
 heroes=["starfield"],gfx=["countdown to 0:00","tag ILLUSTRATION - VIEW INSIDE THE HORIZON"],
 sound=["tone rises to a pinpoint and cuts at the singularity frame"],lines=["L10"],claims=["C9"],
 cont="Window centre stays on the optical axis; screen goes fully black at frame 1318.",
 acc="Image reaches black by the cut to S17; card does not claim a survivable trip.")
shot(id="S17-end",start=1318,end=1440,chapter="06 The fall",beat="8 Inside and the end",size="graphic end card",
 action="Black screen: 'SINGULARITY - Where known physics breaks down' and the fact/illustration disclosure.",
 pos="n/a (black)",move="static",fov=[60,60],
 heroes=[],gfx=["title SINGULARITY + subtitle","disclosure panel 'ABOUT THIS FILM' (22 words incl. title, round 4 text): 'Computed: light paths around the black hole. / Illustrative: star, supernova, galaxy, disk detail, interior view, time compression, the probe.'","credit line 'Three.js - WebGL2'"],
 sound=["silence; a distant low tone decays to nothing over the last 2 s"],lines=["L10"],claims=["C9"],
 cont="Fully black background; title and disclosure panel appear together at the cut (2-frame ramp) and hold to the last frame, 5.0 s fully visible (f1320-1439).",
 acc="Disclosure panel at most 25 words, fully visible at least 5.0 s, above the caption band; holds to the last frame.")

REV={"S11-small-bh":{"round":2,"defect":"D3","old":{"start":828,"end_exclusive":912},"new":{"start":828,"end_exclusive":950},"reason":"cut moved to the sentence boundary of line L07: sentence 1 ('...tides stretch you like spaghetti before the horizon.') is audible until 39.31 s, sentence 2 ('At a giant one, you cross it intact.') starts 39.86 s; the silence between them (measured in animatic/L07.wav, RMS < 1 % FS) is 39.31-39.86 s; new cut frame 950 = 39.583 s is inside it (old cut 912 = 38.0 s was 1.3 s before the end of the spaghetti sentence)"},
     "S12-giant-bh":{"round":2,"defect":"D3","old":{"start":912,"end_exclusive":1014},"new":{"start":950,"end_exclusive":1014},"reason":"see S11-small-bh revision; S12 end unchanged"}}
REV["S16-singularity"]={"round":3,"defect":"D4","old":{"start":1254,"end_exclusive":1332},"new":{"start":1254,"end_exclusive":1318},"reason":"S16/S17 boundary moved 1332 -> 1318 (55.50 s -> 54.917 s) so the disclosure panel can be fully visible for 5.0 s; singularity_frame moved with it (1332 -> 1318). Evidence (animatic/L10.wav RMS envelope, silence < 1 % FS): L10 is one sentence; its clause break after 'Sagittarius A-star,' is a 0.49 s silence at 54.91-55.40 s; frame 1318 = 54.917 s is the first frame of that silence, so the cut falls between the clauses 'and for a black hole as big as Sagittarius A-star,' and 'the fall lasts only about half a minute of your own time.' (the old cut 1332 = 55.50 s was 0.10 s after the silence ended, i.e. inside the next clause's first word). Shorter S16 = 2.67 s (>= 2 s).","cards_removed_D5":"card 'For Sagittarius A*: about half a minute of your own time' (repeated the voice/caption)"}
REV["S17-end"]={"round":3,"defect":"D4","old":{"start":1332,"end_exclusive":1440},"new":{"start":1318,"end_exclusive":1440},"panel_words_including_title":22,"panel_text":["ABOUT THIS FILM","Computed: light paths around the black hole.","Illustrative: star, supernova, galaxy, disk detail, interior view, time compression, the probe."],"credit_line":"Three.js - WebGL2 (2 words, outside the 22)","fully_visible_frames":[1320,1439],"fully_visible_s":5.0,
 "round4_D12":"panel text replaced (text-only; layout, size, hold and boundaries unchanged). Round 3 text ('A GLSL ray-traced Schwarzschild illustration. / The view inside the horizon is illustrative. / Voice and sound: placeholders. / Sources: references dossier.') dropped: it did not state the brief's boundary and two lines were production notes.",
 "traceability":{"Computed: light paths around the black hole":"brief.md lines 21-22 ('Computed: light paths through Schwarzschild spacetime (photon orbit equation), gravitational + Doppler shift of the disk, aberration for the infalling camera, tidal-stretch factor scaling ~ 1/r^3'); shortened to 'light paths' for the 5.0 s / 240 wpm budget (Doppler/gravitational shift, aberration and tidal scaling are computed too but not listed)","Illustrative: star":"brief.md line 23 ('star surface'); shown in S02-S03","supernova":"brief.md line 23; S04","galaxy":"brief.md line 23; S05","disk detail":"brief.md line 23 ('disk turbulence and brightness'); shown on every disk shot","interior view":"brief.md line 23 ('the view inside the horizon'); S15-S16, tagged ILLUSTRATION - VIEW INSIDE THE HORIZON","time compression":"brief.md line 24 ('time compression of orbital motion'); the dive law is illustrative and the countdown says 'film time compressed' (S15-S16)","the probe":"brief.md line 24 ('the falling probe standing in for a person'); S11-S13 labels 'You (a probe)'"},
 "cards_removed_D5":"none in S17"}
D5={"S01-hook":"title text changed from the spoken question to the film title 'Falling Into a Black Hole'",
 "S06-core":"card 'Sagittarius A*: about four million times the Sun's mass' removed",
 "S10-flyby":"card 'In the inner disk, gas can circle at around half the speed of light' removed",
 "S11-small-bh":"card 'A small, stellar-mass black hole: tides stretch you like spaghetti' removed",
 "S12-giant-bh":"card 'A giant black hole: you cross the horizon intact' removed",
 "S13-watcher":"card text 'A distant friend sees you slow down, turn red and fade' replaced by 'As you near the horizon' (the C8 detail the voice drops)",
 "S14-dive":"card 'Your clock keeps ticking normally' removed",
 "S15-interior":"card 'Inside, every path leads inward' removed",
 "S16-singularity":"card 'For Sagittarius A*: about half a minute of your own time' removed"}
for k,v in D5.items(): REV.setdefault(k,{})["round3_D5"]=v+"; the removed text repeated the burned caption (or the voice) at the same moment; captions kept"
shots=[]
prev=0
for s in S:
    assert s["start"]==prev, (s["id"],s["start"],prev)
    prev=s["end"]
    f0,f1=s["fov"]; fm=lambda f: 12.0/math.tan(math.radians(f)/2)
    shots.append({"id":s["id"],"start":s["start"],"end_exclusive":s["end"],"frames":s["end"]-s["start"],
      "duration_s":round((s["end"]-s["start"])/FPS,3),"chapter":s["chapter"],"beat":s["beat"],"shot_size":s["size"],"action":s["action"],
      "camera":{"position":s["pos"],"move":s["move"],"fov_deg":s["fov"],"fov_note":"vertical FOV, interpolated with smoothstep across the shot","focal_length_mm_full_frame_equiv":[round(fm(f0),1),round(fm(f1),1)]},
      "heroes":s["heroes"],"graphics":s["gfx"],"sound_cues":s["sound"],"narration_lines":s["lines"],"claims":s["claims"],
      "continuity":s["cont"],"acceptance":s["acc"],**({"revision":REV[s["id"]]} if s["id"] in REV else {})})
assert prev==1440
led={"production_id":"bh-doc","task_id":"BH-EDIT-01","status":"animatic draft - NOT locked; lock requires independent review",
 "fps":24,"total_frames":1440,"duration_s":60.0,"aspect":"16:9","proxy_resolution":[480,270],"final_resolution":[1920,1080],
 "frame_convention":"start inclusive, end_exclusive, frame 0 starts at t=0; shot i ends exactly where shot i+1 starts",
 "events":{"horizon_cross_frame":1150,"singularity_frame":1318,"note":"read by scene/doc.js; the dive camera reaches r=1 rs at horizon_cross_frame and r=0 at singularity_frame"},
 "transitions":"hard cuts only, one fade-in from black over the first 12 frames; no dips, wipes or dissolves (brief: avoid excessive transitions)",
 "caption_band":{"top_fraction":0.80,"rule":"every graphic stays above 80% of frame height; captions sit below"},
 "beat_timing_note":"Brief beat times are approximate. Narration is written from claims.json narration_safe_wording (about 52 s of speech at speed 1.25), so the beat starts move: brief 4/12/18/28/37/45/50 s -> ledger beat 2 at 3.25 s, beat 3 at 10.0 s, beat 4 at 23.5 s, beat 5 at 34.5 s, beat 6 at 42.25 s, beat 7 at 46.0 s, beat 8 at 48.75 s (beat 3 is about 5 s longer than the brief because C2 and C3 are both narrated there).",
 "shots":shots}
import pathlib
json.dump(led,open(pathlib.Path(__file__).resolve().parent/'shot-ledger.json','w'),indent=1,ensure_ascii=False)
print(len(shots),[ (x["id"],x["frames"]) for x in shots])
