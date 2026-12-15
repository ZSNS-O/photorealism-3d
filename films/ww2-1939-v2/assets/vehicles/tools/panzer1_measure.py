#!/usr/bin/env python3 -I
"""Re-measure the Thingiverse 4223154 'Panzer 1 Ausf. A' GLB: hull envelope, wheel count, wheel/idler/sprocket centres and radii.
Method: take thin X slabs through the right-hand running gear, find connected components (shared welded vertices) of triangles that lie
fully inside the slab and report their (z,y) bounding boxes. Road wheels show up as equal ~0.487 m discs (the slab x 0.76 - 0.79 holds only wheels).
Usage: python3 -I panzer1_measure.py GLB_PATH OUT_JSON   (model frame: +Z nose, Y up, X lateral, metres as stored in the GLB)"""
import json, struct, sys
import numpy as np

def load(path):
    b = open(path, 'rb').read(); _, _, length = struct.unpack('<4sII', b[:12]); off = 12
    while off < length:
        cl, ct = struct.unpack('<II', b[off:off + 8]); d = b[off + 8:off + 8 + cl]; off += 8 + cl
        if ct == 0x4E4F534A: js = json.loads(d)
        elif ct == 0x004E4942: bin_ = d
    p = js['meshes'][0]['primitives'][0]
    def acc(i, n):
        a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; ct = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
        return np.frombuffer(bin_, dtype=ct, count=a['count'] * n, offset=bv.get('byteOffset', 0) + a.get('byteOffset', 0))
    return acc(p['attributes']['POSITION'], 3).reshape(-1, 3).astype(np.float64), acc(p['indices'], 1).astype(np.int64).reshape(-1, 3)

def comps(n, a, b):
    lab = np.arange(n)
    while True:
        m = np.minimum(lab[a], lab[b]); new = lab.copy(); np.minimum.at(new, a, m); np.minimum.at(new, b, m); new = new[new]
        if (new == lab).all(): return lab
        lab = new

pos, idx = load(sys.argv[1]); T = pos[idx]
q = np.round(pos / 1e-5).astype(np.int64); _, inv = np.unique(q, axis=0, return_inverse=True); t = inv.reshape(-1)[idx]
res = {'triangles': int(len(idx)), 'bbox_min': pos.min(0).round(4).tolist(), 'bbox_max': pos.max(0).round(4).tolist(), 'size': (pos.max(0) - pos.min(0)).round(4).tolist()}
def slab(xa, xb, mincount=120):
    m = ((T[:, :, 0] >= xa) & (T[:, :, 0] <= xb)).all(1)
    if m.sum() < 50: return []
    tt = t[m]; sub = np.unique(tt.ravel()); rm = -np.ones(t.max() + 1, int); rm[sub] = np.arange(len(sub)); t2 = rm[tt]
    lab = comps(len(sub), np.r_[t2[:, 0], t2[:, 1]], np.r_[t2[:, 1], t2[:, 2]]); comp = lab[t2[:, 0]]; out = []
    for k, c in zip(*np.unique(comp, return_counts=True)):
        if c < mincount: continue
        P = T[m][comp == k].reshape(-1, 3); mn, mx = P.min(0), P.max(0)
        out.append({'tris': int(c), 'z': [round(mn[2], 3), round(mx[2], 3)], 'y': [round(mn[1], 3), round(mx[1], 3)], 'x': [round(mn[0], 3), round(mx[0], 3)]})
    return sorted(out, key=lambda r: r['z'][0])
wheels = slab(0.76, 0.79, 300)
road = [w for w in wheels if abs((w['z'][1] - w['z'][0]) - (w['y'][1] - w['y'][0])) < 0.03 and (w['z'][1] - w['z'][0]) > 0.4 and w['z'][0] > -1.5 and w['z'][1] < 1.4]
res['road_wheels_right'] = [{'zc': round((w['z'][0] + w['z'][1]) / 2, 3), 'yc': round((w['y'][0] + w['y'][1]) / 2, 3), 'diameter': round(w['z'][1] - w['z'][0], 3)} for w in road]
res['road_wheel_count_per_side'] = len(road)
idl = [w for w in slab(0.70, 0.76, 150) if w['z'][1] < -1.4 and w['tris'] > 150]
spr = [w for w in slab(0.70, 0.79, 300) if w['z'][0] > 1.2 and w['tris'] > 300]
res['idler_right'] = idl[0] if idl else None; res['sprocket_right'] = spr[-1] if spr else None
res['idler_bottom_above_ground_m'] = idl[0]['y'][0] if idl else None
print(json.dumps(res, indent=1)); json.dump(res, open(sys.argv[2], 'w'), indent=1)
