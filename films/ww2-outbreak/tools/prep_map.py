"""Build data/europe-1938.json from historical-basemaps (A. Ourednik, GPL-3.0) world_1930 + world_1938.
usage: python tools/prep_map.py world_1930.geojson world_1938.geojson
Hand corrections (approximate, see README): Upper Silesia 1922 border (Gleiwitz/Beuthen/Hindenburg were German),
Bratislava north of the Danube stays Czechoslovak, Sudetenland = Czechoslovakia(1930) ∩ Germany(1938),
Moravia/Slovakia split line, Carpatho-Ukraine, Memel territory, Polish partition lines."""
import json, sys
from pathlib import Path
from shapely.geometry import shape, box, Polygon, LineString
from shapely.ops import unary_union, split

def load(p):
    d = json.load(open(p)); out = {}
    for f in d["features"]:
        n = f["properties"].get("NAME")
        if n and f["geometry"]:
            g = shape(f["geometry"]).buffer(0)
            out[n] = unary_union([out[n], g]) if n in out else g
    return out
w30, w38 = load(sys.argv[1]), load(sys.argv[2])
BB = box(-12, 34, 46, 64)
side = lambda pts, far: Polygon(pts + far)  # polygon closed by far points

# Upper Silesia: 1922 German-Polish border (approximate). Region west of the line -> Germany.
sil_line = [(18.50, 50.85), (18.62, 50.62), (18.80, 50.47), (18.92, 50.42), (19.00, 50.36), (18.93, 50.31), (18.83, 50.27), (18.70, 50.22), (18.55, 50.17), (18.40, 50.05), (18.30, 49.92)]
sil = side(sil_line, [(17.0, 49.92), (17.0, 50.85)])
de, pl = w38["Germany"], w38["Poland"]
de = unary_union([de, pl.intersection(sil)]); pl = pl.difference(sil)
cz38 = w38["Czechoslovakia"]
brat = box(16.97, 48.14, 17.45, 48.40)
cz38 = unary_union([cz38, de.intersection(brat)]); de = de.difference(brat)
sudeten = w30["Czechoslovakia"].intersection(de)
de_core = de.difference(sudeten)
mor_line = [(16.90, 48.60), (17.20, 48.87), (17.55, 48.95), (17.75, 49.03), (18.10, 49.08), (18.40, 49.30), (18.85, 49.52), (19.0, 49.62)]
czech = cz38.intersection(side(mor_line, [(19.0, 51.5), (11.5, 51.5), (11.5, 48.0), (16.90, 48.0)]))
rest = cz38.difference(czech)
carp = rest.intersection(box(22.05, 47.5, 25, 49.5)); slovakia = rest.difference(carp)
lt = w38["Lithuania"]; memel = lt.intersection(Polygon([(20.9, 55.25), (21.6, 55.05), (22.1, 55.05), (22.0, 55.95), (21.0, 56.0)]))
lt = lt.difference(memel)
# Final German-Soviet line of 28 Sep 1939 (approximate, Pisa-Narew-Bug-San). East of it -> Soviet zone.
final_line = [(23.55, 54.30), (22.95, 53.80), (22.20, 53.55), (21.75, 53.15), (22.00, 52.90), (22.70, 52.60), (23.20, 52.25), (23.60, 52.10), (23.70, 51.60), (24.00, 51.10), (24.10, 50.65), (23.60, 50.40), (23.00, 49.95), (22.75, 49.78), (22.60, 49.50), (22.70, 49.00)]
pl_east = pl.intersection(side(final_line, [(30, 49.0), (30, 54.3)])); pl_west = pl.difference(pl_east)
# Secret protocol line of 23 Aug 1939: "approximately by the line of the rivers Narev, Vistula and San".
pact_line = [(22.0, 53.50), (21.3, 52.90), (21.0, 52.60), (21.0, 52.23), (21.3, 51.70), (21.75, 51.0), (21.75, 50.68), (22.25, 50.40), (22.75, 49.78), (22.60, 49.40), (22.70, 49.05)]

regions = {k: v for k, v in w38.items() if k not in ("Germany", "Poland", "Czechoslovakia", "Lithuania")}
regions.update({"Germany": de_core, "Sudetenland": sudeten, "Bohemia-Moravia": czech, "Slovakia": slovakia, "Carpatho-Ukraine": carp,
                "Lithuania": lt, "Memel": memel, "Poland-West": pl_west, "Poland-East": pl_east})
out = []
for name, g in regions.items():
    if not g.intersects(BB): continue
    g = g.intersection(BB).simplify(0.03, preserve_topology=True)
    polys = [g] if isinstance(g, Polygon) else [p for p in getattr(g, "geoms", []) if isinstance(p, Polygon)]
    polys = [p for p in polys if p.area > 0.01]
    if not polys: continue
    r = lambda cs: [[round(x, 3), round(y, 3)] for x, y in cs]
    out.append({"name": name, "polys": [{"outer": r(p.exterior.coords), "holes": [r(h.coords) for h in p.interiors if Polygon(h).area > 0.01]} for p in polys]})
Path(__file__).resolve().parents[1].joinpath("data/europe-1938.json").write_text(json.dumps(
    {"source": "historical-basemaps world_1930/world_1938 (A. Ourednik, GPL-3.0) + hand corrections in tools/prep_map.py",
     "regions": out, "lines": {"pact": pact_line, "final": final_line}}, separators=(",", ":")))
print(len(out), {k: round(v.area, 2) for k, v in regions.items() if k in ("Sudetenland", "Bohemia-Moravia", "Slovakia", "Carpatho-Ukraine", "Memel", "Poland-West", "Poland-East")})
