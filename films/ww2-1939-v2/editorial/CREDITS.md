# CREDITS.md: plan/outline (not final)

Status: author outline for the delivery stage (task T3, condition B4). Nothing here is verified by a rights reviewer. The on-screen end card (shot S08, frames 2760-2856, held 4.0 s) carries ONE line only: "Reconstruction from references; not historical footage." Everything below goes into this file, the video description and, if wanted, a caption/credits sidecar, not onto the 120 s picture.

## 1. Disclosures (must appear in the delivery description and in the final CREDITS.md)

- Reconstruction: all 3D shots are computer reconstructions built from licensed assets and reference photographs, not historical footage. No staged propaganda photograph or photograph of identifiable people is shown.
- Insignia: national insignia (swastika, Balkenkreuz, naval ensign or flag emblem, tactical markings) have been deliberately omitted from every ship, aircraft and vehicle in this reconstruction (orchestrator decision of 2026-12-15 following the brief's "no insignia as decoration"). The omission is a deliberate reconstruction choice, not a claim that such markings were absent in 1939.
- Maps are schematic: modern coastlines, no political borders; pact line, dividing line and arrows are illustrative, not surveyed boundaries.
- Narration voice (current draft): espeak-ng placeholder; replace this line when the final voice is chosen.

## 2. Attribution required (CC BY, modified: rescaled, axis-converted, STL to GLB), only for models that actually appear in the final film

| Shot | Credit text (from `asset-catalog.json` `attribution_text`) | Used? |
|---|---|---|
| S06 | "JU-87 Stutka--- WWII German Dive Bomber" by Jack Dueri (JackTheTinkerer), CC BY 4.0, https://www.thingiverse.com/thing:5595097; modified | yes (hero) |
| S06 | "Junkers Ju 87 Stuka 1/144" by Sony Crow (sonycrow), CC BY 4.0, https://www.thingiverse.com/thing:4921130; modified | only if used |
| S07 | "Panzer 1 Ausf. A" by Philip Oesterle-Pekrun (PhilipOesterle-Pekrun), CC BY 4.0, https://www.thingiverse.com/thing:4223154; modified | yes (hero) |
| S07 | "Panzer II" by Jack Dueri (JackTheTinkerer), CC BY 4.0, https://www.thingiverse.com/thing:5523566; modified | yes (background) |
| S05 | "GERMAN DREADNOUGHT & PRE-DREADNOUGHT BATTLESHIPS" by mark sawyer (marcusmole), thing:2543025 | NOT used (the ship is procedural); list only if the stand-in is ever shown |

Open (T2 condition): the CC BY 4.0 licences come from archive.org mirror metadata; the original Thingiverse pages could not be re-checked. A human must confirm before release, or the residual risk is recorded in the release notes; drop any asset whose page shows NC/ND.

## 3. Courtesy credits (CC0 / public domain, no attribution required)

- Map data: Natural Earth (Tom Patterson, Nathaniel Vaughn Kelso et al.), ne_50m_land, public domain, clipped to lon -14..48 / lat 33..66 (`references/orchestrator/map-addendum.json`, licence note `natural-earth-LICENSE.md`).
- Poly Haven (polyhaven.com) CC0 models, HDRIs and textures actually used (for example WoodenTable_01, stationery_supplies, vintage_oil_lamp if kept; HDRIs by name as used, e.g. "Moonlit Golf" by Greg Zaal).
- ambientCG.com CC0 textures actually used (for example Paper001/006, Foam001, PaintedMetal014, Planks023A).
- Music bed and effects: synthesized for the film (`sound.py`), no third-party samples.

## 4. Reference photographs

Study references only; none appears on screen. If any is later shown, add its per-image attribution and share-alike terms (see `reference-pack.json`). `Gl-funkturm.jpg` (no recorded author) is never used.

## 5. Source list for the description (from `claims.md`)

IWM "How Europe went to war in 1939"; History.com WWII overview and Molotov-Ribbentrop Pact; Avalon Project (Munich Agreement text, Chamberlain radio address); Wikipedia (Munich Agreement, Timeline of the invasion of Poland, Battle of Westerplatte, Bombing of Wieluń, UK declaration of war on Germany); National WWII Museum; USHMM; thisdayinaviation.com; memorialmuseums.org.

## 6. Planned end-of-film layout

- S08 frames 2760-2856: one-line card only. Frames 2856-2879: fade to black.
- This file and the description carry sections 1-5. If a credits sidecar or SRT trailer is wanted it must sit outside the 120.000 s picture; that is an orchestrator decision.
