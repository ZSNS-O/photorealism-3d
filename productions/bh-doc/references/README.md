# bh-doc reference dossier (task BH-REF-01, worker w-a-sonnet-01)

Machine-readable records: `dossier.json` (every file: source URL, licence URL, exact licence, credit, retrieved_at UTC, sha256, relevance, usage, confidence, conflicts, blocked items, gaps), `../claims.json` (C1-C9 narration wording, verbatim evidence quotes, derivations) and `../assets.json` (planned procedural hero assets for `production_gate.py`).
Re-check everything with `python3 -I productions/bh-doc/references/verify_claims.py` from the repository root (checks sha256 of each file, every verbatim quote against the saved page, and re-runs `derive_claims.py`).

## Policy
**The film embeds no third-party image.** Every picture in `images/` is `reference-only`: the visual director compares renders against it, nothing is sampled, traced, textured or composited. All film pixels come from author-generated procedural shaders. Several licences would allow embedding with credit; that is deliberately not used. If the leader ever decides to embed one, the exact credit line in `dossier.json` must appear on screen unaltered.

## Look references (`images/`, 8 files, 9.4 MB)
| id | file | what | licence (verified on source) | credit |
|---|---|---|---|---|
| ref-sgra-eht | eso2208-eht-mwa-large.jpg | EHT image of Sgr A* (2022) | CC BY 4.0 (ESO copyright page) | EHT Collaboration |
| ref-nasa-bh-labeled | svs13326-BH_labeled.jpg | NASA SVS 13326 labeled black hole sim | NASA media guidelines | NASA's Goddard Space Flight Center/Jeremy Schnittman |
| ref-nasa-plunge-9rg / -3rg | svs14585-3_...jpg, svs14585-6_...jpg | NASA SVS 14585 first-person plunge stills | NASA media guidelines | NASA's Goddard Space Flight Center/J. Schnittman and B. Powell |
| ref-betelgeuse | eso2003a-betelgeuse-large.jpg | Betelgeuse, VLT/SPHERE (red supergiant) | CC BY 4.0 (ESO) | ESO/M. Montargès et al. |
| ref-crab-remnant | heic0515a-crab-screen.jpg | Crab Nebula supernova remnant, Hubble | CC BY 4.0 (ESA/Hubble) | NASA, ESA and Allison Loll/Jeff Hester (Arizona State University). Acknowledgement: Davide De Martin (ESA/Hubble) |
| ref-milky-way-concept | PIA10748-milky-way-artist-concept.jpg | Spitzer-based Milky Way artist's concept | NASA guidelines; **JPL policy page not verified** | NASA/JPL-Caltech |
| ref-probe-voyager | PIA17049-voyager-artist-concept.jpg | Voyager artist's concept (probe silhouette look) | NASA guidelines; **JPL policy page not verified** | NASA/JPL-Caltech |

NASA guidelines (saved in `pages/nasa-media-usage-guidelines.html`): NASA content is generally not subject to US copyright; NASA must be acknowledged; use must not imply NASA endorsement (including of commercial goods or services); third-party material is marked separately.

## Evidence pages (`pages/`, 27 saved HTML pages + `derive_claims.py` constants)
ESO eso2208 release and image pages, ESO and ESA/Hubble copyright pages, NASA Science / Space Place / SVS 13326 / SVS 14585 / "Beyond the Brink" / "Too Close" / Sgr A* image articles, NASA Mercury and Sun fact sheets, NIST CODATA G and c, Wikipedia ISCO (CC BY-SA 4.0, secondary source). Pages are untrusted web data, only read for facts and licence text.
Three pages are third-party text and are **kept local, untracked by git** (see `.gitignore`; their sha256 is in `dossier.json`): `pbs-nova-powehi.html` and `pbs-terms-of-use.html` (PBS terms: personal use only, no reproduction or commercial use) and `nasa-faq-black-holes.html` (1995 sci.physics FAQ answers by Matt McIrvin hosted by NASA APOD, author's rights unclear). Only short verbatim excerpts appear in `claims.json`. A fresh checkout will not contain them; `verify_claims.py` reports them as skipped.

## Claim status
C1 supported. C2 supported, numbers conflict (26,000 vs 27,000 ly; 4.0 vs 4.3 million Msun) so say "about". C3 derived: r_s = 1.18e7 km = 0.204 x Mercury's semimajor axis. C4, C5 supported (NASA SVS). C6 derived: 0.5 c at the Schwarzschild ISCO, measured by a static observer. C7 supported with caveats. C8 supported with caveats ("slow, redden, fade", not "stays visible frozen"). C9 derived: 26.3 s (4.0e6 Msun) to 28.2 s (4.3e6) from the horizon for free fall from rest at infinity; the theoretical maximum is 61.9 to 66.5 s, so the brief's "under ~1 minute" is not strictly true for every path: narrate "about half a minute". NASA's quoted "12.8 s" could not be reproduced and must not be used.

## Blocked / gaps
- BLOCKED: the JPL Image Use Policy page and `www.jpl.nasa.gov` image pages returned HTTP 403 and were not worked around. The two JPL-credited images are hosted on science.nasa.gov (NASA guidelines verified) but remain reference-only.
- GAP: no licensed image of an actual supernova explosion or core collapse was downloaded (only a remnant). Not needed by any claim.
- No third-party 3D assets were used, so no GLB/UV/normal validation applies.
