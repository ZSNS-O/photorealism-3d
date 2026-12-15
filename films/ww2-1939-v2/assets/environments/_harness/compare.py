#!/usr/bin/env python3
"""python3 -I compare.py REF.jpg RENDER.png OUT.png "label left" "label right" [crop=x0,y0,x1,y1 of ref]"""
import sys
from PIL import Image, ImageDraw, ImageFont
ref, ren, out, l1, l2 = sys.argv[1:6]
crop = [int(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else None
a = Image.open(ref).convert('RGB'); b = Image.open(ren).convert('RGB')
if crop: a = a.crop(crop)
H = min(b.height, 1000)
b = b.resize((int(b.width * H / b.height), H), Image.LANCZOS); a = a.resize((int(a.width * H / a.height), H), Image.LANCZOS)
bar = 34; sheet = Image.new('RGB', (a.width + b.width + 6, H + bar), (20, 20, 20))
sheet.paste(a, (0, bar)); sheet.paste(b, (a.width + 6, bar))
d = ImageDraw.Draw(sheet)
try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
except Exception: f = ImageFont.load_default()
d.text((8, 8), l1, fill=(255, 255, 255), font=f); d.text((a.width + 14, 8), l2, fill=(255, 255, 255), font=f)
sheet.save(out)
