"""BH-BUILD-01: reference comparison boards (render | reference). References are reference-only (references/README.md): boards are evidence for the
independent reviewer, NOT shipped film content; nothing from the references is sampled by the renderer.
usage: make_refcompare.py FRAMES_DIR   (1080p PNGs for the frames named below must exist there)"""
import sys, json, hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
HERE = Path(__file__).resolve().parent.parent
FR = Path(sys.argv[1])
PAIRS = [  # (board name, frame, reference file, what is compared)
    ("blackhole-anatomy", 600, "svs13326-BH_labeled.jpg", "S08 anatomy vs NASA SVS 13326: shadow, photon ring, lensed far side, underside"),
    ("disk-closeup", 790, "svs14585-6_BH_Viz_3rg_076c.jpg", "S10 fly-by vs NASA SVS 14585 (3 rg): disk streak texture, colour, lensed Milky Way"),
    ("plunge", 1120, "svs14585-3_BH_Viz_9rg_051c.jpg", "S14 dive vs NASA SVS 14585 (9 rg): first-person plunge, disk wrapping the sky"),
    ("sgra-ring", 420, "eso2208-eht-mwa-large.jpg", "S06 core vs EHT Sgr A*: ring brightness asymmetry (illustrative resolution)"),
    ("red-supergiant", 100, "eso2003a-betelgeuse-large.jpg", "S02 star vs Betelgeuse (VLT/SPHERE): convective mottled surface"),
    ("supernova", 228, "heic0515a-crab-screen.jpg", "S04 supernova vs Crab remnant: filamentary shell"),
    ("galaxy", 300, "PIA10748-milky-way-artist-concept.jpg", "S05 galaxy vs Spitzer-based Milky Way concept: bar, arms, bulge"),
    ("probe", 1000, "PIA17049-voyager-artist-concept.jpg", "S12 probe body vs Voyager concept (the probe is an abstract stand-in: bus, dish and boom, shaded by the disk)"),
]
W, H = 960, 540
out = []
for name, f, ref, what in PAIRS:
    a = Image.open(FR / f"{f:06d}.png").convert("RGB").resize((W, H), Image.LANCZOS)
    r = Image.open(HERE / "references/images" / ref).convert("RGB"); r.thumbnail((W, H), Image.LANCZOS)
    board = Image.new("RGB", (2 * W, H + 34), (12, 12, 12)); board.paste(a, (0, 34)); board.paste(r, (W + (W - r.width) // 2, 34 + (H - r.height) // 2))
    d = ImageDraw.Draw(board); d.text((8, 10), f"RENDER  frame {f} (1080p, downscaled to 960x540)", fill=(255, 220, 120)); d.text((W + 8, 10), f"REFERENCE-ONLY  {ref}", fill=(255, 220, 120))
    p = HERE / f"evidence/refcompare-{name}.png"; board.save(p, optimize=True); out.append({"board": f"evidence/refcompare-{name}.png", "frame": f, "reference": f"references/images/{ref}", "compares": what, "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
(HERE / "evidence/refcompare-index.json").write_text(json.dumps({"note": "reference-only boards, evidence for the reviewer, not for shipping; each board puts a rendered 1080p frame beside the licensed reference listed in references/dossier.json", "boards": out}, indent=1) + "\n")
print(len(out), "boards")
