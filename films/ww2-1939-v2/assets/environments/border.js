// Border set: striped barrier (counterweighted timber-post pole), boarded customs hut with canopy and ivy, cobbled approach and dirt road,
// field with a mixed treeline. Metric, Y up. REPAIR ROUND 1 changes (review T4b-environments-review.json, border_set):
//   * LEDGER FRAME: the road runs along +x (west -> east = screen-right), centreline z=0, 6 m wide, continued 3 km each way (no field edge);
//     the planned S07 camera stands at z=+25 looking north (-z), 1.2 m high, 50 mm (see S07 below). The barrier crosses the road at
//     x=BARRIER_X (screen left third; raise it with userData.setAngle(deg): ~78 deg reads as a vertical post), the customs hut stands on
//     the far side of the road at x=+6 (screen right third), front (canopy, door) toward the road.
//   * canopy: thick double-sided roof slab with visible rafters, fascia and posts; main roof is double-sided;
//   * upper storey: PALE CLAPBOARD (procedural lap-siding albedo + height->normal, no download), ground floor tinted stucco;
//   * ivy: alpha-tested leaf cards laid flat on the wall planes (never above the eave), dense mass on the left wall and left front;
//   * cobbles / gravel shoulders: ragged feathered edges into the road and grass; road edge wear strips;
//   * trees: trees.js (branches + alpha-tested leaf clusters / spruce sprays); none within 45 m of the S07 camera.
// Pole/hut scale are eyeball estimates (pole ~1.2 m above ground in the reference). No people, no insignia, no signs.
import * as THREE from 'three';
import { createKit, mulberry32, planarUV, boxUV, periodicNoise, heightToNormalTexture, cobbleTextures, edgeAlphaTexture, makeCanvas, BoxBatch } from './_common.js';
import { MeshBatch } from './meshbatch.js';
import { buildTrees } from './trees.js';
export { cobbleTextures } from './_common.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const BARRIER_X = -2.0;
export const HUT_POS = [6, 0, -10.8];
// planned S07 camera (ledger): 50 mm equiv, 1.2 m high, 25 m from the road centreline, road crossing the frame left -> right (east = screen-right)
export const S07 = { camera: { position: [0, 1.2, 25], focal_mm_equiv: 50, look_bearing_deg: 0 }, barrier_angle_deg: 78, note: 'barrier post at ~u=0.38, hut centre at ~u=0.77 of the frame; pan right ~25 deg follows the column' };

function stripedPoleTexture(len, stripe = 0.4, seed = 3) {
  const w = 64, hgt = 1024; const c = makeCanvas(w, hgt); const x = c.getContext('2d'); const r = mulberry32(seed);
  const n = Math.round(len / stripe); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#8e1d16' : '#e9e5da'; x.fillRect(0, i * hgt / n, w, hgt / n + 1); }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${40 + r() * 60},${30 + r() * 40},${20 + r() * 30},${0.05 + r() * 0.22})`; const s = 1 + r() * 4; x.fillRect(r() * w, r() * hgt, s, s * (1 + r() * 4)); }
  x.fillStyle = 'rgba(30,22,14,0.35)'; for (const yy of [0.01, 0.99]) x.fillRect(0, yy * hgt - 6, w, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// pale lap-siding (clapboard): 6 boards per metre, 1 m tile. Returns {map, normal}
function clapboardTextures(seed = 17) {
  const N = 512, nb = 6; const r = mulberry32(seed); const c = makeCanvas(N, N); const x = c.getContext('2d'); const h = new Float32Array(N * N);
  const bh = N / nb;
  for (let b = 0; b < nb; b++) {
    const y0 = b * bh; const tone = 212 + (r() - 0.5) * 14; x.fillStyle = `rgb(${tone},${tone - 3},${tone - 14})`; x.fillRect(0, y0, N, bh + 1);
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${90 + r() * 40},${80 + r() * 30},${60 + r() * 30},${0.04 + r() * 0.1})`; x.fillRect(r() * N, y0 + r() * bh, 40 + r() * 220, 1 + r() * 1.5); } // grain
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(120,110,90,${0.05 + r() * 0.12})`; x.fillRect(r() * N, y0 + r() * bh, 2 + r() * 6, 2 + r() * 7); } // paint wear flecks
    const sh = x.createLinearGradient(0, y0 + bh - 14, 0, y0 + bh); sh.addColorStop(0, 'rgba(40,34,24,0)'); sh.addColorStop(1, 'rgba(40,34,24,0.55)'); x.fillStyle = sh; x.fillRect(0, y0 + bh - 14, N, 14); // lap shadow
    x.fillStyle = 'rgba(255,255,248,0.35)'; x.fillRect(0, y0, N, 2);
    for (let j = 0; j < bh; j++) for (let i = 0; i < N; i++) h[(Math.floor(y0) + j) * N + i] = 0.2 + 0.8 * (j / bh); // wedge profile: thicker at the lower edge
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  const normal = heightToNormalTexture(h, N, N, 5.0); normal.anisotropy = 8; return { map, normal };
}
function ivyLeafTexture() {
  const N = 64; const c = makeCanvas(N, N); const x = c.getContext('2d'); x.clearRect(0, 0, N, N); x.translate(N / 2, N * 0.9);
  x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-30, -6, -34, -34, -14, -38); x.bezierCurveTo(-10, -52, 10, -52, 14, -38); x.bezierCurveTo(34, -34, 30, -6, 0, 0); x.closePath();
  const g = x.createLinearGradient(-20, -50, 20, 0); g.addColorStop(0, '#4f7a2e'); g.addColorStop(1, '#2d4a1c'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(190,210,150,0.6)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -40); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// feathered patch alpha (alphaMap reads the GREEN channel): opaque core, ragged noisy rim of width ~rim (fraction of the half size)
function featherAlpha(seed = 5, rim = 0.22, n = 128) {
  const c = makeCanvas(n, n); const x = c.getContext('2d'); const img = x.createImageData(n, n); const r = mulberry32(seed); const noise = periodicNoise(n, n, seed, 5, 0.55, 6);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = Math.min(i, n - 1 - i) / (n / 2), dy = Math.min(j, n - 1 - j) / (n / 2); const d = Math.min(dx, dy); const a = Math.max(0, Math.min(1, (d - 0.02 + (noise[j * n + i] - 0.5) * rim * 1.8) / rim)); const o = (j * n + i) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = a * 255 + (r() - 0.5) * 20; img.data[o + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

export async function buildBorderSet({ kit = createKit(), seed = 1939, barrierAngleDeg = 0, withTrees = true } = {}) {
  const root = new THREE.Group(); root.name = 'border_set'; const rnd = mulberry32(seed);

  // ---------- ground: displaced near field fading flat at its rim, an endless flat plane beyond, road to the horizon ----------
  const mGrass = await kit.pbr('grass004', { color: new THREE.Color(0xa7a877), roughness: 1.0, useRoughMap: false, normalScale: 0.9 });
  const mMud = await kit.pbr('brown_mud_dry', { color: new THREE.Color(0xa59b88), roughness: 1.0, normalScale: 1.1 });
  const mGravel = await kit.pbr('gravel043', { color: new THREE.Color(0xa7a296), roughness: 1.0, normalScale: 0.8 });
  const NEAR = 260; const field = new THREE.PlaneGeometry(NEAR, NEAR, 130, 130); field.rotateX(-Math.PI / 2);
  const hn = periodicNoise(64, 64, seed + 4, 4, 0.5, 3); const fp = field.attributes.position;
  const hsample = (x, z) => { const u = ((x / 210) % 1 + 1) % 1 * 64, v = ((z / 210) % 1 + 1) % 1 * 64; return hn[(Math.floor(v) % 64) * 64 + (Math.floor(u) % 64)]; };
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i); const roadFlat = Math.min(1, Math.max(0, (Math.abs(z) - 4) / 14)); const rim = Math.min(1, Math.max(0, (NEAR / 2 - Math.max(Math.abs(x), Math.abs(z))) / 30)); fp.setY(i, (hsample(x, z) - 0.5) * 1.4 * roadFlat * rim - 0.02); }
  field.computeVertexNormals(); planarUV(field, 2.4, ['x', 'z']);
  { const cc = new Float32Array(fp.count * 3); const big = periodicNoise(64, 64, seed + 31, 4, 0.55, 4); for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i); const u = ((x / 130) % 1 + 1) % 1 * 64, v = ((z / 130) % 1 + 1) % 1 * 64; const n = big[(Math.floor(v) % 64) * 64 + (Math.floor(u) % 64)]; const dry = Math.max(0, Math.min(1, (n - 0.45) * 3)); const nearRoad = Math.max(0, 1 - Math.abs(z) / 14); // dry/yellowed patches, darker lush patches, bare strip near the road
      cc[i * 3] = 0.82 + 0.35 * dry + 0.12 * nearRoad; cc[i * 3 + 1] = 0.9 + 0.1 * dry - 0.06 * nearRoad - 0.1 * (1 - n); cc[i * 3 + 2] = 0.72 + 0.1 * dry; } field.setAttribute('color', new THREE.BufferAttribute(cc, 3)); }
  const mGrassNear = mGrass.clone(); mGrassNear.vertexColors = true;
  const fieldMesh = new THREE.Mesh(field, mGrassNear); fieldMesh.receiveShadow = true; fieldMesh.name = 'field_near'; root.add(fieldMesh);
  const far = new THREE.PlaneGeometry(8000, 8000); far.rotateX(-Math.PI / 2); planarUV(far, 2.4, ['x', 'z']);
  const farMesh = new THREE.Mesh(far, mGrass); farMesh.position.y = -0.03; farMesh.receiveShadow = true; farMesh.name = 'field_far_flat'; root.add(farMesh);
  const roadW = 6.0, roadL = 6000; const rg = new THREE.PlaneGeometry(roadL, roadW, 300, 6); rg.rotateX(-Math.PI / 2); const rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) { const z = rp.getZ(i); rp.setY(i, 0.015 - 0.035 * Math.exp(-Math.pow((Math.abs(z) - 1.05) / 0.3, 2))); } // wheel ruts
  rg.computeVertexNormals(); planarUV(rg, 2.2, ['x', 'z']);
  const roadMesh = new THREE.Mesh(rg, mMud); roadMesh.receiveShadow = true; roadMesh.name = 'dirt_road_to_horizon'; root.add(roadMesh);
  // road edge wear: noisy dirt-to-grass strips along both road edges (v=0 at the road edge)
  { const EW = 1.1, L = 3000; const pos = [], uv = [], idx = []; let n = 0; for (const s of [-1, 1]) { const za = s * roadW / 2, zb = s * (roadW / 2 + EW); pos.push(-L, 0.018, za, L, 0.018, za, L, 0.018, zb, -L, 0.018, zb); uv.push(0, 0, 2 * L / 5, 0, 2 * L / 5, 1, 0, 1); if (s > 0) idx.push(n, n + 2, n + 1, n, n + 3, n + 2); else idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mEdge = new THREE.MeshStandardMaterial({ color: 0x6f6650, roughness: 1, transparent: true, alphaMap: edgeAlphaTexture(), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const m = new THREE.Mesh(g, mEdge); m.name = 'road_edge_wear'; m.renderOrder = 1; root.add(m); }
  // cobbled approach (16 m along the road x 9.6 m across) with a ragged feathered rim; gravel shoulder patches likewise
  const cob = cobbleTextures(1024, 14, seed); const cobMat = new THREE.MeshStandardMaterial({ map: cob.map, normalMap: cob.normal, roughness: 0.92, alphaMap: featherAlpha(seed + 1, 0.2), alphaTest: 0.5, alphaToCoverage: true }); cobMat.normalScale.set(1.0, 1.0);
  const cg = new THREE.PlaneGeometry(16, 9.6); cg.rotateX(-Math.PI / 2); { const cp = cg.attributes.uv; const base = new THREE.Vector2(); for (let i = 0; i < cp.count; i++) { base.set(cp.getX(i), cp.getY(i)); cp.setXY(i, base.x * 16 / 1.6, base.y * 9.6 / 1.6); } }
  // the feather map needs 0..1 UVs, the cobbles need tiled UVs: put the cobble tile in uv and the feather in uv1 (alphaMap.channel = 1)
  { const g1 = new Float32Array(cg.attributes.position.count * 2); const pp = cg.attributes.position; for (let i = 0; i < pp.count; i++) { g1[i * 2] = pp.getX(i) / 16 + 0.5; g1[i * 2 + 1] = pp.getZ(i) / 9.6 + 0.5; } cg.setAttribute('uv1', new THREE.BufferAttribute(g1, 2)); cobMat.alphaMap.channel = 1; }
  const cobMesh = new THREE.Mesh(cg, cobMat); cobMesh.position.set(BARRIER_X, 0.03, 0); cobMesh.receiveShadow = true; cobMesh.name = 'cobbled_approach_feathered'; root.add(cobMesh);
  cobMat.userData = { license: 'procedural cobbles (Worley noise), no download' };
  const shoulderAlpha = featherAlpha(seed + 2, 0.35);
  for (const [sx, sz, w, d] of [[BARRIER_X + 1, 5.7, 14, 3.4], [BARRIER_X - 2, -5.7, 12, 3.0]]) {
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); planarUV(g, 1.6, ['x', 'z']); const pp = g.attributes.position; const g1 = new Float32Array(pp.count * 2); for (let i = 0; i < pp.count; i++) { g1[i * 2] = pp.getX(i) / w + 0.5; g1[i * 2 + 1] = pp.getZ(i) / d + 0.5; } g.setAttribute('uv1', new THREE.BufferAttribute(g1, 2));
    const mt = mGravel.clone(); mt.alphaMap = shoulderAlpha; mt.alphaMap.channel = 1; mt.alphaTest = 0.5; mt.alphaToCoverage = true; const m = new THREE.Mesh(g, mt); m.position.set(sx, 0.02, sz); m.receiveShadow = true; m.name = 'gravel_shoulder_feathered'; root.add(m);
  }

  // ---------- striped barrier (across the road at BARRIER_X; pivot on the near post, pole along -z when lowered) ----------
  const barrier = new THREE.Group(); barrier.name = 'barrier'; barrier.position.set(BARRIER_X, 0, 0); root.add(barrier);
  const posts = new THREE.Group(); barrier.add(posts);
  const timber = await kit.pbr('planks023a', { color: new THREE.Color(0xd9d6cc), roughness: 1.0, normalScale: 1.2 });
  const darkTimber = await kit.pbr('planks023a', { color: new THREE.Color(0x3d2f25), roughness: 1.0, normalScale: 1.2 });
  const postZs = [2.3, -2.3];
  for (const pz of postZs) {
    const upper = new THREE.BoxGeometry(0.24, 0.8, 0.24); boxUV(upper, 1.0); const lower = new THREE.BoxGeometry(0.24, 0.7, 0.24); boxUV(lower, 1.0);
    const u = new THREE.Mesh(upper, timber); u.position.set(0, 1.1, pz); u.castShadow = u.receiveShadow = true; const l = new THREE.Mesh(lower, darkTimber); l.position.set(0, 0.35, pz); l.castShadow = l.receiveShadow = true; posts.add(u, l);
  }
  const poleLen = 4.8; const poleTex = stripedPoleTexture(poleLen); const paint = await kit.pbr('painted_metal014', { ao: false });
  const pn = paint.normalMap.clone(); pn.repeat.set(1, 3); pn.needsUpdate = true; const pr = paint.roughnessMap.clone(); pr.repeat.copy(pn.repeat); pr.needsUpdate = true;
  const poleMat = new THREE.MeshStandardMaterial({ map: poleTex, normalMap: pn, roughnessMap: pr, roughness: 0.9 }); poleMat.normalScale.set(0.6, 0.6); poleMat.userData = { license: 'CC0 ambientCG PaintedMetal014 maps + procedural stripes' };
  const pivot = new THREE.Group(); pivot.position.set(0, 1.16, postZs[0] - 0.2 + 0.0); barrier.add(pivot); barrier.userData.pivot = pivot;
  const poleG = new THREE.CylinderGeometry(0.052, 0.07, poleLen + 0.6, 20); poleG.rotateX(-Math.PI / 2); // along -z; thick end (-y) toward +z, i.e. the pivot
  const pole = new THREE.Mesh(poleG, poleMat); pole.position.set(0, 0, -(poleLen - 0.6) / 2); pole.castShadow = pole.receiveShadow = true; pole.name = 'striped_pole'; pivot.add(pole);
  const cwG = new THREE.BoxGeometry(0.4, 0.35, 0.55); boxUV(cwG, 0.8); const cw = new THREE.Mesh(cwG, await kit.pbr('gravel043', { color: new THREE.Color(0x6e6a62), roughness: 1.0 })); cw.position.set(0, 0, 0.38); cw.castShadow = true; pivot.add(cw);
  const boltM = new THREE.MeshStandardMaterial({ color: 0x3a3733, metalness: 0.9, roughness: 0.55 });
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12), boltM); bolt.rotation.z = Math.PI / 2; pivot.add(bolt);
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.2), darkTimber); cradle.position.set(0, 1.19, postZs[1]); barrier.add(cradle);
  barrier.userData.setAngle = (deg) => { pivot.rotation.x = THREE.MathUtils.degToRad(deg); }; barrier.userData.setAngle(barrierAngleDeg);
  root.userData.setBarrierAngle = barrier.userData.setAngle;

  // ---------- customs hut: far side of the road, front (canopy) toward +z. Built in a local frame with the front on +x, then turned -90 deg ----------
  const hut = new THREE.Group(); hut.name = 'customs_hut'; hut.position.set(...HUT_POS); hut.rotation.y = -Math.PI / 2; root.add(hut);
  const mPlaster = await kit.pbr('painted_plaster017', { color: new THREE.Color(0xbdb6a2), roughness: 0.95, useRoughMap: false, normalScale: 1.0, extra: { vertexColors: true } });
  const clap = clapboardTextures(); const mBoards = new THREE.MeshStandardMaterial({ map: clap.map, normalMap: clap.normal, roughness: 0.85, vertexColors: true }); mBoards.normalScale.set(0.9, 0.9); mBoards.userData = { license: 'procedural pale clapboard (canvas), no download' };
  const mRoof = await kit.pbr('roof_tiles_14', { color: new THREE.Color(0xd9c9bb), roughness: 0.9, normalScale: 1.2, extra: { vertexColors: true, side: THREE.DoubleSide } });
  const Bp = new MeshBatch(2.5), Bb = new MeshBatch(1.0), Br = new MeshBatch(1.6), Bt = new MeshBatch(1.0); const I = new THREE.Matrix4();
  const hw = 3.4, hd = 5.0, h1 = 3.1, h2 = 2.7; // depth 6.8 (local x), front width 10 (local z)
  Bp.box(-hw, 0, -hd, hw, h1, hd, I, 0xffffff, 2.5);
  const bt = h1 + h2; const wall = (a, b, c, d) => Bb.quad(a, b, c, d, 0xffffff, 1.0);
  wall(V(-hw - 0.05, h1, hd + 0.05), V(hw + 0.05, h1, hd + 0.05), V(hw + 0.05, bt, hd + 0.05), V(-hw - 0.05, bt, hd + 0.05));
  wall(V(hw + 0.05, h1, -hd - 0.05), V(-hw - 0.05, h1, -hd - 0.05), V(-hw - 0.05, bt, -hd - 0.05), V(hw + 0.05, bt, -hd - 0.05));
  wall(V(hw + 0.05, h1, hd + 0.05), V(hw + 0.05, h1, -hd - 0.05), V(hw + 0.05, bt, -hd - 0.05), V(hw + 0.05, bt, hd + 0.05));
  wall(V(-hw - 0.05, h1, -hd - 0.05), V(-hw - 0.05, h1, hd + 0.05), V(-hw - 0.05, bt, hd + 0.05), V(-hw - 0.05, bt, -hd - 0.05));
  Bp.box(-hw - 0.12, h1 - 0.05, -hd - 0.12, hw + 0.12, h1 + 0.2, hd + 0.12, I, 0xe6e0d0, 2.5); // belt course
  { const ov = 0.6, ye = bt - 0.1, a = hw + ov, b = hd + ov; const L = b - a; const yr = ye + a * Math.tan(0.52); const P = (x, y, z) => V(x, y, z); // ridge along local z
    Br.quad(P(a, ye, -b), P(a, ye, b), P(0, yr, L), P(0, yr, -L), 0xffffff); Br.quad(P(-a, ye, b), P(-a, ye, -b), P(0, yr, -L), P(0, yr, L), 0xffffff);
    Br.tri(P(a, ye, b), P(-a, ye, b), P(0, yr, L), 0xffffff); Br.tri(P(-a, ye, -b), P(a, ye, -b), P(0, yr, -L), 0xffffff);
    Bt.box(-a, ye - 0.16, -b, a, ye, b, I, 0x4d3c2c, 1.0, true, true); } // fascia / eave board under the roof edge
  // canopy: thick sloped slab (top, soffit, fascia, two edges) over the front, with visible rafters and posts
  const cany = 3.0, canD = 2.6, ct = 0.1, hiY = cany + 0.35, loY = cany - 0.35; const X0 = hw, X1 = hw + canD;
  { const A = V(X0, hiY, -hd), B = V(X0, hiY, hd), C = V(X1, loY, hd), D = V(X1, loY, -hd); const dn = V(0, -ct, 0); const add = (p) => p.clone().add(dn);
    Br.quad(A, B, C, D, 0xffffff); Br.quad(add(A), add(D), add(C), add(B), 0xcfc7ba); // top and soffit
    Bt.quad(add(C), add(D), D, C, 0xffffff, 1.0); // front fascia (+x)
    Bt.quad(add(D), add(A), A, D, 0xffffff, 1.0); // side edges
    Bt.quad(B, add(B), add(C), C, 0xffffff, 1.0); }
  const rafters = new BoxBatch({ tileLen: 1.0, planks: 4, jitter: 0.12, seed: 4 });
  for (let z = -hd + 0.3; z <= hd - 0.2; z += 0.62) rafters.beam(V(X0 - 0.1, hiY - ct - 0.09, z), V(X1 + 0.05, loY - ct - 0.09, z), 0.07, 0.15, V(0, 1, 0));
  rafters.beam(V(X1 - 0.05, loY - ct - 0.1, -hd), V(X1 - 0.05, loY - ct - 0.1, hd), 0.1, 0.18, V(0, 1, 0)); // front plate
  const mk = (b, m, name) => { const mesh = new THREE.Mesh(b.build(), m); mesh.castShadow = mesh.receiveShadow = true; mesh.name = name; hut.add(mesh); return mesh; };
  const darkWood = await kit.pbr('planks023a', { color: new THREE.Color(0x6b5a48), roughness: 1.0, normalScale: 1.0, extra: { vertexColors: true } });
  mk(Bp, mPlaster, 'hut_ground_floor_plaster'); mk(Bb, mBoards, 'hut_upper_pale_clapboard'); mk(Br, mRoof, 'hut_roof_and_canopy_double_sided'); mk(Bt, darkWood, 'hut_eave_fascia_and_canopy_edges');
  { const m = new THREE.Mesh(rafters.build(), darkWood); m.castShadow = true; m.name = 'canopy_rafters'; hut.add(m); }
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.7 }); const frame = new THREE.MeshStandardMaterial({ color: 0x4d3c2c, roughness: 0.75 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 1.1), frame); door.position.set(hw + 0.05, 1.18, -0.6); hut.add(door); const dleaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.1, 0.9), dark); dleaf.position.set(hw + 0.1, 1.1, -0.6); hut.add(dleaf);
  for (const wz of [1.9, -2.9]) { const wf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 1.55), frame); wf.position.set(hw + 0.05, 1.7, wz); hut.add(wf); const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 1.35), dark); w.position.set(hw + 0.1, 1.7, wz); hut.add(w); }
  for (const wz of [-3.4, -1.1, 1.2, 3.5]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.9), dark); w.position.set(hw + 0.19, h1 + 1.5, wz); hut.add(w); const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 1.05), frame); f.position.set(hw + 0.14, h1 + 1.5, wz); hut.add(f); }
  for (const sz of [-hd + 0.1, hd - 0.1, 0]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, cany - 0.3, 0.2), frame); p.position.set(X1 - 0.15, (cany - 0.3) / 2, sz); p.castShadow = true; hut.add(p); }
  // ivy: alpha-tested leaf cards lying ON the wall planes (clipped: y <= bt - 0.55, i.e. below the eave; x/z inside the wall), ragged noise mask
  const ivyN = 5200; const ivyG = new THREE.PlaneGeometry(0.17, 0.17); const ivyM = new THREE.MeshStandardMaterial({ map: ivyLeafTexture(), color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  const ivy = new THREE.InstancedMesh(ivyG, ivyM, ivyN); const col = new THREE.Color(); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), q2 = new THREE.Quaternion();
  const rr = mulberry32(seed + 9); const mask = periodicNoise(32, 32, seed + 12, 4, 0.55, 4); const maskAt = (u, v) => mask[(Math.floor(((v % 1) + 1) % 1 * 32) % 32) * 32 + (Math.floor(((u % 1) + 1) % 1 * 32) % 32)];
  const yMax = bt - 0.55;
  // wall descriptors: origin point, tangent U (horizontal along the wall), normal N, width, coverage along U (0..1 start/end), coverage ceiling
  const walls = [
    { o: V(-hw, 0, hd + 0.04), U: V(1, 0, 0), N: V(0, 0, 1), w: 2 * hw, cov: [0, 1], top: yMax, dens: 1.0 },            // left (world -x) side wall: full mass
    { o: V(hw + 0.04, 0, hd), U: V(0, 0, -1), N: V(1, 0, 0), w: hd * 0.8, cov: [0, 1], top: yMax - 0.3, dens: 0.8 },     // left part of the front facade
    { o: V(-hw, 0, -hd - 0.04), U: V(1, 0, 0), N: V(0, 0, -1), w: 2 * hw, cov: [0.4, 1], top: yMax - 0.8, dens: 0.55 }];  // rear wall, patchy
  const perWall = [0.5, 0.42, 0.08];
  let k = 0;
  walls.forEach((wl, wi) => {
    const cnt = Math.round(ivyN * perWall[wi]); let placed = 0;
    for (let tries = 0; tries < cnt * 6 && placed < cnt && k < ivyN; tries++) {
      const u = wl.w * (wl.cov[0] + rr() * (wl.cov[1] - wl.cov[0])); const v = 0.1 + rr() * (wl.top - 0.1);
      const m = maskAt(u / 5 + wi * 0.31, v / 6); const reach = wl.top * (0.5 + 0.55 * m) * wl.dens + 0.4; if (v > reach) continue; // ragged upper edge, always below the eave
      ps.copy(wl.o).addScaledVector(wl.U, u).addScaledVector(wl.N, 0.02 + rr() * 0.07); ps.y = v;
      q.setFromUnitVectors(V(0, 0, 1), wl.N); e.set((rr() - 0.5) * 0.5, (rr() - 0.5) * 0.5, rr() * 6.283); q2.setFromEuler(e); q.multiply(q2); const s = 0.7 + rr() * 0.6; sc.set(s, s, s); mtx.compose(ps, q, sc); ivy.setMatrixAt(k, mtx);
      col.setHSL(0.26 + rr() * 0.06, 0.4 + rr() * 0.2, 0.55 + rr() * 0.4); ivy.setColorAt(k, col); k++; placed++;
    }
  });
  ivy.count = Math.min(k, ivyN); ivy.instanceMatrix.needsUpdate = true; ivy.instanceColor.needsUpdate = true; ivy.castShadow = true; ivy.receiveShadow = true; ivy.name = 'ivy_cards_on_walls'; hut.add(ivy);

  // ---------- trees: far treeline (> 110 m from the S07 camera) + scattered clumps on the far side (> 45 m); none near the road ----------
  if (withTrees) {
    const tr = []; const rt = mulberry32(seed + 21);
    for (let i = 0; i < 80; i++) { const x = -190 + i * (380 / 80) + (rt() - 0.5) * 3; const z = -95 - rt() * 25 + Math.sin(x * 0.03) * 12; tr.push({ x, z, scale: 0.9 + rt() * 0.6, kind: rt() < 0.35 ? 'conifer' : 'deciduous', seed: 300 + i }); }
    for (let i = 0; i < 22; i++) { const x = (rt() < 0.5 ? -1 : 1) * (22 + rt() * 70); const z = -26 - rt() * 55; if (Math.abs(x - HUT_POS[0]) < 12 && z > -30) continue; tr.push({ x, z, scale: 0.8 + rt() * 0.5, kind: rt() < 0.2 ? 'conifer' : 'deciduous', seed: 700 + i }); }
    const tg = buildTrees(tr, { seed: seed + 3, leafColor: 0x66823a, leafCardsPerTree: 200 }); tg.name = 'treeline'; root.add(tg);
  }
  const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3; let tris = 0; root.traverse((o) => { if (o.isMesh) tris += tri(o.geometry) * (o.isInstancedMesh ? o.count : 1); });
  root.userData.info = { layout: 'road along +x (east = screen-right), barrier across it at x=' + BARRIER_X + ', hut far side at ' + HUT_POS.join(','), barrier_pole_m: poleLen, pole_height_m: 1.16, hut_m: [2 * hd, 2 * hw, bt], road_width_m: roadW, road_length_m: roadL, ivy_cards: ivy.count, triangles: tris, s07: S07, note: 'scale of pole/hut estimated from photo, not measured' };
  return root;
}
export default buildBorderSet;
