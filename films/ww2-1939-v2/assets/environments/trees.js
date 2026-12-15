// Procedural trees for the town and border sets (seeded, metric). Deciduous: recursive tapered branches + instanced leaf cards.
// Conifer: trunk + jagged stacked skirts. No textures (vertex colours), so rights are procedural-only.
import * as THREE from 'three';
import { mulberry32 } from './_common.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();

function taperedCylinder(parts, a, b, r0, r1, color, seg = 5) {
  const len = a.distanceTo(b); if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  g.translate(0, len / 2, 0);
  _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a, _q, new THREE.Vector3(1, 1, 1)));
  const n = g.attributes.position.count; const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv');
  parts.push(g);
}

function mergeNonIndexed(parts) {
  const geos = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  let total = 0; for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose?.(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

// placements: [{x, y, z, scale, kind, seed}]  kind: 'deciduous' | 'conifer'
export function buildTrees(placements, { seed = 5, leafColor = 0x4f6a2c, leafJitter = 0.18, leafCardsPerTree = 180, barkColor = 0x3c3128 } = {}) {
  const rnd = mulberry32(seed); const bark = new THREE.Color(barkColor);
  const parts = [], leaves = [], leafCols = []; const leafBase = new THREE.Color(leafColor);
  for (const p of placements) {
    const r = mulberry32(p.seed ?? Math.floor(rnd() * 1e9)); const sc = p.scale ?? 1; const o = new THREE.Vector3(p.x, p.y ?? 0, p.z);
    if ((p.kind ?? 'deciduous') === 'deciduous') {
      const H = (6 + r() * 4) * sc, trunkR = (0.16 + r() * 0.1) * sc;
      const top = o.clone().add(new THREE.Vector3((r() - 0.5) * 0.5, H * 0.32, (r() - 0.5) * 0.5));
      taperedCylinder(parts, o, top, trunkR, trunkR * 0.7, bark.clone().multiplyScalar(0.8 + r() * 0.3), 6);
      const crown = (4.6 + r() * 1.8) * sc; let leafBudget = leafCardsPerTree;
      const grow = (start, dir, len, rad, depth) => {
        const end = start.clone().addScaledVector(dir, len);
        taperedCylinder(parts, start, end, rad, rad * 0.62, bark.clone().multiplyScalar(0.85 + r() * 0.3), 5);
        if (depth >= 3) {
          const n = Math.min(leafBudget, Math.round(leafCardsPerTree / 14)); leafBudget -= n;
          for (let i = 0; i < n; i++) {
            _v.set((r() - 0.5), (r() - 0.35) * 0.8, (r() - 0.5)).normalize().multiplyScalar(crown * 0.34 * (0.35 + r() * 0.8)).add(end);
            _e.set(r() * 6.28, r() * 6.28, r() * 6.28); _q.setFromEuler(_e); const ls = (0.7 + r() * 0.8) * sc * 1.15; _s.set(ls, ls, ls);
            _m.compose(_v, _q, _s); leaves.push(_m.clone());
            const c = leafBase.clone(); c.offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.15, (r() - 0.5) * leafJitter); leafCols.push(c);
          }
          return;
        }
        const kids = depth === 0 ? 4 : 3;
        for (let k = 0; k < kids; k++) {
          const d = dir.clone().add(new THREE.Vector3((r() - 0.5) * 1.7, 0.05 + r() * 0.35, (r() - 0.5) * 1.7)).normalize();
          grow(end, d, len * (0.62 + r() * 0.2), rad * 0.6, depth + 1);
        }
      };
      grow(top, new THREE.Vector3(0, 1, 0), crown * 0.85, trunkR * 0.7, 0);
    } else {
      const H = (9 + r() * 6) * sc, layers = 9 + Math.floor(r() * 3);
      const top = o.clone().add(new THREE.Vector3(0, H, 0));
      taperedCylinder(parts, o, top, 0.22 * sc, 0.04 * sc, bark.clone().multiplyScalar(0.8), 6);
      for (let i = 0; i < layers; i++) {
        const t = i / (layers - 1); const rad = (1 - t * 0.92) * 2.4 * sc * (0.85 + r() * 0.3), h = (1.9 + (1 - t) * 0.8) * sc;
        const g = new THREE.ConeGeometry(rad, h, 8, 1, true); const pos = g.attributes.position;
        for (let k = 0; k < pos.count; k++) { if (pos.getY(k) < 0) { const j = 0.8 + r() * 0.45; pos.setX(k, pos.getX(k) * j); pos.setZ(k, pos.getZ(k) * j); pos.setY(k, pos.getY(k) - r() * 0.3 * sc); } }
        g.computeVertexNormals(); g.translate(o.x, o.y + (0.8 + t * (H - 1.6)) * (i === 0 ? 1 : 1) + 0.4 * sc, o.z);
        const col = new THREE.Color(0x1b2c18).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.06 + (1 - t) * -0.01);
        const n = g.attributes.position.count; const c = new Float32Array(n * 3); for (let k = 0; k < n; k++) { c[k * 3] = col.r; c[k * 3 + 1] = col.g; c[k * 3 + 2] = col.b; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); parts.push(g);
      }
    }
  }
  const group = new THREE.Group(); group.name = 'trees';
  const branchGeo = mergeNonIndexed(parts);
  const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const bm = new THREE.Mesh(branchGeo, barkMat); bm.castShadow = true; bm.receiveShadow = true; group.add(bm);
  if (leaves.length) {
    const lg = new THREE.PlaneGeometry(0.5, 0.42); lg.rotateX(0); const nrm = lg.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0.2); // soft up-facing normals, avoids per-card flicker
    const lm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(lg, lm, leaves.length); leaves.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, leafCols[i]); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = false; group.add(im);
  }
  group.userData.info = { trees: placements.length, leafCards: leaves.length, branchTriangles: branchGeo.attributes.position.count / 3 };
  return group;
}
