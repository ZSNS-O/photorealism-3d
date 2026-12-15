// Procedural trees for the town and border sets (seeded, metric, Y up). Repair round 1: the first version (forked sticks + large flat
// green cards + banded cones) was rejected. This version has
//   * deciduous: tapered, gently curved trunk + 3 levels of branches (primary/secondary/twig), crown clipped to an ellipsoid, and
//     ~200 ALPHA-TESTED leaf-cluster cards per tree (each card is a canvas-drawn twig with ~60 small leaves, ~10 cm each), oriented
//     outward from the crown centre (volumetric shading) and darkened inside the crown (cheap AO);
//   * conifer (spruce): straight tapered leader, whorls of drooping branches, and alpha-tested needle-spray cards along each branch
//     (no cones, no bands).
// All textures are drawn in code (no download, no licence). Leaf/needle cards use alphaTest + alphaToCoverage (MSAA) so no sorting is
// needed and they cast leaf-shaped shadows.
import * as THREE from 'three';
import { mulberry32, makeCanvas } from './_common.js';

const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);

// ---- procedural alpha textures ---------------------------------------------------------------------------------------------
function leafClusterTexture(seed = 3) {
  const N = 256; const c = makeCanvas(N, N); const x = c.getContext('2d'); const r = mulberry32(seed); x.clearRect(0, 0, N, N);
  const leaf = (px, py, ang, len, wid, shade) => {
    x.save(); x.translate(px, py); x.rotate(ang);
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(len * 0.25, -wid, len * 0.7, -wid * 0.8, len, 0); x.bezierCurveTo(len * 0.7, wid * 0.8, len * 0.25, wid, 0, 0); x.closePath();
    const g = x.createLinearGradient(0, -wid, 0, wid); g.addColorStop(0, `hsl(${92 + r() * 14},${38 + r() * 12}%,${30 + shade * 22}%)`); g.addColorStop(1, `hsl(${88 + r() * 14},${40 + r() * 10}%,${22 + shade * 16}%)`);
    x.fillStyle = g; x.fill(); x.strokeStyle = `hsla(80,30%,${55 + shade * 20}%,0.55)`; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(len * 0.92, 0); x.stroke(); x.restore();
  };
  // twig skeleton: a main stem and 5 curved side twigs; leaves alternate along each
  const twig = (x0, y0, ang, L, n, leafLen) => {
    x.strokeStyle = 'rgba(60,45,28,1)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(x0, y0);
    const pts = []; let px = x0, py = y0, a = ang; for (let i = 0; i <= n; i++) { pts.push([px, py, a]); px += Math.cos(a) * L / n; py += Math.sin(a) * L / n; a += (r() - 0.5) * 0.25; x.lineTo(px, py); } x.stroke();
    pts.forEach(([ex, ey, ea], i) => { if (i < 1) return; const side = i % 2 ? 1 : -1; leaf(ex, ey, ea + side * (0.7 + r() * 0.5), leafLen * (0.85 + r() * 0.3), leafLen * 0.34, r()); if (r() < 0.6) leaf(ex, ey, ea - side * (0.7 + r() * 0.5), leafLen * (0.8 + r() * 0.3), leafLen * 0.34, r()); });
    leaf(px, py, a, leafLen * 1.05, leafLen * 0.36, r());
  };
  twig(N * 0.5, N * 0.96, -Math.PI / 2, N * 0.74, 9, 46);
  for (let k = 0; k < 6; k++) { const t = 0.22 + k * 0.11; const sx = N * 0.5 + (r() - 0.5) * 8, sy = N * 0.96 - N * 0.74 * t; twig(sx, sy, -Math.PI / 2 + (k % 2 ? 1 : -1) * (0.7 + r() * 0.45), N * (0.30 - t * 0.12), 5, 40); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

function spraySprayTexture(seed = 4) {
  const W = 128, H = 256; const c = makeCanvas(W, H); const x = c.getContext('2d'); const r = mulberry32(seed); x.clearRect(0, 0, W, H);
  // a spruce spray: central rachis (bottom = branch, top = tip) with dense short needle strokes in a herringbone
  x.lineCap = 'round';
  x.strokeStyle = 'rgba(52,38,26,1)'; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, 4); x.stroke();
  for (let y = H - 6; y > 6; y -= 2.6) {
    const t = 1 - y / H; const span = (14 + 38 * Math.sin(Math.min(1, (1 - t) * 1.25) * Math.PI * 0.62)) * (0.7 + r() * 0.5);
    for (const s of [-1, 1]) {
      const n = 2; for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + s * (0.85 + r() * 0.5); const ex = W / 2 + Math.cos(a) * span * (0.6 + r() * 0.5), ey = y + Math.sin(a) * span * 0.45 + 6;
        x.strokeStyle = `hsl(${112 + r() * 14},${32 + r() * 12}%,${22 + r() * 16}%)`; x.lineWidth = 3.2 + r() * 1.6; x.beginPath(); x.moveTo(W / 2, y); x.lineTo(ex, ey); x.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

// ---- geometry helpers --------------------------------------------------------------------------------------------------------
function tube(parts, a, b, r0, r1, color, seg = 5) {
  const len = a.distanceTo(b); if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true); g.translate(0, len / 2, 0);
  _q.setFromUnitVectors(UP, _v.copy(b).sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a, _q, new THREE.Vector3(1, 1, 1)));
  const n = g.attributes.position.count; const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = i >= n / 2 ? 1 : 0.88; c[i * 3] = color.r * k; c[i * 3 + 1] = color.g * k; c[i * 3 + 2] = color.b * k; } // slight darkening toward the thick end
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); parts.push(g);
}
function mergeNonIndexed(parts) {
  const geos = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  let total = 0; for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose?.(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
const unit = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

// placements: [{x, y, z, scale, kind, seed}]  kind: 'deciduous' | 'conifer'
export function buildTrees(placements, { seed = 5, leafColor = 0x6f8a3a, leafJitter = 0.16, leafCardsPerTree = 200, barkColor = 0x4a3f33, conifer = 0x5d8449 } = {}) {
  const rnd = mulberry32(seed); const bark = new THREE.Color(barkColor);
  const parts = []; const leaves = []; const leafCols = []; const sprays = []; const sprayCols = [];
  const leafBase = new THREE.Color(leafColor), coniferBase = new THREE.Color(conifer);

  const addLeaf = (list, cols, pos, normal, size, spin, col, inside) => {
    _q.setFromUnitVectors(_z, normal); const qs = new THREE.Quaternion().setFromAxisAngle(_z, spin); _q.multiply(qs);
    _s.set(size, size, size); _m.compose(pos, _q, _s); list.push(_m.clone());
    const c = col.clone(); c.multiplyScalar(0.6 + 0.4 * inside); cols.push(c);
  };

  for (const p of placements) {
    const r = mulberry32(p.seed ?? Math.floor(rnd() * 1e9)); const sc = p.scale ?? 1; const o = new THREE.Vector3(p.x, p.y ?? 0, p.z);
    if ((p.kind ?? 'deciduous') === 'deciduous') {
      const H = (8.5 + r() * 4) * sc, trunkR = (0.2 + r() * 0.1) * sc; const trunkH = H * (0.30 + r() * 0.08);
      const Rx = (3.0 + r() * 1.5) * sc, Ry = (3.3 + r() * 1.4) * sc; const centre = o.clone().add(new THREE.Vector3(0, trunkH + Ry * 0.62, 0));
      const barkCol = () => bark.clone().multiplyScalar(0.8 + r() * 0.35);
      // trunk with slight lean and flare
      const mid = o.clone().add(new THREE.Vector3((r() - 0.5) * 0.35, trunkH * 0.5, (r() - 0.5) * 0.35)); const top = o.clone().add(new THREE.Vector3((r() - 0.5) * 0.4, trunkH, (r() - 0.5) * 0.4));
      tube(parts, o.clone().add(new THREE.Vector3(0, -0.1, 0)), mid, trunkR * 1.35, trunkR * 0.95, barkCol(), 7); tube(parts, mid, top, trunkR * 0.95, trunkR * 0.7, barkCol(), 7);
      let budget = leafCardsPerTree;
      const inCrown = (pt) => { const dx = (pt.x - centre.x) / Rx, dy = (pt.y - centre.y) / Ry, dz = (pt.z - centre.z) / Rx; return dx * dx + dy * dy + dz * dz; };
      const cluster = (pt, count, spread) => {
        for (let i = 0; i < count && budget > 0; i++) {
          const q = pt.clone().add(new THREE.Vector3((r() - 0.5) * spread, (r() - 0.5) * spread * 0.8, (r() - 0.5) * spread));
          const e = inCrown(q); if (e > 1.35) continue; budget--;
          const out = q.clone().sub(centre); out.y *= 0.8; out.normalize().add(new THREE.Vector3((r() - 0.5) * 0.9, (r() - 0.5) * 0.9 + 0.15, (r() - 0.5) * 0.9)).normalize();
          const col = leafBase.clone(); col.offsetHSL((r() - 0.5) * 0.05, (r() - 0.5) * 0.15, (r() - 0.5) * leafJitter);
          addLeaf(leaves, leafCols, q, out, (1.3 + r() * 0.7) * sc, r() * 6.283, col, Math.min(1, 0.35 + (1 - Math.min(1, e)) * 0.2 + Math.max(0, out.y) * 0.45));
        }
      };
      // branch recursion: level 0 primary, 1 secondary, 2 twig
      const grow = (start, dir, len, rad, level) => {
        const dir2 = dir.clone().add(new THREE.Vector3((r() - 0.5) * 0.35, 0.12 + (level === 0 ? 0.1 : 0.0), (r() - 0.5) * 0.35)).normalize(); // gentle bend + upward lean
        const m = start.clone().addScaledVector(dir, len * 0.5); const end = m.clone().addScaledVector(dir2, len * 0.5); end.y -= level === 2 ? len * 0.08 : 0;
        tube(parts, start, m, rad, rad * 0.8, barkCol(), level === 2 ? 3 : 4); tube(parts, m, end, rad * 0.8, rad * 0.55, barkCol(), level === 2 ? 3 : 4);
        if (level === 2) { cluster(end, 5, 1.3 * sc); cluster(m, 2, 1.0 * sc); return; }
        const kids = level === 0 ? 3 : 2;
        for (let k = 0; k < kids; k++) {
          const t = 0.45 + 0.28 * k; const base = m.clone().lerp(end, Math.min(1, t));
          const d = dir2.clone().add(new THREE.Vector3((r() - 0.5) * 1.5, (r() - 0.35) * 0.8, (r() - 0.5) * 1.5)).normalize();
          grow(base, d, len * (0.6 + r() * 0.15), rad * 0.55, level + 1);
        }
        grow(end, dir2.clone().add(new THREE.Vector3((r() - 0.5) * 0.4, 0.1, (r() - 0.5) * 0.4)).normalize(), len * 0.55, rad * 0.5, level + 1); // continue the leader
      };
      const nPrim = 5 + Math.floor(r() * 3);
      for (let k = 0; k < nPrim; k++) {
        const az = (k / nPrim) * 6.283 + r() * 0.8, el = 0.5 + r() * 0.65; // radians above horizontal
        const d = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
        const start = top.clone().lerp(mid, r() * 0.25).add(new THREE.Vector3(0, -0.2 + k * 0.28 / nPrim * 1.5, 0));
        budget = Math.floor(leafCardsPerTree * 0.8 / nPrim); // per-branch share so the whole crown is covered, not just the first branch
        grow(start, d, Rx * (0.62 + r() * 0.22), trunkR * 0.5, 0);
      }
      budget = Math.floor(leafCardsPerTree * 0.4);
      // dense inner fill so the crown reads as a solid mass of leaves
      for (let i = 0; i < 90 && budget > 0; i++) { const pt = centre.clone().add(new THREE.Vector3((r() - 0.5) * 1.6 * Rx, (r() - 0.45) * 1.6 * Ry, (r() - 0.5) * 1.6 * Rx)); if (inCrown(pt) < 0.95) cluster(pt, 1, 0.3); }
    } else {
      // spruce: straight tapered leader, drooping branch whorls, needle sprays
      const H = (11 + r() * 6) * sc; const R0 = (2.0 + r() * 0.6) * sc; const base = o.clone();
      const leaderTop = o.clone().add(new THREE.Vector3((r() - 0.5) * 0.3, H, (r() - 0.5) * 0.3));
      tube(parts, base.clone().add(new THREE.Vector3(0, -0.1, 0)), leaderTop, 0.24 * sc, 0.03 * sc, bark.clone().multiplyScalar(0.7), 7);
      const whorls = 19 + Math.floor(r() * 4);
      for (let i = 0; i < whorls; i++) {
        const t = i / (whorls - 1); const y = H * (0.14 + t * 0.84); const rad = R0 * Math.pow(1 - t * 0.96, 0.95) * (0.85 + r() * 0.3); const nb = 6 + Math.floor((1 - t) * 3);
        for (let k = 0; k < nb; k++) {
          const az = (k / nb) * 6.283 + i * 1.7 + r() * 0.5; const dirH = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
          const s0 = o.clone().add(new THREE.Vector3(0, y, 0)); const droop = 0.3 + (1 - t) * 0.25; const e = s0.clone().addScaledVector(dirH, rad).add(new THREE.Vector3(0, -droop * rad + 0.25 * sc, 0));
          tube(parts, s0, e, 0.045 * sc * (1.2 - t * 0.7), 0.012 * sc, bark.clone().multiplyScalar(0.75), 3);
          // sprays: flat cards on the branch, plus vertical hanging curtains (visible from the side), as on a real spruce
          const along = e.clone().sub(s0).normalize(); const side = new THREE.Vector3().crossVectors(along, UP).normalize(); const nUp = new THREE.Vector3().crossVectors(side, along).normalize();
          const place = (f, vertical, dropY, wid, len) => {
            const pt = s0.clone().lerp(e, f).addScaledVector(along, len * 0.42).add(new THREE.Vector3(0, dropY, 0));
            const nrmv = vertical ? side : nUp; const basis = new THREE.Matrix4().makeBasis(vertical ? nUp : side, along, nrmv.clone());
            if (vertical) { basis.makeBasis(new THREE.Vector3().crossVectors(along, side).normalize().negate(), along, side.clone()); }
            _q.setFromRotationMatrix(basis); _s.set(wid, len, 1); _m.compose(pt, _q, _s); sprays.push(_m.clone());
            const c = coniferBase.clone(); c.offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.06); c.multiplyScalar(0.62 + 0.38 * Math.min(1, 0.4 + t * 0.6 + (vertical ? 0 : 0.2))); sprayCols.push(c);
          };
          const L1 = rad * 0.7 + 0.95 * sc, W1 = (1.8 - t * 0.6) * sc;
          place(0.35, false, 0.0, W1, L1); place(0.62, false, -0.05 * sc, W1 * 0.9, L1 * 0.9); place(0.40, true, -0.28 * sc, W1 * 0.8, L1 * 0.85); place(0.70, true, -0.45 * sc, W1 * 0.75, L1 * 0.8);
        }
      }
    }
  }
  const group = new THREE.Group(); group.name = 'trees';
  const branchGeo = mergeNonIndexed(parts);
  const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const bm = new THREE.Mesh(branchGeo, barkMat); bm.castShadow = true; bm.receiveShadow = true; bm.name = 'tree_branches'; group.add(bm);
  // soft foliage shading: blend the card normal toward world-up so back faces and undersides do not go black (the real tree is lit from all sides by sky and bounce)
  const cardMat = (map, upMix) => { const m = new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true, transparent: false });
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), ${upMix.toFixed(2)}));`); };
    m.customProgramCacheKey = () => 'foliage' + upMix; return m; };
  if (leaves.length) {
    const lg = new THREE.PlaneGeometry(1, 1); lg.translate(0, 0.45, 0); // pivot near the stem end
    const im = new THREE.InstancedMesh(lg, cardMat(leafClusterTexture(), 0.45), leaves.length); leaves.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, leafCols[i]); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = false; im.name = 'leaf_clusters_alpha_tested'; im.frustumCulled = false; group.add(im);
  }
  if (sprays.length) {
    const sg = new THREE.PlaneGeometry(1, 1); // card spans the branch direction along local y
    const im = new THREE.InstancedMesh(sg, cardMat(spraySprayTexture(), 0.7), sprays.length); sprays.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, sprayCols[i]); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = false; im.name = 'needle_sprays_alpha_tested'; im.frustumCulled = false; group.add(im);
  }
  group.userData.info = { trees: placements.length, leafCards: leaves.length, needleSprays: sprays.length, branchTriangles: branchGeo.attributes.position.count / 3 };
  return group;
}
