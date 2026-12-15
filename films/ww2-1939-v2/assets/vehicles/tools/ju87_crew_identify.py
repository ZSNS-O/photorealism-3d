#!/usr/bin/env python3 -I
"""Identify the seated pilot figure inside the Ju 87 GLB (thingiverse-5595097) by geometry.

Method (all numbers are printed to stdout and copied into evidence.md):
 1. Weld vertices by position (1e-5 m) and build triangle adjacency.
 2. Connected components over shared vertices: the model has 41 components. The crew figure is NOT a separate
    component (head/torso/limbs are fused to the seat/fuselage shell), so step 3 is needed.
 3. Segment into smooth patches: triangles joined across edges whose dihedral angle < 40 deg. The figure consists of
    big rounded patches (cap+head+torso 5145 tris, legs 2931/1920/1823, arms 2762 ...); cockpit hardware is flat/faceted.
 4. Select patches with >= 500 tris whose bbox lies inside the cockpit box x[-0.5,0.5] y[2.0,3.2] z[1.1,2.0] (model
    frame, +Z nose). Then grow by small patches (<500 tris, bbox diagonal <= 0.30 m) inside the figure box
    x[-0.34,0.26] y[2.05,3.2] z[1.1,1.96] that share a vertex with the selection (hands, cuffs, boots, belt buckles).
 5. Write run-length encoded triangle indices to data/ju87-crew-tris.json together with the GLB sha256 and counts.
Usage: python3 -I ju87_crew_identify.py GLB_PATH OUT_JSON
"""
import json, struct, sys, hashlib
import numpy as np

def load(path):
    b = open(path, 'rb').read()
    _, _, length = struct.unpack('<4sII', b[:12]); off = 12; js = bin_ = None
    while off < length:
        cl, ct = struct.unpack('<II', b[off:off + 8]); d = b[off + 8:off + 8 + cl]; off += 8 + cl
        if ct == 0x4E4F534A: js = json.loads(d)
        elif ct == 0x004E4942: bin_ = d
    p = js['meshes'][0]['primitives'][0]
    def acc(i, n):
        a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]
        ct = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(bin_, dtype=ct, count=a['count'] * n, offset=o)
    pos = acc(p['attributes']['POSITION'], 3).reshape(-1, 3).astype(np.float64)
    idx = acc(p['indices'], 1).astype(np.int64).reshape(-1, 3)
    return pos, idx

def weld(pos, idx, tol=1e-5):
    q = np.round(pos / tol).astype(np.int64)
    _, inv = np.unique(q, axis=0, return_inverse=True)
    return inv.reshape(-1)[idx]

def adjacency(t):
    n = len(t)
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); tri = np.tile(np.arange(n), 3); e.sort(axis=1)
    key = e[:, 0].astype(np.int64) * (t.max() + 1) + e[:, 1]
    order = np.argsort(key, kind='stable'); key = key[order]; tri = tri[order]
    same = key[1:] == key[:-1]; grp = np.cumsum(np.r_[True, ~same]) - 1; cnt = np.bincount(grp)
    sel = np.where(cnt[grp[:-1]] == 2)[0]; sel = sel[same[sel]]
    return tri[sel], tri[sel + 1]

def labels(n, a, b):
    lab = np.arange(n)
    while True:
        m = np.minimum(lab[a], lab[b]); new = lab.copy()
        np.minimum.at(new, a, m); np.minimum.at(new, b, m); new = new[new]
        if (new == lab).all(): return lab
        lab = new

def main(glb, out):
    pos, idx = load(glb); T = pos[idx]; t = weld(pos, idx)
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-30)[:, None]
    a, b = adjacency(t)
    ang = np.degrees(np.arccos(np.clip((n[a] * n[b]).sum(1), -1, 1)))
    # (2) plain connected components
    vl = labels(t.max() + 1, np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])   # vertex-sharing components
    cc = np.unique(vl[t[:, 0]], return_counts=True)[1]
    print('triangles', len(idx), 'welded verts', t.max() + 1, 'connected components (shared vertices)', len(cc), 'largest', int(cc.max()),
          'next', sorted(cc.tolist())[-3:-1][::-1])
    # (3) smooth patches
    lab = labels(len(t), a[ang < 40], b[ang < 40]); u, inv, c = np.unique(lab, return_inverse=True, return_counts=True)
    print('smooth patches (<40 deg)', len(u), 'patches>=500 tris', int((c >= 500).sum()))
    def inbox(mn, mx, bx):
        return (mn >= np.array([bx[0], bx[2], bx[4]])).all() and (mx <= np.array([bx[1], bx[3], bx[5]])).all()
    core = [-0.5, 0.5, 2.0, 3.2, 1.1, 2.0]; fig = [-0.34, 0.26, 2.05, 3.2, 1.1, 1.96]
    sel = np.zeros(len(idx), bool); info = {}
    for k in range(len(u)):
        m = inv == k; P = T[m].reshape(-1, 3); info[k] = (m, P.min(0), P.max(0), c[k])
        if c[k] >= 500 and inbox(P.min(0), P.max(0), core): sel |= m
    big = int(sel.sum()); print('stage A (big rounded patches in cockpit box):', big, 'tris')
    for _ in range(4):
        sv = np.zeros(t.max() + 1, bool); sv[t[sel].reshape(-1)] = True; touch = sv[t].any(1); added = 0
        for k, (m, mn, mx, cnt) in info.items():
            if cnt >= 500 or sel[m].all() or cnt < 3: continue
            if inbox(mn, mx, fig) and np.linalg.norm(mx - mn) <= 0.30 and touch[m].any(): sel |= m; added += 1
        if not added: break
    P = T[sel].reshape(-1, 3)
    print('stage B (small attached patches): +', int(sel.sum()) - big)
    print('crew triangles', int(sel.sum()), 'of', len(idx), 'bbox min', P.min(0).round(3), 'max', P.max(0).round(3), 'size', (P.max(0) - P.min(0)).round(3))
    ids = np.where(sel)[0]; runs = []; s = p = ids[0]
    for i in ids[1:]:
        if i != p + 1: runs.append([int(s), int(p - s + 1)]); s = i
        p = i
    runs.append([int(s), int(p - s + 1)])
    sha = hashlib.sha256(open(glb, 'rb').read()).hexdigest()
    json.dump({'glb_sha256': sha, 'triangles_total': int(len(idx)), 'crew_triangles': int(sel.sum()), 'bbox_min': P.min(0).round(4).tolist(),
               'bbox_max': P.max(0).round(4).tolist(), 'runs': runs, 'note': 'run-length [start,len] triangle indices in GLB index order; model frame +Z nose'}, open(out, 'w'))
    print('runs', len(runs), '->', out)

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
