# Storyboard and cut logic: 1939 documentary (run ww2-1939-v2, task T3-ANIMATIC)

Status: author draft by the W-C editorial worker. Not approved. All frame numbers are at 24 fps, 0-2879, end-exclusive per shot. Shot ledger: `shot-ledger.json` (the machine-readable source of these numbers).

## Global rules

- Screen-direction rule for the whole film: west is screen-left, east is screen-right. Every German advance (map arrows, gun fire, bomber flight, tank column) travels screen-left to screen-right; the Western Allies' response in S08 enters from screen-left.
- No human figure or hand in any shot; vehicles are closed-hatch; the staged Gleiwitz raid is sound plus a window flicker only.
- Reconstruction cards (frames given per shot) label every 3D shot as a rebuild from references, not footage. Map shots carry a schematic-map card (modern coastlines, no borders).
- Staged/propaganda photographs (the Danzig border re-enactment) and photographs with identifiable people are study references only: they never appear on screen and are not imitated.
- Narration is a placeholder voice (espeak-ng en-gb). Each line ends at least 0.4 s before its shot's cut (measured in `runs/ww2-1939-v2/animatic/vo/vo-timing.json`).
- Cuts: hard cuts where the action/subject changes, dissolves where light or an object carries over (S01-S02 and S07-S08), one dip to black for the change from day to night (S03-S04), and the closing fade. No other transitions or effects.

## Cut map

| Cut | Frame | Type | Logic |
|---|---|---|---|
| S01_europe -> S02_munich | 384 | cross-dissolve (12 fr) | Light match: the warm pin glow / lamp pool dissolves into the warm desk-lamp pool of S02 (both are the same warm tungsten colour, same lower-right highlight). 6-frame handles each side are rendered outside the ledger range; ledger ranges do not overlap. |
| S02_munich -> S03_pact | 720 | hard cut (0 fr) | Graphic match: the pale sheet rectangle in the lower frame (S02 last frame) cuts to the pale map sheet filling the lower frame of S03. Hard cut: interior still life to schematic map is a change of subject, not of action. Audio: clock hush crossfades to map-room tone over 12 frames. |
| S03_pact -> S04_gleiwitz | 1056 | dip to black (12 fr) | Day/diplomacy to night/operation: a 12-frame dip (6 out, 6 in) marks the change of time and place; wind ambience of S04 fades in over the dip. The map's red pin dims to black as the last picture element. |
| S04_gleiwitz -> S05_westerplatte | 1392 | hard cut (0 fr) | Graphic/audio match: tower's red lamp at the top centre cuts to the ship's masthead at the same screen position against a pre-dawn sky; the wind bed cuts to a sea bed (same low-frequency noise colour, so the cut reads as continuous night-into-dawn). |
| S05_westerplatte -> S06_wielun | 1824 | hard cut (0 fr) | Cut on the smoke: S05's last frame is smoke crossing screen-right; S06's first frame is pale, clean morning sky with the first aircraft specks entering from screen-left. Audio bridge: gun-tail overlapped by the first engine drone (J-cut, 14 frames). |
| S06_wielun -> S07_border | 2160 | hard cut (0 fr) | Graphic match on a vertical: the smoke column at x=0.38 (S06 last frame) cuts to the vertical barrier post at x=0.38 (S07 first frame). Audio: fire/wind bed cuts to a dawn-birdless low engine rumble. |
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

**Action.** Tabletop relief map of Europe (modern coastlines, no political borders) lit by one warm hanging lamp. Capitals are labelled; Berlin lights at the narrated 'Germany', Vienna at 'Austria'. Camera cranes down and pushes in from the Atlantic toward Central Europe.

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

**Cut logic.** Out of S01_europe: cross-dissolve (12 frames). Light match: the warm pin glow / lamp pool dissolves into the warm desk-lamp pool of S02 (both are the same warm tungsten colour, same lower-right highlight). 6-frame handles each side are rendered outside the ledger range; ledger ranges do not overlap.

**Continuity.** Opening shot: establishes the warm lamp-lit map-table world reused in S03 and S08. Pin colours: Berlin red, Vienna orange, other capitals unlit neutral. Same lamp direction as S03/S08. West on screen-left. Final state (Berlin and Vienna pins warm, camera over Central Europe) is the hand-off to S02's warm lamp pool.

**Proxy vs plan.** Proxy (film.js) camera: 32 deg vertical FOV = 35.3 mm equiv, path [-2,9,9] -> [0.8,4.2,4.6] looking at Berlin: matches the plan closely. Proxy also bakes a 0.5 s dip-to-black into every shot start/end, which the plan does not use here (dissolve).

## S02_munich  (frames 384-719, 14.00 s)

**Beat.** Munich Agreement, Sudetenland, then the rest of Czechoslovakia.  **Emotional beat.** Intimate and slightly hollow: a promise on paper, then the light going out of it.

**Action.** A typewritten agreement-style document (illegible greeked text, no signatures, no insignia) lies on a worn wooden desk under a warm desk-lamp pool; an inkwell/stationery set and an unlit oil lamp sit at the edge of frame. Camera creeps in on the sheet. At the narrated 'In March 1939' the lamp slowly sags and the room cools, and the camera eases back so the sheet is left at the edge of the light.

**Camera.** 70 mm equiv, 0.55 -> 0.32 above the desk top (desk top about 0.75 m above floor), then easing back to 0.45. Slow dolly-in on a low slider for 8.5 s (ease-out), then a slower dolly-out/pull-back of about 0.15 m while the lamp dims; shallow depth of field (about f/2.8 equivalent), focus on the sheet's upper third, no handheld shake. Framing: Close tabletop: the document fills the lower two thirds, desk lamp and stationery soft in the upper-left; camera 3/4 to the sheet at about 35 deg down.

**Narration.** "In September 1938, the Munich Agreement let Germany annex the Sudetenland. In March 1939, it seized the rest of Czechoslovakia." (starts 17.00 s = frame 408)

**Frame-by-frame intent.**

- f384-408: Dissolve arrives on the sheet already in the lamp pool; clock tick starts; card 'MUNICH | SEPTEMBER 1938' fades in at 408 with the reconstruction card at 396.
- f408-558: Dolly-in from 0.55 m toward the sheet's heading; dust motes drift through the lamp cone; the stationery set slides slowly out of frame left (parallax).
- f552-618: At 'In March 1939' the lamp sags and the clock stops; the camera begins its slow pull-back; card changes to 'MARCH 1939'.
- f618-720: Pull-back ends with the sheet at the lower edge of a shrinking pool of light; hold 1.2 s after the VO ends.

**Key frames.**

- first (f384): Sheet in the lamp pool, lamp and stationery soft upper left; camera 0.55 m high.
- middle (f552): Camera closest (0.32 m); sheet text greeked and sharp, lamp bright.
- last (f719): Lamp dimmed, cool rim light on desk edge, sheet at lower frame edge, room near black.

**Cut logic.** Out of S02_munich: hard cut (0 frames). Graphic match: the pale sheet rectangle in the lower frame (S02 last frame) cuts to the pale map sheet filling the lower frame of S03. Hard cut: interior still life to schematic map is a change of subject, not of action. Audio: clock hush crossfades to map-room tone over 12 frames.

**Continuity.** Same warm tungsten colour as S01's lamp so the dissolve reads as the same light. Desk lamp is lower-left of frame throughout; the pale rectangle of the sheet is the graphic anchor handed to S03's map sheet. No figures or hands in frame. Text on the sheet stays unreadable (greeked) to avoid fabricating a document.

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

**Proxy vs plan.** Proxy map camera is 32 deg vertical = 35.3 mm (plan 40 mm), path [B+1,6,6] -> [Warsaw-0.4,3.2,Warsaw+3.2]: close to plan. Proxy pact-line timing (local 1.5-5 s) and split (local 7-10.5 s) start before the planned VO onsets; construction must retime the split to frame 931.

## S04_gleiwitz  (frames 1056-1391, 14.00 s)

**Beat.** Staged Gleiwitz 'attack', night of 31 Aug.  **Emotional beat.** Unease: a calm, ordinary night with something wrong in it.

**Action.** Night. A single lit window in a small radio-station building at the foot of the 112 m timber radio tower; wind in grass. Camera tilts up the tower to the red aviation lamp. After the narration, three distant pistol-like pops are heard and the window flickers (a staged attack, no people shown); then wind and silence.

**Camera.** 28 mm equiv, 1.7 (tripod at eye height), 80 m from the tower base. Locked-off for 2.5 s on the building and window, then a slow fluid-head tilt-up over 8 s (ease-in/out) from 0 to about 38 deg above horizon, ending with the lantern and red lamp near the upper third; 40 mm of dolly creep only if needed to hide the tower base width. Framing: Low wide: building and window lower-left third, tower tapering to the upper right; tower never fully inside the frame (112 m at 80 m needs ~54 deg), so the scale is read by tilting.

**Narration.** "On the night of 31 August, the SS staged a false-flag attack on the Gleiwitz radio station, as a pretext for war." (starts 44.80 s = frame 1075)

**Frame-by-frame intent.**

- f1056-1068: Dip from black into a night field; tilt not yet begun.
- f1068-1164: Building with lit window at lower left, tower silhouette rising behind; cards at 1068-1164.
- f1164-1300: Tilt-up begins around 1164 and continues past the platforms; crossing platforms at 40.4/55.3/80 m marks scale; moonlight edge-lights the larch.
- f1300-1307: VO line ends as the lantern box and red lamp enter the upper third.
- f1331-1392: After a 1 s pause three distant pops; window flicker; camera stops; wind and the red lamp blink; hold to the cut.

**Key frames.**

- first (f1056): Dark; building and window at lower left, tower silhouette.
- middle (f1224): Camera tilting, second platform and bracing in moonlight.
- last (f1391): Lantern box and red lamp at top centre, deep blue sky.

**Cut logic.** Out of S04_gleiwitz: hard cut (0 frames). Graphic/audio match: tower's red lamp at the top centre cuts to the ship's masthead at the same screen position against a pre-dawn sky; the wind bed cuts to a sea bed (same low-frequency noise colour, so the cut reads as continuous night-into-dawn).

**Continuity.** Night colour grade (cool blue) is the film's only blue-black shot; carried by S05's pre-dawn. The tower's vertical axis sits at frame centre-right in the last frame and the aviation lamp at top centre: S05 opens with a ship mast top at the same screen position (graphic match). No figures: the staged 'attack' is conveyed only by sound and a window flicker. Pistol pops are quiet and far away: documentary restraint, no action-movie shots.

**Proxy vs plan.** Proxy tower camera is 40 deg vertical = 27.8 mm equiv from [30,2.2,55] tilting up: close to the plan's 28 mm but it is 60 m away and the proxy tower is a plain white lattice, the sky is a black star field and the 'window flicker' is at local 9-10.3 s. Plan moves the pops after the VO; sound.py has them at 53.0/54.2/54.5 s and needs retiming to frames 1331/1351/1358.

## S05_westerplatte  (frames 1392-1823, 18.00 s)

**Beat.** 04:45, 1 Sep: Schleswig-Holstein fires on Westerplatte.  **Emotional beat.** Held breath, then a flat, matter-of-fact violence: the calm is the point.

**Action.** Pre-dawn harbour mouth at Danzig. The battleship (procedural, built from the two Westerplatte references) lies calm with funnel haze, bow pointing screen-right toward the Westerplatte peninsula in the far distance. After the narration of the courtesy visit, the main battery fires its first salvo; a second salvo lands with the narrated 'opened fire'; far shell impacts and smoke rise on the peninsula.

**Camera.** 50 mm equiv, 4.0 (quay level), about 260 m from the ship's beam, creeping to about 220 m. Locked tripod on the quay; a 'lens creep' dolly-in of about 40 m over 18 s with ease-in only after the first salvo (no push before it, so the first flash lands on a still frame); water-level micro-motion from the ocean only, no camera shake except a 2-frame recoil nudge at each salvo. Framing: Medium-wide on the ship, hull length filling ~70% of the frame width (127.6 m at 260 m ~ 28 deg of 39.6 deg hFOV); bow toward screen-right, peninsula in the right third at far distance; horizon on the lower third.

**Narration.** "On 25 August, the battleship Schleswig-Holstein arrived at Danzig on a courtesy visit." (starts 58.80 s = frame 1411) / "At about 4:45 on 1 September, she opened fire on the Polish garrison at Westerplatte." (starts 67.30 s = frame 1615)

**Frame-by-frame intent.**

- f1392-1411: Cut lands on the still ship and the pre-dawn sky; mast tops at the top of frame match S04's red lamp position.
- f1411-1590: Quiet establishing: calm water, funnel haze, slow ocean swell; cards at 1404-1500; the camera does not yet move.
- f1590-1597: VO ends; 0.3 s hold on the unmoving ship.
- f1597-1640: Salvo 1: flash, recoil nudge, smoke; lens creep begins; impacts and smoke columns rise on the peninsula 1.4 s later.
- f1640-1716: VO S05b over drifting smoke and impact smoke; peninsula caption at 1700-1800.
- f1716-1760: Salvo 2 on 'opened fire': second flash, smoke bank drifts screen-right.
- f1760-1824: Impact smoke and haze fill the right third; the gun-tail fades; last frame: smoke crossing frame left to right.

**Key frames.**

- first (f1392): Pre-dawn, ship centred-left, masts at top, calm sea.
- middle (f1608): Salvo 1: flash and smoke from forward turret, hull lit orange.
- last (f1823): Smoke drifting across the right half, ship still in left third, dawn glow low.

**Cut logic.** Out of S05_westerplatte: hard cut (0 frames). Cut on the smoke: S05's last frame is smoke crossing screen-right; S06's first frame is pale, clean morning sky with the first aircraft specks entering from screen-left. Audio bridge: gun-tail overlapped by the first engine drone (J-cut, 14 frames).

**Continuity.** Screen direction: guns and fire go screen-right (rule). The peninsula is always at screen-right; the same waterline and tidal haze as proxy S05. Smoke from salvo 2 drifts screen-right, and the last frame carries smoke across the frame left to right into S06's pale sky. Flag of the ship: no ensign close-up; any ensign is a small functional detail and not a decorative element (leader decision pending).

**Proxy vs plan.** Proxy S05 camera is 36 deg vertical = 31.2 mm equiv from [70,3.5,60] (looking toward -x/-z): planned 50 mm from the quay gives a tighter, more dignified ship. Proxy ship has two funnels and a flat grey hull (proxy geometry: not the reference build) and its salvo times (local 4.0/4.6/9.2/9.8/14.0 s) differ from the plan (local 8.5 and 13.5 s).

## S06_wielun  (frames 1824-2159, 14.00 s)

**Beat.** Dive-bomber raid on Wielun.  **Emotional beat.** Dread, then sober aftermath: restraint instead of spectacle.

**Action.** Morning over a small town (procedural masonry houses, hipped roofs, a baroque twin-tower church silhouette). Three Ju 87 dive bombers in echelon cross the sky screen-left to screen-right, dive, release and pull out. After the narration of the raid, bombs burst between the houses; smoke columns rise across the skyline; the aircraft leave frame right.

**Camera.** 50 mm equiv, 1.7 (tripod at the south edge of the market square), aircraft kept 120-220 m from camera. Locked-off wide for 3 s (town and empty sky), then a fluid-head pan-and-tilt follow of the lead aircraft screen-right (about 40 deg of pan over 5 s, eased), then a slow tilt down to the roofline and smoke; focal length fixed (no zoom). Framing: Wide-medium; aircraft occupy 8-15% of frame width (13.8 m span at 120-220 m); rooftops and church silhouette across the lower third; never a close-up of aircraft or ground victims.

**Narration.** "At about the same time, German Ju 87 dive bombers attacked the Polish town of Wieluń." (starts 76.80 s = frame 1843) / "Many civilians were killed." (starts 86.40 s = frame 2074)

**Frame-by-frame intent.**

- f1824-1860: Cut on pale morning sky; first specks of aircraft enter from screen-left; sound bridge from S05.
- f1860-1932: Wide on the town; the aircraft approach in echelon; cards at 1836-1932.
- f1932-2023: Pan-follow of the lead aircraft as it tips into its dive; siren rises; the VO names the town and the aircraft.
- f2023-2074: VO ends; bombs burst between the houses (2038, 2052); the camera tilts down to the roofline; smoke starts to rise.
- f2074-2160: VO 'Many civilians were killed' over smoke columns; the last aircraft leaves frame right; hold on the skyline with vertical smoke at x=0.38.

**Key frames.**

- first (f1824): Pale morning sky, first aircraft speck at the left edge, rooftops below.
- middle (f1992): Lead Ju 87 mid-dive at frame centre-right, ~10% frame width, siren peak.
- last (f2159): Skyline with 3-4 vertical smoke columns, one at x=0.38, aircraft gone.

**Cut logic.** Out of S06_wielun: hard cut (0 frames). Graphic match on a vertical: the smoke column at x=0.38 (S06 last frame) cuts to the vertical barrier post at x=0.38 (S07 first frame). Audio: fire/wind bed cuts to a dawn-birdless low engine rumble.

**Continuity.** Screen direction: aircraft travel screen-left to screen-right (rule). Raking sun from screen-left matches S05's dawn glow side. The last frame has a vertical smoke column at x about 0.38 of frame width (match to S07's barrier post). Aircraft markings: only small, correct functional markings (leader decision on the tail swastika: omitted by default; 'no insignia as decoration' per brief). No dead or wounded figures: the narration 'many civilians were killed' is carried by sound and smoke only.

**Proxy vs plan.** Proxy S06 camera is 42 deg vertical = 26.4 mm equiv looking up from [0,2,40]; the proxy aircraft fly from +x to -x (screen-right to screen-left, opposite to the plan's rule), are small and high and the proxy town is a flat cluster of cubes with a conical spire; plan lens is 50 mm with a pan-follow, and the aircraft pass is longer; proxy bombs burst at local 6.2/7.0/8.1/10.5/11.3 s versus plan 8.9/9.5/10.6 s.

## S07_border  (frames 2160-2495, 14.00 s)

**Beat.** German forces cross the border from three directions.  **Emotional beat.** Inevitable, mechanical advance: something enormous moving through ordinary landscape.

**Action.** Dawn on a dirt road, mist in the fields. A raised striped border barrier and a boarded customs hut stand beside the road. A column of light tanks (Panzer I leads; Panzer II only far behind in the column) rolls screen-left to screen-right past the barrier; dust and engine noise build. At the narrated 'north / west / south' a small schematic inset map in the lower right draws three arrows converging on Poland; the inset then grows into the S08 map.

**Camera.** 50 mm equiv, 1.2 (low roadside tripod), about 25 m from the road centreline. Locked-off for 4 s, then a slow follow-pan screen-right (about 25 deg over 8 s, ease-in/out) tracking the lead Panzer I, never a robotic constant speed; final 1.5 s locks off as the column leaves. Framing: Medium-wide: the Panzer I fills ~22% of frame width (4.02 m at 25 m, 50 mm), barrier post at left third, customs hut at right third, tree line and mist at the horizon; Panzer II 60-120 m behind as a soft background object.

**Narration.** "German forces crossed the border into Poland from the north, the west and the south." (starts 91.50 s = frame 2196)

**Frame-by-frame intent.**

- f2160-2196: Cut to the vertical barrier post at x=0.38, mist; cards at 2172-2268; the empty road to the left.
- f2196-2285: Lead tank appears at the left edge (just after 'German forces crossed the border'); the column enters at 8-10 km/h.
- f2285-2354: Inset map appears lower right and draws N, W, S arrows in time with the words; the lead tank passes the barrier; tracks and dust.
- f2354-2430: VO ends; engine and clatter peak; follow-pan after the lead tank; hut and Panzer II soft behind.
- f2430-2496: Column leaves; lock-off on settling dust; the inset map grows to full frame (last 24 frames) as the dissolve begins.

**Key frames.**

- first (f2160): Striped barrier post at x=0.38 in mist, empty dirt road, customs hut to the right.
- middle (f2328): Lead Panzer I at frame centre-right, inset arrows drawn lower right, dust backlit.
- last (f2495): Dust settling, inset arrow map filling the frame, ready for the dissolve.

**Cut logic.** Out of S07_border: cross-dissolve (12 frames). Match dissolve: the inset map of S07 (three arrows N/W/S) grows to full frame as it dissolves into S08's full-screen map in the same arrow state; engine rumble crossfades to the map-room tone.

**Continuity.** Screen direction: column moves screen-left to screen-right (rule); barrier post at x about 0.38 in the first frame (graphic match from S06). The inset map matches S08's map state exactly (arrows N, W, S drawn); the camera does not show people: tank hatches are closed, the hut is empty, the barrier is already raised (no staged barrier-breaking). Dust and mist carry the shot's depth, not any soldier.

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
- f2786-2880: Locked wide hold; end card 2784-2850; lamp and picture fade to black in the last 48 frames.

**Key frames.**

- first (f2496): Warsaw medium, three red arrows, pins lit, warm lamp.
- middle (f2688): Camera rising, blue pins London and Paris coming on at the left.
- last (f2879): Black (fade-out complete), after the wide map and end card.

**Cut logic.** Out of S08_war: fade to black (48 frames). End of film: lamp and picture fade over the last 2 s; audio fades to silence.

**Continuity.** Bookend with S01: same lamp and table, reversed camera move (push-in to pull-back). Screen direction: red arrows L->R into Poland (already drawn), blue arrows also L->R from London/Paris toward Germany. First frame equals S07's last frame (inset arrow map) at the dissolve. Last frame is black.

**Proxy vs plan.** Proxy S08 camera is 32 deg vertical = 35.3 mm: matches the plan; its Warsaw-start crane to [(P+Wa)/2, 11, 10] is the same move; proxy has fixed pin timings (London 4-5.5 s, Paris 5-6.5 s local) which precede the planned VO word 'declared' (local 9.7 s) and must be retimed.
