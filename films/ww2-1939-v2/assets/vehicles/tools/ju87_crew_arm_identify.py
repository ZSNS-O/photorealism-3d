#!/usr/bin/env python3 -I
"""Repair round 1: find the residual right arm of the pilot figure in the Ju 87 GLB (thingiverse-5595097).

Review T4a found a 16 cm sphere on a stalk at about (x 1.37, y 2.6-2.9, z +0.30) in the exported frame, i.e. raw GLB frame
(+Z nose) (x -0.30, y 2.75, z 1.37). It is the figure's right shoulder ball, upper arm, elbow ball and forearm: all four are
smooth, low-poly rounded capsules of the same construction as the already removed torso/head/legs (see data/ju87-crew-tris.json),
they sit directly beside the removed torso (x -0.258) and cap, and the removed hand patch (x -0.32, y 2.43-2.47, z 1.38-1.55)
ends in the forearm. They were not selected by ju87_crew_identify.py because the shoulder and upper arm are smooth-joined
(dihedral < 40 deg) to the big airframe patch, which pushes that patch's bbox outside the cockpit box.

Method: starting from the triangles that are not already in the crew list, inside the arm box, keep only small (< 400 mm2)
short-edge (< 0.07 m) triangles, then keep smooth (dihedral < 30 deg) connected components of >= 100 triangles. This drops the large
flat cockpit-wall panels and the long sliver triangles that touch the arm.
Usage: python3 -I ju87_crew_arm_identify.py GLB_PATH CREW_JSON OUT_JSON
"""
import json, struct, sys, hashlib
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from ju87_crew_identify import load, weld, adjacency, labels

def main(glb, crew_json, out):
    pos, idx = load(glb); T = pos[idx]; t = weld(pos, idx)
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); area = 0.5 * np.linalg.norm(n, axis=1); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-30)[:, None]
    a, b = adjacency(t); ang = np.degrees(np.arccos(np.clip((n[a] * n[b]).sum(1), -1, 1)))
    cd = json.load(open(crew_json)); crew = np.zeros(len(idx), bool)
    for s, l in cd['runs']: crew[s:s + l] = True
    cen = T.mean(1); box = [-0.40, -0.19, 2.30, 2.83, 1.15, 1.65]
    edge = np.max(np.linalg.norm(T - np.roll(T, 1, axis=1), axis=2), axis=1)
    cand = (~crew) & (cen[:, 0] > box[0]) & (cen[:, 0] < box[1]) & (cen[:, 1] > box[2]) & (cen[:, 1] < box[3]) & (cen[:, 2] > box[4]) & (cen[:, 2] < box[5]) & (area < 4e-4) & (edge < 0.07)
    sel = cand[a] & cand[b] & (ang < 30); lab = labels(len(t), a[sel], b[sel])
    u, c = np.unique(lab[cand], return_counts=True); keep = np.zeros(len(idx), bool)
    for k, cn in zip(u, c):
        if cn >= 100:
            m = cand & (lab == k); P = T[m].reshape(-1, 3); keep |= m
            print('component', int(k), int(cn), 'tris bbox', P.min(0).round(3), P.max(0).round(3))
    P = T[keep].reshape(-1, 3); print('arm triangles', int(keep.sum()), 'bbox', P.min(0).round(3), P.max(0).round(3))
    ids = np.where(keep)[0]; runs = []; s = p = ids[0]
    for i in ids[1:]:
        if i != p + 1: runs.append([int(s), int(p - s + 1)]); s = i
        p = i
    runs.append([int(s), int(p - s + 1)])
    json.dump({'glb_sha256': hashlib.sha256(open(glb, 'rb').read()).hexdigest(), 'triangles_total': int(len(idx)), 'arm_triangles': int(keep.sum()),
               'bbox_min': P.min(0).round(4).tolist(), 'bbox_max': P.max(0).round(4).tolist(), 'runs': runs,
               'note': 'residual right arm of the pilot figure (shoulder ball, upper arm, elbow ball, forearm); run-length [start,len] triangle indices in GLB index order; model frame +Z nose; applied in addition to ju87-crew-tris.json'}, open(out, 'w'))
    print('runs', len(runs), '->', out)

if __name__ == '__main__': main(*sys.argv[1:4])
