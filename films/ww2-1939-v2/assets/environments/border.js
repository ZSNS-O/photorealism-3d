// Border set: striped barrier (counterweighted timber-post pole), boarded customs hut with canopy and ivy, cobbled approach and
// dirt road, field ground with grass and a mixed treeline. Metric, Y up; road runs along z, barrier across it at z=0, hut at x=-9.
// Reference: the two 1 Sep 1939 border photos in T2 (staged re-enactment): white/dark striped pole ~4.8 m on two timber posts with a
// counterweight arm, cobbled road, light clapboard upper storey over a stucco ground floor with a canopy, ivy. The soldier-height
// scale (pole ~1.2 m above ground) is an eyeball estimate. No people, no insignia, no signs. CC0 textures + procedural cobbles.
import * as THREE from 'three';
import { createKit, mulberry32, planarUV, boxUV, periodicNoise, heightToNormalTexture } from './_common.js';
import { MeshBatch } from './meshbatch.js';
import { buildTrees } from './trees.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Procedural cobble (Worley) albedo + normal, tileable; tile ~1.6 m (stones ~ 0.11 m).
export function cobbleTextures(n = 1024, cells = 14, seed = 11) {
  const r = mulberry32(seed); const pts = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + 0.15 + r() * 0.7) / cells, (j + 0.15 + r() * 0.7) / cells, r()]);
  const h = new Float32Array(n * n), alb = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n; const ci = Math.floor(u * cells), cj = Math.floor(v * cells); let f1 = 9, f2 = 9, id = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + cells) % cells, jj = (cj + dj + cells) % cells; const p = pts[jj * cells + ii]; const px = p[0] + (ci + di < 0 ? -1 : ci + di >= cells ? 1 : 0), py = p[1] + (cj + dj < 0 ? -1 : cj + dj >= cells ? 1 : 0);
      const d = Math.hypot((u - px) * 1.0, (v - py) * 1.0) * cells; if (d < f1) { f2 = f1; f1 = d; id = p[2]; } else if (d < f2) f2 = d;
    }
    const e = Math.min(1, (f2 - f1) * 2.6); const dome = Math.sqrt(Math.max(0, 1 - f1 * f1 * 0.9)); const hh = Math.min(e, 1) * (0.6 + 0.4 * dome) * (0.85 + id * 0.15);
    h[y * n + x] = hh; const tone = 0.62 + id * 0.35; const m = 0.5 + 0.5 * Math.min(1, e * 1.6);
    const i4 = (y * n + x) * 4; alb[i4] = 138 * tone * m + 8; alb[i4 + 1] = 128 * tone * m + 8; alb[i4 + 2] = 112 * tone * m + 8; alb[i4 + 3] = 255;
  }
  const map = new THREE.DataTexture(new Uint8Array(alb.buffer), n, n, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 8; map.needsUpdate = true;
  const normal = heightToNormalTexture(h, n, n, 4.5); normal.anisotropy = 8;
  return { map, normal };
}

function stripedPoleTexture(len, stripe = 0.4, seed = 3) {
  const w = 64, hgt = 1024; const c = document.createElement('canvas'); c.width = w; c.height = hgt; const x = c.getContext('2d'); const r = mulberry32(seed);
  const n = Math.round(len / stripe); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#8e1d16' : '#e9e5da'; x.fillRect(0, i * hgt / n, w, hgt / n + 1); }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${40 + r() * 60},${30 + r() * 40},${20 + r() * 30},${0.05 + r() * 0.22})`; const s = 1 + r() * 4; x.fillRect(r() * w, r() * hgt, s, s * (1 + r() * 4)); }
  x.fillStyle = 'rgba(30,22,14,0.35)'; for (const yy of [0.01, 0.99]) x.fillRect(0, yy * hgt - 6, w, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export async function buildBorderSet({ kit = createKit(), seed = 1939, barrierAngleDeg = 0, fieldSize = 600, withTrees = true } = {}) {
  const root = new THREE.Group(); root.name = 'border_set'; const rnd = mulberry32(seed);

  // ---------- ground: field, road, cobbles ----------
  const mGrass = await kit.pbr('grass004', { color: new THREE.Color(0xa7a877), roughness: 1.0, useRoughMap: false, normalScale: 0.9 });
  const mMud = await kit.pbr('brown_mud_dry', { color: new THREE.Color(0xa59b88), roughness: 1.0, normalScale: 1.1 });
  const mGravel = await kit.pbr('gravel043', { color: new THREE.Color(0xa7a296), roughness: 1.0, normalScale: 0.8 });
  const field = new THREE.PlaneGeometry(fieldSize, fieldSize, 160, 160); field.rotateX(-Math.PI / 2);
  const hn = periodicNoise(64, 64, seed + 4, 4, 0.5, 3); const fp = field.attributes.position;
  const hsample = (x, z) => { const u = ((x / 210) % 1 + 1) % 1 * 64, v = ((z / 210) % 1 + 1) % 1 * 64; return hn[(Math.floor(v) % 64) * 64 + (Math.floor(u) % 64)]; };
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i); const roadFlat = Math.min(1, Math.max(0, (Math.abs(x) - 4) / 14)); fp.setY(i, (hsample(x, z) - 0.5) * 1.4 * roadFlat - 0.02); }
  field.computeVertexNormals(); planarUV(field, 2.4, ['x', 'z']);
  const fieldMesh = new THREE.Mesh(field, mGrass); fieldMesh.receiveShadow = true; fieldMesh.name = 'field_grass'; root.add(fieldMesh);
  // dirt road with ruts: 6 m wide strip along z, slightly above the field
  const roadW = 6.0, roadL = 260; const rg = new THREE.PlaneGeometry(roadW, roadL, 6, 130); rg.rotateX(-Math.PI / 2); const rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i); rp.setY(i, 0.015 - 0.035 * Math.exp(-Math.pow((Math.abs(x) - 1.05) / 0.3, 2))); } // wheel ruts
  rg.computeVertexNormals(); planarUV(rg, 2.2, ['x', 'z']);
  const roadMesh = new THREE.Mesh(rg, mMud); roadMesh.position.set(0, 0, -roadL / 2 + 45); roadMesh.receiveShadow = true; roadMesh.name = 'dirt_road'; root.add(roadMesh);
  // cobbled approach around the barrier (procedural setts), 12 m x 16 m
  const cob = cobbleTextures(1024, 14, seed); const cobMat = new THREE.MeshStandardMaterial({ map: cob.map, normalMap: cob.normal, roughness: 0.92 }); cobMat.normalScale.set(1.0, 1.0);
  cob.map.repeat.set(1, 1); const cg = new THREE.PlaneGeometry(12, 16); cg.rotateX(-Math.PI / 2); const cp = cg.attributes.uv; for (let i = 0; i < cp.count; i++) cp.setXY(i, cp.getX(i) * 12 / 1.6, cp.getY(i) * 16 / 1.6);
  const cobMesh = new THREE.Mesh(cg, cobMat); cobMesh.position.set(0, 0.03, 0); cobMesh.receiveShadow = true; cobMesh.name = 'cobbled_approach'; root.add(cobMesh);
  cobMat.userData = { license: 'procedural cobbles (Worley noise), no download' };
  // gravel shoulders either side of the cobbles
  for (const sx of [-1, 1]) { const g = new THREE.PlaneGeometry(3, 16); g.rotateX(-Math.PI / 2); planarUV(g, 1.6, ['x', 'z']); const m = new THREE.Mesh(g, mGravel); m.position.set(sx * 7.5, 0.02, 0); m.receiveShadow = true; root.add(m); }

  // ---------- striped barrier ----------
  const barrier = new THREE.Group(); barrier.name = 'barrier'; root.add(barrier);
  const posts = new THREE.Group(); barrier.add(posts);
  const timber = await kit.pbr('planks023a', { color: new THREE.Color(0xd9d6cc), roughness: 1.0, normalScale: 1.2 });
  const darkTimber = await kit.pbr('planks023a', { color: new THREE.Color(0x3d2f25), roughness: 1.0, normalScale: 1.2 });
  const postXs = [-2.3, 2.3];
  for (const px of postXs) {
    const upper = new THREE.BoxGeometry(0.24, 0.8, 0.24); boxUV(upper, 1.0); const lower = new THREE.BoxGeometry(0.24, 0.7, 0.24); boxUV(lower, 1.0);
    const u = new THREE.Mesh(upper, timber); u.position.set(px, 1.1, 0); u.castShadow = u.receiveShadow = true; const l = new THREE.Mesh(lower, darkTimber); l.position.set(px, 0.35, 0); l.castShadow = l.receiveShadow = true; posts.add(u, l);
  }
  // pole: tapered 4.8 m cylinder on the +x post pivot; counterweight arm behind it
  const poleLen = 4.8; const poleTex = stripedPoleTexture(poleLen); const paint = await kit.pbr('painted_metal014', { ao: false });
  const pn = paint.normalMap.clone(); pn.repeat.set(1, 3); pn.needsUpdate = true; const pr = paint.roughnessMap.clone(); pr.repeat.copy(pn.repeat); pr.needsUpdate = true;
  const poleMat = new THREE.MeshStandardMaterial({ map: poleTex, normalMap: pn, roughnessMap: pr, roughness: 0.9 }); poleMat.normalScale.set(0.6, 0.6); poleMat.userData = { license: 'CC0 ambientCG PaintedMetal014 maps + procedural stripes' };
  const pivot = new THREE.Group(); pivot.position.set(postXs[0], 1.16, 0.2); barrier.add(pivot); barrier.userData.pivot = pivot;
  const poleG = new THREE.CylinderGeometry(0.052, 0.07, poleLen + 0.6, 20); poleG.rotateZ(-Math.PI / 2); // along +x, thick end toward the pivot
  const pole = new THREE.Mesh(poleG, poleMat); pole.position.set((poleLen - 0.6) / 2 + 0.0, 0, 0); pole.castShadow = pole.receiveShadow = true; pole.name = 'striped_pole'; pivot.add(pole);
  const cwG = new THREE.BoxGeometry(0.55, 0.35, 0.4); boxUV(cwG, 0.8); const cw = new THREE.Mesh(cwG, await kit.pbr('gravel043', { color: new THREE.Color(0x6e6a62), roughness: 1.0 })); cw.position.set(-0.38, 0, 0); cw.castShadow = true; pivot.add(cw); // counterweight block
  const boltM = new THREE.MeshStandardMaterial({ color: 0x3a3733, metalness: 0.9, roughness: 0.55 });
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12), boltM); bolt.rotation.x = Math.PI / 2; bolt.position.set(0, 0, 0); pivot.add(bolt);
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.26), darkTimber); cradle.position.set(postXs[1], 1.19, 0.2); barrier.add(cradle); // rest on far post
  barrier.userData.setAngle = (deg) => { pivot.rotation.z = THREE.MathUtils.degToRad(deg); };
  barrier.userData.setAngle(barrierAngleDeg);
  barrier.position.set(0, 0, 0);

  // ---------- customs hut: stucco ground floor, clapboard upper floor, canopy, hipped tile roof, ivy ----------
  const hut = new THREE.Group(); hut.name = 'customs_hut'; hut.position.set(-12.5, 0, -2.0); root.add(hut);
  const mPlaster = await kit.pbr('painted_plaster017', { color: new THREE.Color(0xcfc8b4), roughness: 0.95, useRoughMap: false, normalScale: 1.0, extra: { vertexColors: true } });
  const mBoards = await kit.pbr('planks023a', { color: new THREE.Color(2.3, 2.25, 2.1), roughness: 0.95, normalScale: 1.0, extra: { vertexColors: true } }); // pale painted clapboard (tint > 1 brightens the dark CC0 board albedo)
  const mRoof = await kit.pbr('roof_tiles_14', { color: new THREE.Color(0xd9c9bb), roughness: 0.9, normalScale: 1.2, extra: { vertexColors: true } });
  const Bp = new MeshBatch(2.5), Bb = new MeshBatch(1.0), Br = new MeshBatch(1.6); const I = new THREE.Matrix4();
  const hw = 5.0, hd = 3.4, h1 = 3.1, h2 = 2.7; // footprint 10 x 6.8 m
  Bp.box(-hw, 0, -hd, hw, h1, hd, I, 0xffffff, 2.5);
  // clapboard storey: horizontal boards - planks texture rotated so the board lines run horizontal (u along wall)
  const bt = h1 + h2; const wall = (a, b, c, d) => Bb.quad(a, b, c, d, 0xffffff, 1.0);
  wall(V(-hw - 0.05, h1, hd + 0.05), V(hw + 0.05, h1, hd + 0.05), V(hw + 0.05, bt, hd + 0.05), V(-hw - 0.05, bt, hd + 0.05));
  wall(V(hw + 0.05, h1, -hd - 0.05), V(-hw - 0.05, h1, -hd - 0.05), V(-hw - 0.05, bt, -hd - 0.05), V(hw + 0.05, bt, -hd - 0.05));
  wall(V(hw + 0.05, h1, hd + 0.05), V(hw + 0.05, h1, -hd - 0.05), V(hw + 0.05, bt, -hd - 0.05), V(hw + 0.05, bt, hd + 0.05));
  wall(V(-hw - 0.05, h1, -hd - 0.05), V(-hw - 0.05, h1, hd + 0.05), V(-hw - 0.05, bt, hd + 0.05), V(-hw - 0.05, bt, -hd - 0.05));
  Bp.box(-hw - 0.12, h1 - 0.05, -hd - 0.12, hw + 0.12, h1 + 0.2, hd + 0.12, I, 0xe6e0d0, 2.5); // belt course
  // hipped roof 30 deg with overhang
  { const ov = 0.6, ye = bt - 0.1, a = hw + ov, b = hd + ov, yr = ye + b * Math.tan(0.52), L = a - b; const P = (x, y, z) => V(x, y, z);
    Br.quad(P(-a, ye, b), P(a, ye, b), P(L, yr, 0), P(-L, yr, 0), 0xffffff); Br.quad(P(a, ye, -b), P(-a, ye, -b), P(-L, yr, 0), P(L, yr, 0), 0xffffff);
    Br.tri(P(a, ye, b), P(a, ye, -b), P(L, yr, 0), 0xffffff); Br.tri(P(-a, ye, -b), P(-a, ye, b), P(-L, yr, 0), 0xffffff); }
  // canopy over the front (toward the road, +x side): shed roof on two posts
  const cany = 3.0, canD = 2.6;
  Br.quad(V(hw + canD, cany - 0.35, -hd), V(hw + canD, cany - 0.35, hd), V(hw, cany + 0.35, hd), V(hw, cany + 0.35, -hd), 0xffffff);
  const mk = (b, m, name) => { const mesh = new THREE.Mesh(b.build(), m); mesh.castShadow = mesh.receiveShadow = true; mesh.name = name; hut.add(mesh); return mesh; };
  mk(Bp, mPlaster, 'hut_ground_floor_plaster'); mk(Bb, mBoards, 'hut_upper_clapboard'); mk(Br, mRoof, 'hut_roof_and_canopy');
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.7 }); const frame = new THREE.MeshStandardMaterial({ color: 0x4d3c2c, roughness: 0.75 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 1.1), frame); door.position.set(hw + 0.05, 1.18, -0.6); hut.add(door); const dleaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.1, 0.9), dark); dleaf.position.set(hw + 0.1, 1.1, -0.6); hut.add(dleaf);
  const win1f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 1.55), frame); win1f.position.set(hw + 0.05, 1.7, 1.6); hut.add(win1f); const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 1.35), dark); win1.position.set(hw + 0.1, 1.7, 1.6); hut.add(win1);
  for (const wz of [-2.4, 0.2, 2.4]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.9), dark); w.position.set(hw + 0.19, h1 + 1.5, wz); hut.add(w); const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 1.05), frame); f.position.set(hw + 0.14, h1 + 1.5, wz); hut.add(f); }
  for (const sz of [-hd + 0.1, hd - 0.1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, cany + 0.1, 0.2), frame); p.position.set(hw + canD - 0.15, (cany) / 2, sz); p.castShadow = true; hut.add(p); }
  // ivy: instanced leaf cards climbing the left side and rear of the hut
  const ivyN = 1700; const ivyG = new THREE.PlaneGeometry(0.16, 0.14); const ivyM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide });
  const ivy = new THREE.InstancedMesh(ivyG, ivyM, ivyN); const col = new THREE.Color(); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  const rr = mulberry32(seed + 9);
  for (let i = 0; i < ivyN; i++) {
    const face = rr(); let x, y, z, ry; const patch = Math.pow(rr(), 0.7); y = 0.1 + patch * (bt - 0.3);
    if (face < 0.45) { x = -hw - 0.1 - rr() * 0.06; z = -hd + rr() * 2 * hd * (0.45 + 0.5 * Math.sin(y * 0.6 + 1)); ry = -Math.PI / 2; } else if (face < 0.8) { z = -hd - 0.1 - rr() * 0.06; x = -hw + rr() * 2 * hw * (0.2 + 0.7 * rr()); ry = Math.PI; } else { z = hd + 0.08 + rr() * 0.05; x = -hw + rr() * hw * 0.9 * (0.3 + 0.7 * Math.sin(y * 0.4 + 2) ** 2); ry = 0; }
    e.set((rr() - 0.5) * 0.9, ry + (rr() - 0.5) * 1.2, (rr() - 0.5) * 3.2); q.setFromEuler(e); const s = 0.8 + rr() * 1.1; sc.set(s, s, s); ps.set(x, y, z); mtx.compose(ps, q, sc); ivy.setMatrixAt(i, mtx);
    col.setHSL(0.27 + rr() * 0.05, 0.38 + rr() * 0.2, 0.14 + rr() * 0.12); ivy.setColorAt(i, col);
  }
  ivy.instanceMatrix.needsUpdate = true; ivy.instanceColor.needsUpdate = true; ivy.castShadow = true; ivy.name = 'ivy_cards'; hut.add(ivy);

  // ---------- treeline: mixed deciduous / conifer along the far side ----------
  if (withTrees) {
    const tr = []; const rt = mulberry32(seed + 21);
    for (let i = 0; i < 70; i++) { const x = -150 + i * (300 / 70) + (rt() - 0.5) * 3; const z = -95 - rt() * 22 + Math.sin(x * 0.03) * 12; tr.push({ x, z, scale: 0.9 + rt() * 0.6, kind: rt() < 0.35 ? 'conifer' : 'deciduous', seed: 300 + i }); }
    for (let i = 0; i < 26; i++) { const x = (rt() < 0.5 ? -1 : 1) * (14 + rt() * 70); const z = -70 + rt() * 150; tr.push({ x, z, scale: 0.8 + rt() * 0.5, kind: rt() < 0.2 ? 'conifer' : 'deciduous', seed: 700 + i }); }
    const tg = buildTrees(tr, { seed: seed + 3, leafColor: 0x566b2e, leafCardsPerTree: 420 }); tg.name = 'treeline'; root.add(tg);
  }
  const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3; let tris = 0; root.traverse((o) => { if (o.isMesh) tris += tri(o.geometry) * (o.isInstancedMesh ? o.count : 1); });
  root.userData.info = { barrier_pole_m: poleLen, pole_height_m: 1.16, hut_m: [2 * hw, 2 * hd, bt], road_width_m: roadW, ivy_cards: ivyN, triangles: tris, note: 'scale of pole/hut estimated from photo, not measured' };
  return root;
}
export default buildBorderSet;
