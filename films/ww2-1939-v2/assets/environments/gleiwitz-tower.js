// Gleiwitz (Gliwice) radio tower: 112 m impregnated-larch four-leg tapered lattice, metric scale, Y up, origin at the
// centre of the tower footprint on the ground. ES module for three r170.
//
// Reference facts (T2 report, refs/gleiwitz_tower): height 112 m, platforms 40.4 / 55.3 / 80.0 / 109.7 m, top platform
// 2.13 m square, 365-step ladder, brass connectors. BASE WIDTH is NOT documented in the sources; it was estimated from
// photo Gliwice_Radio_Tower_01.jpg with a pinhole fit (see BASE_WIDTH_ESTIMATE below) = 23.3 m outer width (range 21-26 m).
// The radio-station building has NO reference image: it is procedural, plausible and flagged unreferenced.
import * as THREE from 'three';
import { BoxBatch, createKit, mulberry32, planarUV, boxUV } from './_common.js';

export const TOWER_HEIGHT = 112.0;
export const PLATFORMS = [40.4, 55.3, 80.0, 109.7];
export const TOP_PLATFORM = 2.13;
export const BASE_WIDTH_ESTIMATE = {
  outer_width_m: 23.3, range_m: [21, 26],
  method: 'Joint pinhole fit of base width B, taper exponent p, tower yaw and camera distance/pitch/focal length to (a) the automatically detected left/right silhouette of the structure on 50 rows between the antenna tip and z~27 m and (b) hand-read edge points of the lower legs (left tree and right tree occlude automatic detection there) and (c) the image rows of the four documented platform heights + ground, in Gliwice_Radio_Tower_01.jpg (CC BY 4.0). Model: outer width w(z)=2.13+(B-2.13)*(1-z/109.7)^p, leg thickness 0.28..0.90 m, random-restart coordinate search (60 restarts). Result B=23.3 m, p=1.88, yaw 7 deg, camera 95.8 m away, pitch 18.0 deg, vfov 65.6 deg, RMS 8 px of 1280 px width. First attempt with contaminated automatic edges gave 26.7 m, rejected because it left 50 px errors at the foot. Error sources: unknown real yaw, leg thickness, hand-read foot points, lens distortion; range 21-26 m. The T2 report quoted 28-34 m from a raw photo ratio, which ignores perspective and yaw.'
};
const P_TAPER = 1.88;
const LEG_W = 0.34;

// full outer width (m) of the tower at height z
export function outerWidth(z) {
  const t = Math.max(0, 1 - z / 109.7);
  return TOP_PLATFORM + (BASE_WIDTH_ESTIMATE.outer_width_m - TOP_PLATFORM) * Math.pow(t, P_TAPER);
}
// leg centre-line half spacing
const legHalf = (z) => (outerWidth(z) - legThick(z)) / 2;
const legThick = (z) => 0.28 + 0.62 * Math.pow(Math.max(0, 1 - z / 109.7), 1.2);

const BAYS = [0, 13, 26.5, 40.4, 55.3, 67.5, 80, 94.5, 109.7];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export async function buildGleiwitzTower({ kit = createKit(), seed = 1935, ground = true, groundSize = 420, withBuilding = true, textureBase } = {}) {
  if (textureBase) kit = createKit({ textureBase });
  const root = new THREE.Group(); root.name = 'gleiwitz_tower';
  const rnd = mulberry32(seed);

  // ---------- materials (CC0 only) ----------
  // Larch is dark brown-black with silvery weathering: ambientCG Planks023A tinted darker; roughness from the map.
  const wood = await kit.pbr('planks023a', { color: new THREE.Color(0x2b2420), roughness: 1.0, normalScale: 1.6, aoIntensity: 1.0, extra: { vertexColors: true } });
  const woodAged = await kit.pbr('wood_table_worn', { color: new THREE.Color(0x261e19), roughness: 1.0, normalScale: 1.3, extra: { vertexColors: true } });

  // ---------- timber members ----------
  const batch = new BoxBatch({ tileLen: 1.0, planks: 4 });
  const bolts = []; // {p: Vector3, n: Vector3, r}
  const addBolts = (a, b, n, spacing, r = 0.03) => {
    const L = a.distanceTo(b); const cnt = Math.max(1, Math.floor(L / spacing));
    for (let i = 0; i < cnt; i++) { const t = (i + 0.5) / cnt; bolts.push({ p: a.clone().lerp(b, t), n: n.clone(), r }); }
  };

  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // leg index order
  const legPt = (ci, z, off = 0) => { const h = legHalf(z) + off; return V(corners[ci][0] * h, z, corners[ci][1] * h); };
  // all ring heights: bay boundaries plus a mid ring and quarter rings inside each bay
  const rings = [];
  for (let i = 0; i < BAYS.length - 1; i++) {
    const a = BAYS[i], b = BAYS[i + 1];
    rings.push(a, a + (b - a) * 0.25, a + (b - a) * 0.5, a + (b - a) * 0.75);
  }
  rings.push(109.7);

  // legs: stacked timbers (main + two cheek planks), one segment per ring interval
  for (let ci = 0; ci < 4; ci++) {
    for (let i = 0; i < rings.length - 1; i++) {
      const z0 = rings[i], z1 = rings[i + 1];
      const a = legPt(ci, z0), b = legPt(ci, z1);
      const t = (legThick(z0) + legThick(z1)) / 2;
      const outward = V(corners[ci][0], 0, corners[ci][1]).normalize();
      batch.beam(a, b, t, t * 1.15, outward);
      // cheek planks on the two outer faces (bolted sandwich seen in the joint photos)
      const cx = V(corners[ci][0], 0, 0), cz = V(0, 0, corners[ci][1]);
      for (const c of [cx, cz]) {
        const off = c.clone().multiplyScalar(t * 0.5 + 0.045);
        batch.beam(a.clone().add(off), b.clone().add(off), t * 0.8, 0.09, c);
      }
      addBolts(a.clone().addScaledVector(cx, t * 0.5 + 0.09), b.clone().addScaledVector(cx, t * 0.5 + 0.09), cx, 0.9, 0.035);
      addBolts(a.clone().addScaledVector(cz, t * 0.5 + 0.09), b.clone().addScaledVector(cz, t * 0.5 + 0.09), cz, 0.9, 0.035);
    }
  }

  // faces: for each face two legs (ci, cj) and its outward normal
  const faces = [[0, 1, V(0, 0, -1)], [1, 2, V(1, 0, 0)], [2, 3, V(0, 0, 1)], [3, 0, V(-1, 0, 0)]];
  for (const [ca, cb, nrm] of faces) {
    const across = ca === 0 || ca === 2 ? V(1, 0, 0) : V(0, 0, 1); // not used for orientation, kept for clarity
    for (let bi = 0; bi < BAYS.length - 1; bi++) {
      const z0 = BAYS[bi], z1 = BAYS[bi + 1];
      const pa0 = legPt(ca, z0), pb0 = legPt(cb, z0), pa1 = legPt(ca, z1), pb1 = legPt(cb, z1);
      const dpl = 0.30 + 0.12 * (1 - bi / 8); // plane offsets of the crossing diagonals
      const th = 0.40 - bi * 0.026; // diagonal plank width shrinks upwards
      const planes = [[pa0, pb1, +dpl], [pb0, pa1, -dpl]];
      for (const [s, e, off] of planes) {
        for (const sub of [-1, 1]) { // doubled diagonal planks with a gap
          const o = nrm.clone().multiplyScalar(off + sub * (th * 0.55));
          const a = s.clone().add(o), b = e.clone().add(o);
          batch.beam(a, b, th, 0.1, nrm);
          addBolts(a, b, nrm.clone().multiplyScalar(1), 1.1, 0.03);
        }
        // spacer blocks along the diagonal (as in the detail photos)
        const L = s.distanceTo(e); const nb = Math.floor(L / 3.2);
        for (let k = 1; k <= nb; k++) { const c = s.clone().lerp(e, k / (nb + 1)).add(nrm.clone().multiplyScalar(off)); batch.block(c, V(0.55, th * 1.2, 0.2), new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), e.clone().sub(s).normalize())); }
      }
      // crossing block
      const mid = V(0, (z0 + z1) / 2, 0).add(pa0.clone().lerp(pb0, 0.5)).setY((z0 + z1) / 2).add(nrm.clone().multiplyScalar(0));
      batch.block(mid.clone(), V(0.4, 0.6, 0.7).multiplyScalar(1 - bi * 0.07), new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), pb0.clone().sub(pa0).normalize()));
    }
    // horizontal ring beams on every ring height: outer double plank, inner single plank
    for (let ri = 0; ri < rings.length; ri++) {
      const z = rings[ri]; const major = BAYS.includes(z);
      const a = legPt(ca, z), b = legPt(cb, z);
      const hw = major ? 0.3 : 0.2;
      const outerO = nrm.clone().multiplyScalar(legThick(z) * 0.5 + (major ? 0.16 : 0.1));
      batch.beam(a.clone().add(outerO), b.clone().add(outerO), 0.12, hw, V(0, 1, 0));
      if (major) {
        const o2 = outerO.clone().add(nrm.clone().multiplyScalar(0.0)).setY(0.3); // stacked second plank above
        batch.beam(a.clone().add(outerO).setY(z + 0.34), b.clone().add(outerO).setY(z + 0.34), 0.12, 0.26, V(0, 1, 0));
        const inO = nrm.clone().multiplyScalar(-(legThick(z) * 0.5 + 0.1));
        batch.beam(a.clone().add(inO), b.clone().add(inO), 0.1, 0.22, V(0, 1, 0));
        addBolts(a.clone().add(outerO).add(nrm.clone().multiplyScalar(0.07)), b.clone().add(outerO).add(nrm.clone().multiplyScalar(0.07)), nrm, 1.2, 0.03);
      }
    }
    // short kicker struts under each major ring beam (bracket detail visible in the joint photos)
    for (const z of BAYS.slice(1, -1)) {
      const a = legPt(ca, z), b = legPt(cb, z); const o = nrm.clone().multiplyScalar(legThick(z) * 0.5 + 0.3);
      const dir = b.clone().sub(a).normalize(); const k = Math.min(2.6, a.distanceTo(b) * 0.2);
      batch.beam(a.clone().add(o).addScaledVector(dir, 0.3).setY(z - 2.2), a.clone().add(o).addScaledVector(dir, k).setY(z - 0.3), 0.12, 0.08, nrm);
      batch.beam(b.clone().add(o).addScaledVector(dir, -0.3).setY(z - 2.2), b.clone().add(o).addScaledVector(dir, -k).setY(z - 0.3), 0.12, 0.08, nrm);
    }
    // secondary thin diagonals between quarter rings (small X panels), single plank
    for (let ri = 0; ri < rings.length - 1; ri++) {
      const z0 = rings[ri], z1 = rings[ri + 1]; if (z1 - z0 > 9) continue;
      const o = nrm.clone().multiplyScalar(legThick((z0 + z1) / 2) * 0.5 + 0.06);
      const a0 = legPt(ca, z0).add(o), b0 = legPt(cb, z0).add(o), a1 = legPt(ca, z1).add(o), b1 = legPt(cb, z1).add(o);
      const t = 0.1 + 0.05 * (1 - z0 / 110);
      batch.beam(a0, b1, t, 0.07, nrm); batch.beam(b0, a1, t, 0.07, nrm.clone().multiplyScalar(1)); // full small X panels on EVERY quarter bay, upper and lower shaft (repair round 1: lower shaft was half-empty)
      if (z0 < 40 && ri % 2 === 0) { const t2 = t * 0.8; const mA = a0.clone().lerp(b0, 0.5), mB = a1.clone().lerp(b1, 0.5); batch.beam(a0.clone().lerp(b0, 0.5), b1.clone().lerp(a1, 0.5), t2, 0.06, nrm); batch.beam(mA, mB, t2, 0.06, nrm); } // extra mid-panel strut in the lower shaft (reference is denser there)
    }
  }

  // horizontal plan bracing at major rings (inside, diagonals across the square) -> platforms get decks below
  for (const z of BAYS.slice(1, -1)) {
    const inset = -0.12; // inner plane
    for (const [i, j] of [[0, 2], [1, 3]]) {
      const a = legPt(i, z).setY(z - 0.1), b = legPt(j, z).setY(z - 0.1);
      batch.beam(a, b, 0.12, 0.2, V(0, 1, 0));
    }
  }

  // ---------- platforms (decks of planks + edge beams + railing) ----------
  const deckBatch = new BoxBatch({ tileLen: 1.0, planks: 4 });
  for (const z of PLATFORMS) {
    const ow = outerWidth(z); const hw = z > 100 ? TOP_PLATFORM / 2 : ow / 2 + 0.45; // top deck is exactly 2.13 m square
    const n = Math.max(4, Math.round(ow / 0.25)); const pl = (hw * 2) / n;
    for (let k = 0; k < n; k++) { const x = -hw + pl * (k + 0.5); deckBatch.beam(V(x, z, -hw), V(x, z, hw), pl * 0.92, 0.07, V(0, 1, 0)); }
    // joists
    for (const s of [-1, 1]) { deckBatch.beam(V(s * hw, z - 0.2, -hw), V(s * hw, z - 0.2, hw), 0.14, 0.22, V(0, 1, 0)); deckBatch.beam(V(-hw, z - 0.2, s * hw), V(hw, z - 0.2, s * hw), 0.14, 0.22, V(0, 1, 0)); }
    // railing: posts at 1.4 m and two rails
    const rail = (ax) => { const m = Math.max(2, Math.round((hw * 2) / 1.4)); for (let k = 0; k <= m; k++) { const t = -hw + (2 * hw) * k / m; for (const s of [-1, 1]) { const p = ax ? V(t, 0, s * hw) : V(s * hw, 0, t); deckBatch.beam(p.clone().setY(z), p.clone().setY(z + 1.1), 0.07, 0.07); } } for (const s of [-1, 1]) for (const hgt of [0.55, 1.1]) { const a = ax ? V(-hw, z + hgt, s * hw) : V(s * hw, z + hgt, -hw); const b = ax ? V(hw, z + hgt, s * hw) : V(s * hw, z + hgt, hw); deckBatch.beam(a, b, 0.2, 0.05, V(0, 1, 0)); } };
    rail(true); rail(false);
  }
  // top lantern box (the small cabin on the 109.7 m platform): 1.5 m cube with sloped roof, antenna spikes
  deckBatch.block(V(0, 109.7 + 0.07 + 0.75, 0), V(1.5, 1.5, 1.5));
  deckBatch.beam(V(0, 111.35, 0), V(0, 112.0, 0), 0.06, 0.06);
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) deckBatch.beam(V(0.7 * dx, 111.3, 0.7 * dz), V(2.4 * dx, 111.9, 2.4 * dz), 0.035, 0.035); // antenna spikes

  const timberGeo = batch.build(); const deckGeo = deckBatch.build();
  const timber = new THREE.Mesh(timberGeo, wood); timber.name = 'larch_lattice'; timber.castShadow = true; timber.receiveShadow = true;
  const decks = new THREE.Mesh(deckGeo, woodAged); decks.name = 'platform_decks'; decks.castShadow = true; decks.receiveShadow = true;
  root.add(timber, decks);

  // ---------- ladder: 365 rungs along the +z face centre line ----------
  const ladder = new THREE.Group(); ladder.name = 'ladder_365';
  const rungN = 365; const rungMat = woodAged;
  const rung = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.035, 0.035), rungMat, rungN); rung.castShadow = false;
  const m4 = new THREE.Matrix4(); const faceZ = (z) => legHalf(z) + legThick(z) * 0.5 + 0.18;
  for (let i = 0; i < rungN; i++) { const z = 0.4 + (109.5 - 0.4) * i / (rungN - 1); m4.makeTranslation(0.4, z, faceZ(z) + 0.02); rung.setMatrixAt(i, m4); }
  rung.instanceMatrix.needsUpdate = true; ladder.add(rung);
  const ladderBatch = new BoxBatch();
  for (const x of [0.17, 0.63]) for (let i = 0; i < 40; i++) { const z0 = i * 2.75, z1 = Math.min(109.7, (i + 1) * 2.75); ladderBatch.beam(V(x, z0, faceZ(z0)), V(x, z1, faceZ(z1)), 0.05, 0.07, V(0, 0, 1)); }
  const rails = new THREE.Mesh(ladderBatch.build(), woodAged); rails.castShadow = false; ladder.add(rails);
  root.add(ladder);

  // ---------- connector hardware: bolt heads + washers (aged brass, green patina), instanced ----------
  const boltGeo = new THREE.CylinderGeometry(1, 1, 0.6, 6); boltGeo.rotateX(Math.PI / 2); // axis along +z before rotating
  const brass = new THREE.MeshStandardMaterial({ color: 0x6f6a3c, metalness: 0.85, roughness: 0.55 }); // verdigris-tinted aged brass
  const boltMesh = new THREE.InstancedMesh(boltGeo, brass, bolts.length);
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  bolts.forEach((b, i) => { q.setFromUnitVectors(V(0, 0, 1), b.n.clone().normalize()); const r = b.r * (0.8 + rnd() * 0.4); sc.set(r, r, r); m4.compose(b.p, q, sc); boltMesh.setMatrixAt(i, m4); });
  boltMesh.instanceMatrix.needsUpdate = true; boltMesh.name = 'brass_bolts'; boltMesh.castShadow = false;
  root.add(boltMesh);

  // ---------- concrete footings ----------
  const conc = await kit.pbr('gravel043', { color: new THREE.Color(0x9a9a96), roughness: 1.0, normalScale: 0.6 });
  const foot = new BoxBatch(); // used only for geometry; UVs replaced
  const footings = new THREE.Group(); footings.name = 'footings';
  for (const c of corners) {
    const g = new THREE.BoxGeometry(3.4, 1.0, 3.4); boxUV(g, 1.2); // per-face metric UVs (planar x/z UVs stretched the side faces)
    const m = new THREE.Mesh(g, conc); const h = legHalf(0); m.position.set(c[0] * (h + 0.3), 0.15, c[1] * (h + 0.3)); m.castShadow = m.receiveShadow = true; footings.add(m);
  }
  root.add(footings);

  // ---------- ground apron (optional): short grass field + gravel pad ----------
  if (ground) {
    const grass = await kit.pbr('grass004', { color: new THREE.Color(0xc8d0a8), roughness: 1.0, normalScale: 0.8, useRoughMap: false });
    const gg = new THREE.PlaneGeometry(groundSize, groundSize); gg.rotateX(-Math.PI / 2); planarUV(gg, 3.0, ['x', 'z']);
    const gm = new THREE.Mesh(gg, grass); gm.position.y = -0.35; gm.receiveShadow = true; gm.name = 'field_ground'; root.add(gm);
  }

  // ---------- radio-station building (UNREFERENCED: procedural, plausible 1930s small masonry building) ----------
  const night = { beacons: [], lamps: [], lights: [] };
  if (withBuilding) {
    const bld = new THREE.Group(); bld.name = 'station_building_UNREFERENCED';
    const plaster = await kit.pbr('painted_plaster017', { color: new THREE.Color(0xd9d3c3), roughness: 1.0, normalScale: 0.8 });
    const roofMat = await kit.pbr('roof_tiles_14', { color: new THREE.Color(0xa88678), roughness: 1.0, normalScale: 1.0 });
    const W = 14, D = 8, H = 4.6;
    const body = new THREE.BoxGeometry(W, H, D); planarUV(body, 2.0, ['x', 'y']);
    // box UVs are per-face; rebuild UVs from world position projected per face normal
    const bp = body.attributes.position, bn = body.attributes.normal, buv = new Float32Array(bp.count * 2);
    for (let i = 0; i < bp.count; i++) { const ax = Math.abs(bn.getX(i)), az = Math.abs(bn.getZ(i)); const u = ax > 0.5 ? bp.getZ(i) : bp.getX(i); const v = Math.abs(bn.getY(i)) > 0.5 ? (ax > 0.5 ? bp.getX(i) : bp.getZ(i)) : bp.getY(i); buv[i * 2] = u / 2.0; buv[i * 2 + 1] = v / 2.0; void az; }
    body.setAttribute('uv', new THREE.BufferAttribute(buv, 2));
    const bm = new THREE.Mesh(body, plaster); bm.position.y = H / 2; bm.castShadow = bm.receiveShadow = true; bld.add(bm);
    // hipped roof: pyramid-frustum from 4 slopes, metric UVs
    const rh = 2.3, ov = 0.6, rw = W / 2 + ov, rd = D / 2 + ov, ridge = W / 2 - 3.0;
    const rv = [[-rw, 0, -rd], [rw, 0, -rd], [rw, 0, rd], [-rw, 0, rd], [-ridge, rh, 0], [ridge, rh, 0]];
    const tri = [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4]]; const rp = [], ru = [], ri = [];
    for (const f of tri) {
      const base = rp.length / 3; const pts = f.map((i) => rv[i]);
      const e1 = V(...pts[1]).sub(V(...pts[0])), e2 = V(...pts[2]).sub(V(...pts[0])); const nrm = e1.clone().cross(e2).normalize(); const t1 = e1.clone().normalize(), t2 = nrm.clone().cross(t1);
      pts.forEach((p) => { rp.push(...p); const v = V(...p); ru.push(v.dot(t1) / 1.6, v.dot(t2) / 1.6); });
      ri.push(base, base + 1, base + 2); if (f.length === 4) ri.push(base, base + 2, base + 3);
    }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.setIndex(ri); rg.computeVertexNormals();
    const rm = new THREE.Mesh(rg, roofMat); rm.position.y = H; rm.castShadow = rm.receiveShadow = true; bld.add(rm);
    // windows (dark glass planes with reveal frames) and door; window emissive = night hook
    const glass = new THREE.MeshStandardMaterial({ color: 0x1b2128, roughness: 0.08, metalness: 0.0, emissive: 0xffc070, emissiveIntensity: 0.0 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.6 });
    const winGeo = new THREE.PlaneGeometry(1.1, 1.5); const frameGeo = new THREE.BoxGeometry(1.3, 1.7, 0.08);
    const addWin = (x, y, z, ry) => { const f = new THREE.Mesh(frameGeo, frameMat); f.position.set(x, y, z); f.rotation.y = ry; bld.add(f); const g = new THREE.Mesh(winGeo, glass); g.position.set(x, y, z).add(V(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar(0.045)); g.rotation.y = ry; bld.add(g); };
    for (const x of [-5, -2.5, 2.5, 5]) { addWin(x, 2.3, D / 2, 0); addWin(x, 2.3, -D / 2, Math.PI); }
    for (const z of [-2, 2]) { addWin(W / 2, 2.3, z, Math.PI / 2); addWin(-W / 2, 2.3, z, -Math.PI / 2); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 0.1), woodAged); door.position.set(0, 1.2, D / 2 + 0.02); bld.add(door);
    // small utility box on the roof ridge: chimney
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.0, 0.7), plaster); chim.position.set(3, H + 2.0, 0); chim.castShadow = true; bld.add(chim);
    bld.position.set(33, 0, 18); bld.rotation.y = -0.18;
    root.add(bld);
    night.lamps.push(glass);
    const wall = new THREE.PointLight(0xffc880, 0, 18, 2); wall.position.set(33, 3.2, 18 + D / 2 + 1.0); root.add(wall); night.lights.push(wall);
  }

  // ---------- night-lighting hooks ----------
  // Red obstruction beacons at 109.7 m (x4 corners) and at the 80 m platform corners, plus the lantern cabin lamp.
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2010, emissiveIntensity: 0, roughness: 0.3 });
  const beaconGeo = new THREE.SphereGeometry(0.12, 12, 8);
  const addBeacon = (x, y, z) => { const m = new THREE.Mesh(beaconGeo, beaconMat); m.position.set(x, y, z); root.add(m); night.beacons.push(m); };
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { addBeacon(sx * 1.0, 110.55, sz * 1.0); addBeacon(sx * (outerWidth(80) / 2 + 0.5), 80.2, sz * (outerWidth(80) / 2 + 0.5)); }
  const topLamp = new THREE.PointLight(0xff3018, 0, 60, 2); topLamp.position.set(0, 111, 0); root.add(topLamp); night.lights.push(topLamp);
  night.beaconMat = beaconMat;
  root.userData.night = {
    ...night,
    // f in 0..1: 0 = day (all off), 1 = full night illumination. Emissive materials and (optional) point lights only.
    setNight(f) {
      beaconMat.emissiveIntensity = 6 * f; for (const g of night.lamps) g.emissiveIntensity = 2.5 * f;
      for (const l of night.lights) l.intensity = (l === topLamp ? 40 : 60) * f;
    }
  };
  root.userData.setNight = root.userData.night.setNight;
  root.userData.info = {
    height_m: TOWER_HEIGHT, platforms_m: PLATFORMS, top_platform_m: TOP_PLATFORM, base_width_estimate: BASE_WIDTH_ESTIMATE,
    members: batch.n / 24, bolts: bolts.length, ladder_rungs: rungN, building: 'UNREFERENCED procedural station building',
    triangles: (timberGeo.index.count + deckGeo.index.count) / 3, outerWidth
  };
  return root;
}
export default buildGleiwitzTower;
