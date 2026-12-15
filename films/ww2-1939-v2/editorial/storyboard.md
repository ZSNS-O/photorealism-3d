# Storyboard and cut logic: 1939 documentary (run ww2-1939-v2, task T3-ANIMATIC)

Status: author draft by the W-C editorial worker. Not approved. All frame numbers are at 24 fps, 0-2879, end-exclusive per shot. Shot ledger: `shot-ledger.json` (the machine-readable source of these numbers).

## Global rules

- Screen-direction rule for the whole film: west is screen-left, east is screen-right. German movement is generally toward the east, i.e. screen-right (gun fire, bomber flight, tank column, the west arrow on the map); the Western Allies' response in S08 enters from screen-left. Exception: converging map arrows (the north arrow comes down and the south arrow comes up into Poland), which cannot all run left to right.
- No human figure or hand in any shot; vehicles are closed-hatch; the staged Gleiwitz raid is sound plus a window flicker only.
- No national insignia (swastika, Balkenkreuz, naval ensign or flag emblem, tactical markings) on any ship, aircraft or vehicle. Deliberate reconstruction choice (orchestrator decision 2026-12-15, brief: no insignia as decoration), disclosed in CREDITS.md and the delivery description, not on the 4 s end card.
- Lighting progression: S04 night (moonlit) -> S05 pre-dawn -> S06 pre-dawn (same state) -> S07 early dawn (same or slightly brighter): the film never gets darker or colder from S06 to S07 and never shows morning sun. Solar elevations: S05 Danzig 04:45 CET -1.6 deg; S06 Wielun 04:45 CET -2.6 deg; S07 about -2.5 to -1.5 deg (approximate calculation, `runs/ww2-1939-v2/animatic/solar_check.log`). S04's moon is nearly full (age about 16.5 d), not a half moon.
- At most two on-screen text cards at once; the final card is one short line held 4 s; credits and disclosures are in `CREDITS.md`.
- Reconstruction cards (frames given per shot) label every 3D shot as a rebuild from references, not footage. Map shots carry a schematic-map card (modern coastlines, no borders).
- Free-source rule (user, 2026-12-15): only procedural, CC0 or public-domain assets appear. The downloaded third-party models are dropped: the dive bomber is `procedural:ju87` and the light tank is `procedural:panzer1` (Panzer I Ausf. B), both reference-based; the Panzer II background model is not used.
- Vehicle distance floors from the vehicle review: Ju 87 never closer than 60 m (hero from 120 m; planned 840-1,110 m); Panzer I 15-25 m from camera, nothing under 8 m; battleship never closer than 150 m (planned 260 -> 250 m). No close-ups of any vehicle.
- Map shots (S01, S03, S08): flat paper cut-out land, no relief; the assembler calls `setLabelYaw` with the camera bearing (see each map shot).
- Staged/propaganda photographs (the Danzig border re-enactment) and photographs with identifiable people are study references only: they never appear on screen and are not imitated.
- Narration voice: Kokoro-82M (Apache-2.0), voice bf_emma, synthesized locally (orchestrator decision 2026-12-15; the earlier espeak-ng placeholder is superseded). Narration text and onsets are unchanged. Each line ends at least 0.4 s before its shot's cut (measured in `runs/ww2-1939-v2/animatic/vo/vo-timing.json`).
- Cuts: hard cuts where the action/subject changes, dissolves where light or an object carries over (S01-S02 and S07-S08), one dip to black for the change from day to night (S03-S04), and the closing fade. No other transitions or effects.

## Cut map

| Cut | Frame | Type | Logic |
|---|---|---|---|
| S01_europe -> S02_munich | 384 | cross-dissolve (12 fr) | Light match: the warm pin glow / lamp pool dissolves into the warm desk-lamp pool of S02 (both are the same warm tungsten colour; the S02 key lamp sits upper-left of frame and the S01 lamp pool is centred over the map). 6-frame handles each side are rendered outside the ledger range; ledger ranges do not overlap. |
| S02_munich -> S03_pact | 720 | hard cut (0 fr) | Graphic match: the pale sheet rectangle in the lower frame (S02 last frame) cuts to the pale map sheet filling the lower frame of S03. Hard cut: interior still life to schematic map is a change of subject, not of action. Audio: clock hush crossfades to map-room tone over 12 frames. |
| S03_pact -> S04_gleiwitz | 1056 | dip to black (12 fr) | Day/diplomacy to night/operation: a 12-frame dip (6 out, 6 in) marks the change of time and place; wind ambience of S04 fades in over the dip. The map's red pin dims to black as the last picture element. |
| S04_gleiwitz -> S05_westerplatte | 1392 | hard cut (0 fr) | Graphic/audio match: tower's red lamp at the top centre cuts to the ship's masthead at the same screen position against a pre-dawn sky; the wind bed cuts to a sea bed (same low-frequency noise colour, so the cut reads as continuous night-into-dawn). |
| S05_westerplatte -> S06_wielun | 1824 | hard cut (0 fr) | Cut on the smoke: S05's last frame is smoke crossing screen-right; S06's first frame is clean pre-dawn sky with the first aircraft entering from screen-left. Audio bridge: gun-tail overlapped by the first engine drone (J-cut, 14 frames). |
| S06_wielun -> S07_border | 2160 | hard cut (0 fr) | Hard cut from the smoke-filled skyline to the misty dawn road; a graphic match of a vertical smoke column to the vertical barrier post (S07) is a goal, to be verified in the preview, not an acceptance criterion. Audio: fire/wind bed cuts to a low engine rumble. |
| S07_border -> S08_war | 2496 | cross-dissolve (12 fr) | Match dissolve: the inset map of S07 (three arrows N/W/S) grows to full frame as it dissolves into S08's full-screen map in the same arrow state; engine rumble crossfades to the map-room tone. |

## Narration timing (measured)

| Line | Shot | Starts (s) | Duration (s) | Ends (s) | Shot cut (s) | Margin (s) | wpm |
|---|---|---|---|---|---|---|---|
| S01 | S01_europe | 2.00 | 10.057 | 12.057 | 16.0 | 3.943 | 150 |
| S02 | S02_munich | 17.00 | 11.986 | 28.986 | 30.0 | 1.014 | 160 |
| S03 | S03_pact | 31.00 | 11.849 | 42.849 | 44.0 | 1.151 | 160 |
| S04 | S04_gleiwitz | 44.80 | 9.649 | 54.449 | 58.0 | 3.551 | 160 |
| S05a | S05_westerplatte | 58.80 | 7.471 | 66.271 | 76.0 | 9.729 | 160 |
| S05b | S05_westerplatte | 67.30 | 7.715 | 75.015 | 76.0 | 0.985 | 160 |
| S06a | S06_wielun | 76.80 | 7.510 | 84.310 | 90.0 | 5.690 | 150 |
| S06b | S06_wielun | 86.40 | 2.323 | 88.723 | 90.0 | 1.277 | 150 |
| S07 | S07_border | 91.50 | 6.578 | 98.078 | 104.0 | 5.922 | 150 |
| S08 | S08_war | 105.00 | 11.077 | 116.077 | 120.0 | 3.923 | 150 |

## S01_europe  (frames 0-383, 16.00 s)

**Beat.** Europe, summer 1939; Germany rearmed, Austria absorbed.  **Emotional beat.** Quiet, factual unease: a large calm picture of Europe with the first two lights coming on.

**Action.** Flat paper cut-out map of Europe on a dark wooden table (modern coastlines, no political borders, no relief) lit by one warm hanging lamp. Capitals are labelled; Berlin lights at the narrated 'Germany', Vienna at 'Austria'. Camera cranes down and pushes in from the Atlantic toward Central Europe.

**Camera.** 35 mm equiv, 9.0 -> 4.2 (model-world metres: proxy map table is about 22 x 13 m, 1 degree latitude = 0.32 m). Slow crane-down plus push-in over 16 s with ease-in/ease-out (no constant-speed move); starts SW of Britain looking ENE, ends 4.6 m from the table over Berlin/Vienna. No shake (it is a locked-off model camera). Framing: Wide establishing (Western/Central Europe plus Britain and Scandinavia) resolving to a medium on Germany/Central Europe; Berlin at the lower-right third, Vienna just below it.

**Narration.** "Europe, 1939. Under Hitler, Germany had rearmed, and in March 1938 it had annexed Austria." (starts 2.00 s = frame 48)

**Frame-by-frame intent.**

- f0-36: Fade up from black; lamp pool on the western map edge; only the sea paper and Britain readable.
- f36-132: Crane-down begins; capitals' labels fade in one every ~0.5 s (London, Paris, Rome, Warsaw, Moscow) in neutral ink; title card 'EUROPE | 1939' frames 24-96.
- f132-267: Berlin pin lights at 'Germany'; the push-in accelerates gently; Germany reads as the lit centre. No border line; only a soft warm glow around the pin.
- f267-289: Vienna pin lights at 'Austria', 4 pin-widths below Berlin; the two glows overlap slightly.
- f289-384: Settle: camera eases to a stop over Berlin/Vienna; hold 3.3 s of silence under the pad so the viewer reads the map; fade of the lamp begins to bridge into S02's lamp.

**Key frames.**

- first (f0): Near black; faint warm lamp pool on Atlantic/Britain.
- middle (f192): Berlin lit, push-in half done; Europe from Scandinavia to the Alps; labels neutral.
- last (f383): Berlin and Vienna pins lit warm, camera over Central Europe at 4.2 m, lamp pool centred.

**Cut logic.** Out of S01_europe: cross-dissolve (12 frames). Light match: the warm pin glow / lamp pool dissolves into the warm desk-lamp pool of S02 (both are the same warm tungsten colour; the S02 key lamp sits upper-left of frame and the S01 lamp pool is centred over the map). 6-frame handles each side are rendered outside the ledger range; ledger ranges do not overlap.

**Continuity.** Opening shot: establishes the warm lamp-lit map-table world reused in S03 and S08. Pin colours: Berlin red, Vienna orange, other capitals unlit neutral. Same lamp direction as S03/S08. West on screen-left. Final state (Berlin and Vienna pins warm, camera over Central Europe) is the hand-off to S02's warm lamp pool.

**Map label rule.** The scene assembler calls the map api `setLabelYaw(bearingDeg)` with the camera's look bearing (and again every frame while the bearing changes) so labels read upright and do not overlap; the map is built with `buildMapTable({worldScale: LEDGER_WORLD_SCALE = 2.963})`, so the camera heights above apply unchanged. The land is a flat paper cut-out (no relief).

**Proxy vs plan.** Proxy (film.js) camera: 32 deg vertical FOV = 35.3 mm equiv, path [-2,9,9] -> [0.8,4.2,4.6] looking at Berlin: matches the plan closely. Proxy also bakes a 0.5 s dip-to-black into every shot start/end, which the plan does not use here (dissolve).

## S02_munich  (frames 384-719, 14.00 s)

**Beat.** Munich Agreement, Sudetenland, then the rest of Czechoslovakia.  **Emotional beat.** Intimate and slightly hollow: a promise on paper, then the light going out of it.

**Action.** A typewritten agreement-style document showing the real, legible published text of the Munich Agreement (public-domain treaty text) with abstract signature scribbles (not reproductions of any real signature; no insignia) lies on a worn wooden desk under a warm desk-lamp pool; an inkwell/stationery set and an unlit oil lamp sit at the edge of frame. Camera creeps in on the sheet. At the narrated 'In March 1939' the lamp slowly sags and the room cools, and the camera eases back so the sheet is left at the edge of the light.

**Camera.** 70 mm equiv, 0.55 -> 0.32 above the desk top surface, then easing back to 0.45 (heights are relative to the desk top; WoodenTable_01 is 0.549 m high per the catalog bbox Y, 0.657 m deep). Slow dolly-in on a low slider for 8.5 s (ease-out), then a slower dolly-out/pull-back of about 0.15 m while the lamp dims; shallow depth of field (about f/2.8 equivalent), focus on the sheet's upper third, no handheld shake. Framing: Close tabletop: the document fills the lower two thirds, desk lamp and stationery soft in the upper-left; camera 3/4 to the sheet at about 35 deg down.

**Narration.** "In September 1938, the Munich Agreement let Germany annex the Sudetenland. In March 1939, it seized the rest of Czechoslovakia." (starts 17.00 s = frame 408)

**Frame-by-frame intent.**

- f384-408: Dissolve arrives on the sheet already in the lamp pool; clock tick starts; reconstruction card at 396-480, then 'MUNICH | SEPTEMBER 1938' at 456-552 (at most two cards at once).
- f408-558: Dolly-in from 0.55 m toward the sheet's heading; dust motes drift through the lamp cone; the stationery set slides slowly out of frame left (parallax).
- f552-618: At 'In March 1939' the lamp sags and the clock stops; the camera begins its slow pull-back; card changes to 'MARCH 1939'.
- f618-720: Pull-back ends with the sheet at the lower edge of a shrinking pool of light; hold 1.2 s after the VO ends.

**Key frames.**

- first (f384): Sheet in the lamp pool, lamp and stationery soft upper left; camera 0.55 m high.
- middle (f552): Camera closest (0.32 m); sheet text legible and sharp, abstract signatures visible, lamp bright.
- last (f719): Lamp dimmed, cool rim light on desk edge, sheet at lower frame edge, room near black.

**Cut logic.** Out of S02_munich: hard cut (0 frames). Graphic match: the pale sheet rectangle in the lower frame (S02 last frame) cuts to the pale map sheet filling the lower frame of S03. Hard cut: interior still life to schematic map is a change of subject, not of action. Audio: clock hush crossfades to map-room tone over 12 frames.

**Continuity.** Same warm tungsten colour as S01's lamp so the dissolve reads as the same light. The key lamp is upper-left of frame throughout (framing, lighting and continuity agree); the pale rectangle of the sheet is the graphic anchor handed to S03's map sheet. No figures or hands in frame. The sheet carries the real, legible published agreement text (orchestrator decision 2026-12-15: accurate text, not greeked) with abstract, seeded signature scribbles; it is a labelled reconstruction prop and is never presented as the signed original.

**Asset note.** `procedural:munich_document` carries the real published agreement text (legible, public-domain treaty text) and abstract seeded signatures; it is labelled a reconstruction, never the signed original.

**Proxy vs plan.** Proxy desk camera is 30 deg vertical FOV = 37.8 mm equiv (plan is 70 mm): the proxy reads wider and shows more desk than planned; its pen animation, green lamp shade and AGREEMENT text card are not part of the plan.

## S03_pact  (frames 720-1055, 14.00 s)

**Beat.** Molotov-Ribbentrop Pact, 23 Aug 1939; secret protocol.  **Emotional beat.** Cold, procedural: two lines drawn on a map, quietly.

**Action.** Return to the map table, now low and lateral. A schematic line is drawn from Berlin to Moscow (the pact); at 'secret protocol' a second, schematic dividing line is drawn through Eastern Europe. Camera tracks left to right from Berlin to Moscow, then pushes toward Warsaw.

**Camera.** 40 mm equiv, 6.0 -> 3.2 (model-world metres, map about 22 x 13 m). Lateral track Berlin -> Moscow (screen-left to screen-right) with ease-in/out over about 9 s, then a 4 s push-in and descend toward Warsaw; 55 deg down-angle flattening to 45 deg. Framing: Medium-wide on the Berlin-Moscow corridor; Berlin lower-left, Moscow upper-right; Warsaw lands at frame centre at the end of the move.

**Narration.** "On 23 August 1939, Germany and the Soviet Union signed the Molotov-Ribbentrop Pact. Its secret protocol divided Eastern Europe." (starts 31.00 s = frame 744)

**Frame-by-frame intent.**

- f720-756: Cut lands on the pale map sheet, camera low over Berlin; Berlin pin already lit.
- f756-840: Camera tracks screen-right; the pact line draws from Berlin to Moscow; Moscow pin lights at 744-780.
- f840-931: Moscow card fades; camera continues right then begins to descend; line pulses once.
- f931-1015: Dividing line draws through Eastern Europe with the stamp thump; Warsaw pin lights white as the push-in nears Warsaw.
- f1015-1056: Hold on Warsaw with the dividing line complete; 0.5 s of near silence.

**Key frames.**

- first (f720): Low view over Berlin, pale map sheet fills lower frame.
- middle (f888): Pact line complete Berlin-Moscow, camera mid-track near the Baltic.
- last (f1055): Warsaw at frame centre, dividing line complete, lamp pool soft.

**Cut logic.** Out of S03_pact: dip to black (12 frames). Day/diplomacy to night/operation: a 12-frame dip (6 out, 6 in) marks the change of time and place; wind ambience of S04 fades in over the dip. The map's red pin dims to black as the last picture element.

**Continuity.** Same lamp, same wood and paper, same screen direction (west left, east right) as S01. Pin states: Berlin red (lit from S01), Moscow orange lit by frame ~744, Warsaw white lit at the end. S01 labels remain neutral.

**Map label rule.** The scene assembler calls the map api `setLabelYaw(bearingDeg)` with the camera's look bearing (and again every frame while the bearing changes) so labels read upright and do not overlap; the map is built with `buildMapTable({worldScale: LEDGER_WORLD_SCALE = 2.963})`, so the camera heights above apply unchanged. The land is a flat paper cut-out (no relief).

**Proxy vs plan.** Proxy map camera is 32 deg vertical = 35.3 mm (plan 40 mm), path [B+1,6,6] -> [Warsaw-0.4,3.2,Warsaw+3.2]: close to plan. Proxy pact-line timing (local 1.5-5 s) and split (local 7-10.5 s) start before the planned VO onsets; construction must retime the split to frame 931.

## S04_gleiwitz  (frames 1056-1391, 14.00 s)

**Beat.** Staged Gleiwitz 'attack', night of 31 Aug.  **Emotional beat.** Unease: a calm, ordinary night with something wrong in it.

**Action.** Night (nearly full moon). A single lit window in a small radio-station building at the foot of the 112 m timber radio tower; wind in grass. Camera tilts up the tower to the red aviation lamp. After the narration, three distant pistol-like pops are heard and the window flickers (a staged attack, no people shown); then wind and silence.

**Camera.** 28 mm equiv, 1.7 (tripod at eye height), 80 m from the tower base. Locked-off for 4 s on the building and window (frames 1056-1164), then a slow fluid-head tilt-up from frame 1164 to about 1300 (ease-in/out) from 0 to about 38 deg above horizon, ending with the lantern and red lamp at top centre; no dolly. Framing: Low wide: building and window lower-left third, tower tapering to the upper right; the whole tower never fits one frame at the start (112 m at 80 m subtends 54 deg), so the scale is read by tilting; at the final 38 deg tilt (frame spans 18-58 deg elevation) the lantern box and red lamp are inside the frame.

**Narration.** "On the night of 31 August, the SS staged a false-flag attack on the Gleiwitz radio station, as a pretext for war." (starts 44.80 s = frame 1075)

**Frame-by-frame intent.**

- f1056-1068: Dip from black into a night field; tilt not yet begun.
- f1068-1164: Building with lit window at lower left, tower silhouette rising behind; cards at 1068-1224 (at most two at once).
- f1164-1300: Tilt-up begins around 1164 and continues past the platforms; crossing platforms at 40.4/55.3/80 m marks scale; moonlight edge-lights the larch.
- f1300-1307: VO line ends as the lantern box and red lamp enter the upper third.
- f1331-1392: After a 1 s pause three distant pops; window flicker; camera stops; wind and the red lamp blink; hold to the cut.

**Key frames.**

- first (f1056): Dark; building and window at lower left, tower silhouette.
- middle (f1224): Camera tilting, second platform and bracing in moonlight.
- last (f1391): Lantern box and red lamp at top centre, deep blue sky.

**Cut logic.** Out of S04_gleiwitz: hard cut (0 frames). Graphic/audio match: tower's red lamp at the top centre cuts to the ship's masthead at the same screen position against a pre-dawn sky; the wind bed cuts to a sea bed (same low-frequency noise colour, so the cut reads as continuous night-into-dawn).

**Continuity.** The moonlit night grade (cool blue, brightest shadows of the film's dark shots) is the film's only full-night shot; S05's pre-dawn follows it. In the last frame the tower's vertical axis runs through frame centre and the aviation lamp is at top centre: S05 opens with a ship mast top at the same screen position (graphic match). No figures: the staged 'attack' is conveyed only by sound and a window flicker. Pistol pops are quiet and far away: documentary restraint, no action-movie shots.

**Proxy vs plan.** Proxy tower camera is 40 deg vertical = 27.8 mm equiv from [30,2.2,55] tilting up: close to the plan's 28 mm but it is 60 m away and the proxy tower is a plain white lattice, the sky is a black star field and the 'window flicker' is at local 9-10.3 s. Plan moves the pops after the VO; sound.py has them at 53.0/54.2/54.5 s and needs retiming to frames 1331/1351/1358.

## S05_westerplatte  (frames 1392-1823, 18.00 s)

**Beat.** 04:45, 1 Sep: Schleswig-Holstein fires on Westerplatte.  **Emotional beat.** Held breath, then a flat, matter-of-fact violence: the calm is the point.

**Action.** Pre-dawn harbour mouth at Danzig, sun still below the horizon. The battleship (procedural, built from the two Westerplatte references) lies calm with funnel haze, bow pointing screen-right toward the Westerplatte peninsula in the far distance. The picture stays still through the two narrated sentences; on the words 'opened fire' (frame 1716) the forward turret fires the first salvo; the aft turret follows 44 frames later; far shell impacts and smoke rise on the peninsula.

**Camera.** 50 mm equiv, 4.0 (quay level), about 260 m from the ship's beam, creeping to about 250 m. Locked tripod on the quay for frames 1392-1715 (13.5 s hold, only the ocean moves); at the first salvo a slow dolly creep of about 10 m over the remaining 4.5 s with ease-in (no push before it, so the flash lands on a still frame); 2-frame recoil nudge at each salvo, no other shake. Framing: Medium-wide on the ship, hull length filling ~70% of the frame width (127.6 m at 260 m ~ 28 deg of 39.6 deg hFOV); bow toward screen-right, peninsula in the right third at far distance; horizon on the lower third. Distance floor 150 m (vehicle review): planned distances 260 -> 250 m are within it.

**Narration.** "On 25 August, the battleship Schleswig-Holstein arrived at Danzig on a courtesy visit." (starts 58.80 s = frame 1411) / "At about 4:45 on 1 September, she opened fire on the Polish garrison at Westerplatte." (starts 67.30 s = frame 1615)

**Frame-by-frame intent.**

- f1392-1411: Cut lands on the still ship and the pre-dawn sky; mast tops at the top of frame match S04's red lamp position (a goal, to be verified in the preview).
- f1411-1591: VO S05a over the calm ship; reconstruction card 1404-1488 then place-only card 'DANZIG' 1440-1536; the camera does not move.
- f1591-1615: About 1.4 s of sea bed alone, then VO S05b begins; the ship is still.
- f1615-1716: VO S05b: 'At about 4:45 on 1 September, she'; date card 1615-1711; funnel haze and swell only.
- f1716-1750: Salvo 1 on 'opened fire': flash, recoil nudge, smoke; the lens creep begins.
- f1750-1760: Impacts and smoke columns rise on the peninsula; label 'WESTERPLATTE' from 1728.
- f1760-1824: Salvo 2 from the aft turret, a second smoke bank drifts screen-right; the gun tail fades; last frame: smoke crossing frame left to right.

**Key frames.**

- first (f1392): Pre-dawn, ship centred-left, masts at top, calm sea, east glow at right.
- middle (f1716): Salvo 1: flash and smoke from the forward turret, hull lit orange for a few frames.
- last (f1823): Smoke drifting across the right half, ship still in left third, glow low.

**Cut logic.** Out of S05_westerplatte: hard cut (0 frames). Cut on the smoke: S05's last frame is smoke crossing screen-right; S06's first frame is clean pre-dawn sky with the first aircraft entering from screen-left. Audio bridge: gun-tail overlapped by the first engine drone (J-cut, 14 frames).

**Continuity.** Screen direction: guns and fire go screen-right (rule). The peninsula is always at screen-right; same waterline and tidal haze throughout. Smoke from the salvos drifts screen-right, so the last frame carries smoke across the frame left to right into S06. Light: S05 is the 04:45 civil-twilight reference that S06 and S07 continue (see global lighting_progression). No ensign, flag emblem, turret marking or other national insignia on the ship.

**Asset and distance constraints.** Ship: `procedural:schleswig_holstein` (reference-based, no third-party mesh). Distance floor 150 m: every planned S05 distance (about 260 m, creeping to about 250 m) is within it, and at 150 m a 50 mm lens no longer frames the whole hull.

**Proxy vs plan.** Proxy S05 camera is 36 deg vertical = 31.2 mm equiv from [70,3.5,60] (looking toward -x/-z): planned 50 mm from the quay gives a tighter, more dignified ship. Proxy ship has two funnels and a flat grey hull (proxy geometry: not the reference build) and its salvo times (local 4.0/4.6/9.2/9.8/14.0 s) differ from the plan (first salvo local 13.5 s, the words 'opened fire').

## S06_wielun  (frames 1824-2159, 14.00 s)

**Beat.** Dive-bomber raid on Wielun.  **Emotional beat.** Dread, then sober aftermath: restraint instead of spectacle.

**Action.** Pre-dawn over a small town (procedural masonry houses, hipped roofs, a baroque twin-tower church silhouette) seen from 800-1,100 m. Three Ju 87 dive bombers enter frame top-left already in their dive and fly screen-left to screen-right, release, and pull out. The bombs burst between the houses after the narration of the raid; smoke columns rise across the skyline; the aircraft leave frame top-right as the camera tilts down to the roofline.

**Camera.** 135 mm equiv, 1.7 (tripod at the south edge of the town), aircraft kept 840-1,110 m from camera (hero from 120 m; hard floor 60 m, never closer). Fluid-head tele follow of the lead aircraft, pre-aimed at bearing -20 deg / elevation +64 deg (empty sky at frame 1824): follow in bearing -20 -> +7 deg (max 6.5 deg/s) and elevation +64 -> +20 deg (max 9 deg/s) from frame 1843 to 1987, then leave the aircraft and tilt down to the roofline (+20 -> +4 deg, 7.5 deg/s) over frames 1987-2038 so the bursts are in frame while the aircraft pull out and exit the top of frame; focal length fixed (no zoom); eased starts/stops, no shake. Framing: Sky-led tele frame (135 mm: 15.2 x 8.5 deg): the lead Ju 87 is 4.7-6.2% of frame width (60-80 px at 1280); wingmen about 60 m to its left, 1.3 s behind; after the tilt down the skyline and church silhouette sit in the lower third with the bursts.

**Narration.** "At about the same time, German Ju 87 dive bombers attacked the Polish town of Wieluń." (starts 76.80 s = frame 1843) / "Many civilians were killed." (starts 86.40 s = frame 2074)

**Frame-by-frame intent.**

- f1824-1843: Cut on clean pre-dawn sky (camera pre-aimed up at +64 deg); sound bridge from S05.
- f1843-1920: The first Ju 87 enters top-left already in its dive; the echelon follows 1.3 s apart; cards at 1836-1980.
- f1920-1987: Tele follow down the dive: the lead aircraft descends, drifts right, releases at frame 1953 and begins its pull-out; siren rises; VO names the aircraft and the town.
- f1987-2038: The camera leaves the aircraft (which pull out and exit top-right) and tilts down to the roofline at 7.5 deg/s; the VO ends at frame 2023.
- f2038-2074: Three bursts between the houses (2038/2046/2056); smoke and fire glow rise; the impacts fall silent before the next line.
- f2074-2160: VO 'Many civilians were killed' over wind and crackle; smoke columns drift screen-right; hold on the skyline.

**Flight profile (ASSUMPTION PROFILE for the preview greybox, not measured history; numbers from tools/s06_flight.py (output runs/ww2-1939-v2/animatic/s06_flight.log)).** Sources: Wikipedia 'Junkers Ju 87' (operational description citing Griehl 2001 p.61, fetched 2026-12-15): dive angle 60-90 deg (cockpit lines at 60/75/80 deg), constant dive speed 500-600 km/h with dive brakes, bomb release at a minimum of about 450 m, automatic 6 g pull-out; certified for 600 km/h dives; maximum level speed 340 km/h. Assumptions: Dive 60 deg at 139 m/s (500 km/h, the lower end of the sourced range); entry into frame at 1,000 m altitude (the real dive starts far higher, near 4,600 m; this is only the last 4.6 s of it); release at 450 m altitude at frame 1953 (local 5.4 s); bomb fall time 3.3 s from the dive line, so the first burst is at frame ~2033 (planned 2038); pull-out at 5.5 g net (radius about 360 m) reaching level at about 270 m altitude; target 900 m ahead and 150 m right of the camera, dive heading 35 deg right of the line of sight; wingmen echeloned 60 m left and staggered 1.3 s (editorial). Level cruise before the dive is not shown. Sound is edited in sync with picture (no 2.6 s distance delay) by editorial convention. Bearing rate <= 6.5 deg/s, elevation rate <= 9 deg/s: a fluid-head follow is realistic, unlike the previous 120-220 m crossing plan which implied 25 m/s. The span criterion is lowered to 4-7% of frame width accordingly. If the preview reviewer needs a larger aircraft, the alternative is to move the camera so the pull-out passes at about 450 m (span about 11% at 135 mm) at the price of a 15 deg/s peak pan; decide on the greybox, not on paper. Verification: Measure bearing/elevation rates and span in the preview render from the actual camera and aircraft transforms; accept if within +/-20% of this table.

| Local s | Frame | Range m | Bearing deg | Elevation deg | Span % of frame | Altitude m |
|---|---|---|---|---|---|---|
| 0.8 | 1843 | 1110 | -19.9 | 64.3 | 4.7 | 1000 |
| 2.8 | 1891 | 951 | -8.4 | 53.0 | 5.5 | 759 |
| 4.8 | 1939 | 855 | -0.4 | 37.3 | 6.1 | 518 |
| 5.4 | 1953 | 844 | +1.3 | 33.0 | 6.2 | 450 |
| 6.8 | 1987 | 891 | +6.8 | 20.6 | 5.8 | 313 |
| 8.3 | 2023 | 1022 | +11.5 | 15.4 | 5.1 | 271 |

**Key frames.**

- first (f1824): Clean pre-dawn sky, no aircraft yet, glow low at right.
- middle (f1953): Lead Ju 87 at the release point, ~6% frame width, silhouetted against the lightening sky.
- last (f2159): Skyline with 3-4 smoke columns lit from below, aircraft gone.

**Cut logic.** Out of S06_wielun: hard cut (0 frames). Hard cut from the smoke-filled skyline to the misty dawn road; a graphic match of a vertical smoke column to the vertical barrier post (S07) is a goal, to be verified in the preview, not an acceptance criterion. Audio: fire/wind bed cuts to a low engine rumble.

**Continuity.** Screen direction: aircraft travel screen-left to screen-right (rule), toward the glow in the east at screen-right. Same 04:45 twilight state as S05 (sun below the horizon, no shadows); S07 continues it at the same or slightly later light. No smoke before frame 2038. No dead or wounded figures: 'many civilians were killed' is carried by sound and smoke only. No national insignia (swastika, Balkenkreuz) on the aircraft; the omission is disclosed in the credits. The last frame carries smoke columns on the skyline; a vertical match to S07's barrier post is a goal to check in the preview, not an acceptance criterion.

**Asset and distance constraints.** Aircraft: `procedural:ju87` (reference-based Ju 87 B, no third-party mesh, no crew figure, no insignia). Hero from 120 m, never closer than 60 m to camera (planned 840-1,110 m); no cockpit or gear close-up. Light is civil twilight (sun about -2.6 deg at 04:45 CET, no direct sun), as in the lighting progression above.

**Proxy vs plan.** Proxy S06 camera is 42 deg vertical = 26.4 mm equiv looking up from [0,2,40]; the proxy aircraft fly from +x to -x (screen-right to screen-left, opposite to the plan's rule), are small and high, and the proxy town is a flat cluster of cubes with a conical spire lit by warm low sun (the plan is twilight: no direct sun). Plan lens is 135 mm with a follow-tilt; proxy bombs burst at local 6.2/7.0/8.1/10.5/11.3 s versus plan 8.9/9.2/9.6 s (frames 2038/2046/2056).

## S07_border  (frames 2160-2495, 14.00 s)

**Beat.** German forces cross the border from three directions.  **Emotional beat.** Inevitable, mechanical advance: something enormous moving through ordinary landscape.

**Action.** Dawn on a dirt road, mist in the fields. A raised striped border barrier and a boarded customs hut stand beside the road. A column of light tanks (the procedural Panzer I leads; any tanks behind it are further instances of the same model, no Panzer II) rolls screen-left to screen-right past the barrier; dust and engine noise build. At the narrated 'north / west / south' a small schematic inset map in the upper right (clear sky/mist area, away from the tank and its dust) draws three arrows converging on Poland; the inset then grows into the S08 map.

**Camera.** 50 mm equiv, 1.2 (low roadside tripod), about 25 m from the road centreline. Locked-off for 4 s, then a slow follow-pan screen-right (about 25 deg over 8 s, ease-in/out) tracking the lead Panzer I, never a robotic constant speed; final 1.5 s locks off as the column leaves. Framing: Medium-wide: the Panzer I (Ausf. B, 4.42 m long) fills about 25% of frame width (4.42 m at 25 m, 50 mm: 18.0 m of frame width at 25 m), barrier post at left third, customs hut at right third, tree line and mist at the horizon. Tank distance from camera 15-25 m (planned 25 m), never under 8 m.

**Narration.** "German forces crossed the border into Poland from the north, the west and the south." (starts 91.50 s = frame 2196)

**Frame-by-frame intent.**

- f2160-2196: Cut to the vertical barrier post at x=0.38, mist; reconstruction card 2172-2256; the empty road to the left.
- f2196-2285: Lead tank appears at the left edge (just after 'German forces crossed the border'); the column enters at 8-10 km/h.
- f2285-2354: Inset map appears upper right and draws N, W, S arrows in time with the words; the lead tank passes the barrier; tracks and dust.
- f2354-2430: VO ends; engine and clatter peak; follow-pan after the lead tank; hut soft behind.
- f2430-2496: Column leaves; lock-off on settling dust; the inset map grows to full frame (last 24 frames) as the dissolve begins.

**Key frames.**

- first (f2160): Striped barrier post at x=0.38 in mist, empty dirt road, customs hut to the right.
- middle (f2328): Lead Panzer I at frame centre-right, inset arrows drawn upper right, dust grey and diffusely lit.
- last (f2495): Dust settling, inset arrow map filling the frame, ready for the dissolve.

**Cut logic.** Out of S07_border: cross-dissolve (12 frames). Match dissolve: the inset map of S07 (three arrows N/W/S) grows to full frame as it dissolves into S08's full-screen map in the same arrow state; engine rumble crossfades to the map-room tone.

**Continuity.** Screen direction: column moves screen-left to screen-right (rule); the first frame shows the barrier post as a vertical near x = 0.38 (a graphic-match goal from S06, to be checked in the preview, not an acceptance criterion). The inset map matches S08's map state exactly (arrows N, W, S drawn); the camera does not show people: tank hatches are closed, the hut is empty, the barrier is already raised (no staged barrier-breaking). Dust and mist carry the shot's depth, not any soldier. No national insignia on any vehicle (swastika, Balkenkreuz, tactical numbers omitted; disclosed in the credits).

**Asset and distance constraints.** Tank: `procedural:panzer1` (reference-based Panzer I Ausf. B, 4.42 x 2.06 x 1.72 m; hatches closed, no crew, no insignia), about 25% of frame width at 25 m and 50 mm. Camera-to-tank distance 15-25 m, never under 8 m. Panzer II is not used (its model is dropped; no replacement); any tanks behind the lead are further instances of the same Panzer I model.

**Proxy vs plan.** Proxy S07 camera is 38 deg vertical = 29.4 mm equiv from [9,1.4,14] looking along the road toward -z with the road running toward the camera and the tanks as small boxes at the far end: it does not match the planned 25 m roadside L->R track; the proxy has one raised striped pole on a post but no customs hut and no inset map, and its four box-tank proxies drive along the road toward the camera (+z) instead of crossing frame left to right. The proxy dips to black at the cut; the plan dissolves.

## S08_war  (frames 2496-2879, 16.00 s)

**Beat.** 3 Sep: Britain and France declare war.  **Emotional beat.** Resolution without triumph: the map is quiet, two blue lights come on far from the fighting.

**Action.** The map table again. The state left by S07 (three arrows into Poland, schematic dividing line) is held; the camera cranes up and back to a wide of Europe. London and Paris light in blue and two blue arrows draw from the west (screen-left) toward Germany. The last five seconds hold the map under a quiet end card and fade to black.

**Camera.** 35 mm equiv, 3.4 -> 11 (model-world metres, map about 22 x 13 m). Crane-up and pull-back over 14 s with ease-in/ease-out (opposite of S01's push-in: the film's bookend); starts over Warsaw at 3.4 m and ends wide over Europe at 11 m, looking ENE; last 3 s locked. Framing: Starts as a medium on Warsaw with the arrows; ends wide with Britain and France on the left third and Poland on the right third; Paris near frame centre.

**Narration.** "On 3 September 1939, a British ultimatum expired at 11:00. Britain and France declared war on Germany." (starts 105.00 s = frame 2520)

**Frame-by-frame intent.**

- f2496-2520: Dissolve arrives on the map in the state S07 left: Warsaw with three red arrows; date card '3 SEPTEMBER 1939' at 2520.
- f2520-2628: Camera begins to rise; VO line; the lamp light steady; the dividing line holds.
- f2628-2729: The clock chime at 'eleven o'clock' (frame 2670); camera continues the crane-up, Britain and France enter on screen-left.
- f2729-2786: London and Paris light blue; two blue arrows draw L->R toward Germany; VO ends at 2786.
- f2786-2880: Locked wide hold; end card 2760-2856 (4.0 s); picture and lamp fade to black over the last 24 frames.

**Key frames.**

- first (f2496): Warsaw medium, three red arrows, pins lit, warm lamp.
- middle (f2688): Camera rising, blue pins London and Paris coming on at the left.
- last (f2879): Black (fade-out complete), after the wide map and end card.

**Cut logic.** Out of S08_war: fade to black (24 frames). End of film: the end card is held for 4 s, then the lamp and picture fade over the last 24 frames; audio fades to silence over 2 s.

**Continuity.** Bookend with S01: same lamp and table, reversed camera move (push-in to pull-back). Screen direction: red arrows L->R into Poland (already drawn), blue arrows also L->R from London/Paris toward Germany. First frame equals S07's last frame (inset arrow map) at the dissolve. Last frame is black.

**Map label rule.** The scene assembler calls the map api `setLabelYaw(bearingDeg)` with the camera's look bearing (and again every frame while the bearing changes) so labels read upright and do not overlap; the map is built with `buildMapTable({worldScale: LEDGER_WORLD_SCALE = 2.963})`, so the camera heights above apply unchanged. The land is a flat paper cut-out (no relief).

**Proxy vs plan.** Proxy S08 camera is 32 deg vertical = 35.3 mm: matches the plan; its Warsaw-start crane to [(P+Wa)/2, 11, 10] is the same move; proxy has fixed pin timings (London 4-5.5 s, Paris 5-6.5 s local) which precede the planned VO word 'declared' (local 9.7 s) and must be retimed.
