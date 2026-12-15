// Wielun-style small town: 2-3 storey masonry houses (plaster / brick, hipped and gabled tile roofs) around a market square, with a
// twin-tower baroque church. Procedural and seeded: same seed => identical town. Metric, Y up. REPAIR ROUND 1 (the first build was rejected):
//   * trees rebuilt (trees.js: branch structure + alpha-tested leaf clusters, spruce with needle sprays);
//   * church re-proportioned from Wielun_zbombardowaneCentrum.jpg: facade 18 m wide, two SLIM 5 m towers with dark baroque helms, tip
//     height 34.9 m = 1.94 x facade width (reference photo ~1.9), extruded facade with REAL recessed arched windows/portal + stone
//     frames, curved baroque gable with volutes;
//   * facades: only painted_plaster017 (uniform, tinted) and Bricks105; worn_plaster_wall / worn_brick_wall (blotchy "leopard" patches) are
//     no longer used on walls; streets use gravel043 with grain, the square cobbles with edge wear;
//   * denser frontage (row houses with party walls, mixed footprints/heights/roof directions, chimneys, back-yard fences + outbuildings
//     instead of lawns); eave seam closed (cornice has no top face, roofs double-sided);
//   * lighter: windows are one textured plane + sill (no per-window frame boxes), optional view wedge (only what the S06 camera can see).
// Intact (pre-bombing) state only. Church dimensions are estimates from the photograph, NOT a survey.
import * as THREE from 'three';
import { createKit, mulberry32, planarUV, boxUV, makeCanvas, cobbleTextures, edgeAlphaTexture } from './_common.js';
import { MeshBatch } from './meshbatch.js';
import { buildTrees } from './trees.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PLASTER = [0xe8dfc8, 0xdccfa6, 0xd3cfc2, 0xdfc8b4, 0xcdd3bb, 0xe3d6b8, 0xd8c7a0, 0xe0ddd3];
const STREET_W = 9;

// ---- S06 planned camera (ledger: 135 mm, 1.7 m, "south edge of the town", the town seen from 800-1,100 m, final tilt to +4 deg) --------
// Vertical field of view at 135 mm is only 8.6 deg (frame spans -0.3..+8.3 deg at the final +4 deg pan). Roofs (13-15 m) stay in the lower
// third (< 2.9 deg) only if the nearest houses are >= ~450 m away, and the church tip (34.9 m) sits at 2.4 deg from ~807 m. So the camera
// stands on open ground 450 m south of the southernmost houses (outskirts of the built-up area), offset west so that the church is at
// bearing +6.5 deg (screen centre of the final +7 deg pan). The roofs hide the lower church; the helms, cross tips and belfries read as the silhouette.
export const S06 = {
  camera: { position: [-92, 1.7, 780], focal_mm_equiv: 135, final_bearing_deg: 6.5, final_elevation_deg: 4.0 },
  options: { southExtent: 330, view: { origin: [-92, 780], bearingDeg: 6.5, halfDeg: 16 } },
  note: 'pass buildTown({ ...S06.options }); nearest houses ~450 m, square ~750 m, church ~807 m from the camera; trees only inside the town'
};

function windowTextures() {
  const w = 128, h = 160; const c = makeCanvas(w, h); const x = c.getContext('2d');
  x.fillStyle = '#ebe6d8'; x.fillRect(0, 0, w, h);
  const gl = (cx0, cy0, cw, ch) => { const g = x.createLinearGradient(0, cy0, 0, cy0 + ch); g.addColorStop(0, '#2a3340'); g.addColorStop(1, '#10161d'); x.fillStyle = g; x.fillRect(cx0, cy0, cw, ch); };
  for (const [a, b] of [[10, 10], [66, 10], [10, 84], [66, 84]]) gl(a, b, 52, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  const c2 = makeCanvas(w, h); const y = c2.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, w, h); y.fillStyle = '#fff'; for (const [a, b] of [[10, 10], [66, 10], [10, 84], [66, 84]]) y.fillRect(a, b, 52, 66);
  const e = new THREE.CanvasTexture(c2); e.colorSpace = THREE.SRGBColorSpace;
  return { map: t, emissiveMap: e };
}
const archPath = (p, cx, y0, w, h) => { const r = w / 2; p.moveTo(cx - r, y0); p.lineTo(cx + r, y0); p.lineTo(cx + r, y0 + h - r); p.absarc(cx, y0 + h - r, r, 0, Math.PI, false); p.lineTo(cx - r, y0); return p; };

export async function buildTown({ kit = createKit(), seed = 1939, extent = 150, southExtent = extent, groundSize = 3000, withTrees = true, houseScale = 1, view = null, windowDetail = 'normal' } = {}) {
  const rnd = mulberry32(seed); const root = new THREE.Group(); root.name = 'town';

  // ---------- materials ----------
  const mPlaster = await kit.pbr('painted_plaster017', { roughness: 0.95, useRoughMap: false, normalScale: 0.9, extra: { vertexColors: true } });
  const mBrick = await kit.pbr('bricks105', { roughness: 0.9, normalScale: 1.0, extra: { vertexColors: true } });
  const mRoof = await kit.pbr('roof_tiles_14', { roughness: 0.9, normalScale: 1.2, extra: { vertexColors: true, side: THREE.DoubleSide } });
  const mSlate = await kit.pbr('roofing_tiles013a', { roughness: 0.85, normalScale: 1.0, color: new THREE.Color(0x8e9494), extra: { vertexColors: true, side: THREE.DoubleSide } });
  const mStreet = await kit.pbr('gravel043', { roughness: 1.0, normalScale: 1.0, color: new THREE.Color(0xc4b8a2) });
  const mYard = await kit.pbr('ground081', { roughness: 1.0, normalScale: 0.9, color: new THREE.Color(0xb4ad8d) });
  const mGrass = await kit.pbr('grass004', { roughness: 1.0, normalScale: 0.8, color: new THREE.Color(0x8d9a68), useRoughMap: false });
  const mFence = await kit.pbr('planks023a', { roughness: 1.0, normalScale: 1.0, color: new THREE.Color(1.9, 1.8, 1.65), extra: { vertexColors: true } });
  const cob = cobbleTextures(1024, 14, seed); const mCobble = new THREE.MeshStandardMaterial({ map: cob.map, normalMap: cob.normal, roughness: 0.92, color: 0xc8c0b2 }); mCobble.userData = { license: 'procedural cobbles (Worley), no download' };

  const B = { plaster: new MeshBatch(2.0), brick: new MeshBatch(1.2), roof: new MeshBatch(1.6), slate: new MeshBatch(1.4), fence: new MeshBatch(1.0), shed: new MeshBatch(1.6) };
  const winInst = [], doors = [], archWins = [], sills = [];
  const houses = []; const rects = []; const outbuildings = [];

  // ---------- layout ----------
  const rect = (x0, z0, x1, z1) => ({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
  const hit = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
  const hw = STREET_W / 2; const zS = southExtent;
  const SQ = rect(-34, -27, 34, 27); // market square
  const streets = [
    { r: rect(-hw, 27, hw, zS), ax: 'z' }, { r: rect(-22 - hw, -extent, -22 + hw, -27), ax: 'z' }, { r: rect(22 - hw, -extent, 22 + hw, -27), ax: 'z' },
    { r: rect(-75 - hw, -extent + 10, -75 + hw, zS - 10), ax: 'z' }, { r: rect(75 - hw, -extent + 10, 75 + hw, zS - 10), ax: 'z' },
    { r: rect(34, -hw, extent, hw), ax: 'x' }, { r: rect(-extent, -hw, -34, hw), ax: 'x' }, { r: rect(-extent + 10, -75 - hw, extent - 10, -75 + hw), ax: 'x' }];
  for (let zz = 75; zz <= zS - 10; zz += 75) streets.push({ r: rect(-extent + 10, zz - hw, extent - 10, zz + hw), ax: 'x' });
  const CH = rect(-9.8, -70, 9.8, -27.5); // church footprint (facade toward +z, into the square)
  const blockers = [SQ, CH];
  // optional visibility wedge: keep only what a camera at view.origin looking along view.bearingDeg (0 = -z, + toward +x) can see
  const inView = (x, z, r = 12) => { if (!view) return true; const dx = x - view.origin[0], dz = z - view.origin[1]; const d = Math.hypot(dx, dz); const b = Math.atan2(dx, -dz) * 180 / Math.PI; const m = Math.atan2(r, d) * 180 / Math.PI; return Math.abs(b - view.bearingDeg) <= view.halfDeg + m; };

  const tryPlace = (cx, cz, w, d, rot) => {
    const sw = rot % Math.PI === 0 ? w : d, sd = rot % Math.PI === 0 ? d : w;
    const r = rect(cx - sw / 2, cz - sd / 2, cx + sw / 2, cz + sd / 2);
    for (const s of streets) if (hit(r, s.r, -0.05)) return null;
    for (const b of blockers) if (hit(r, b, -0.05)) return null;
    for (const h of rects) if (hit(r, h, 0.3)) return null; // 0.3 m gap between row houses (party-wall crack)
    return r;
  };
  const lineRow = (p0, dirU, toStreet, len, yaw, st = 'row') => {
    let t = 0.5 + rnd() * 2;
    while (t < len - 6) {
      const w = (6.2 + Math.pow(rnd(), 1.3) * 9.0) * houseScale, d = 9.5 + rnd() * 6.5;
      const along = p0.clone().addScaledVector(dirU, t + w / 2); const c = along.clone().addScaledVector(toStreet, -(d / 2 + 0.6 + (rnd() < 0.2 ? 1.2 : 0)));
      if (!inView(c.x, c.z)) { t += w + 0.35; continue; }
      const r = tryPlace(c.x, c.z, w, d, yaw);
      if (!r) { t += 2.5; continue; }
      rects.push(r);
      const sr = rnd(); const storeys = sr < 0.46 ? 2 : sr < 0.84 ? 3 : 1.5; // 1.5 = low house with a tall attic roof
      const rr = rnd();
      houses.push({ x: c.x, z: c.z, w, d, rot: yaw, storeys, roof: rr < 0.34 ? 'hip' : rr < 0.62 ? 'gable' : 'gableEnd', pitch: 34 + rnd() * 10 });
      t += w + 0.35 + (rnd() < 0.08 ? 2.8 : 0.0);
    }
  };
  for (const s of streets) {
    const r = s.r;
    if (s.ax === 'z') { lineRow(V(r.x0, 0, r.z0), V(0, 0, 1), V(1, 0, 0), r.z1 - r.z0, Math.PI / 2); lineRow(V(r.x1, 0, r.z0), V(0, 0, 1), V(-1, 0, 0), r.z1 - r.z0, -Math.PI / 2); }
    else { lineRow(V(r.x0, 0, r.z0), V(1, 0, 0), V(0, 0, 1), r.x1 - r.x0, 0); lineRow(V(r.x0, 0, r.z1), V(1, 0, 0), V(0, 0, -1), r.x1 - r.x0, Math.PI); }
  }
  lineRow(V(-34, 0, 27), V(1, 0, 0), V(0, 0, -1), 68, Math.PI); lineRow(V(-34, 0, -27), V(1, 0, 0), V(0, 0, 1), 68, 0);
  lineRow(V(-34, 0, -27), V(0, 0, 1), V(1, 0, 0), 54, Math.PI / 2); lineRow(V(34, 0, -27), V(0, 0, 1), V(-1, 0, 0), 54, -Math.PI / 2);

  // ---------- house construction ----------
  const mat = (x, z, rot, ry = 0) => new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rot + ry), V(1, 1, 1));

  function addRoof(Bt, Bw, m, w, d, y0, kind, color, pitch = 38, wallColor) {
    const tan = Math.tan(pitch * Math.PI / 180); const ov = 0.32, rake = 0.05;
    const P = (x, y, z) => V(x, y, z).applyMatrix4(m);
    const hd = d / 2 + ov, ye = y0 - 0.06;
    if (kind === 'hip') {
      const hwr = w / 2 + ov; const yr = ye + Math.min(hwr, hd) * tan; const Lr = Math.max(0, hwr - hd);
      Bt.quad(P(-hwr, ye, hd), P(hwr, ye, hd), P(Lr, yr, 0), P(-Lr, yr, 0), color); Bt.quad(P(hwr, ye, -hd), P(-hwr, ye, -hd), P(-Lr, yr, 0), P(Lr, yr, 0), color);
      Bt.tri(P(hwr, ye, hd), P(hwr, ye, -hd), P(Lr, yr, 0), color); Bt.tri(P(-hwr, ye, -hd), P(-hwr, ye, hd), P(-Lr, yr, 0), color);
      return { ridgeY: yr, ridgeHalf: Lr };
    }
    const X = w / 2 + rake; const yr = ye + hd * tan;
    Bt.quad(P(-X, ye, hd), P(X, ye, hd), P(X, yr, 0), P(-X, yr, 0), color); Bt.quad(P(X, ye, -hd), P(-X, ye, -hd), P(-X, yr, 0), P(X, yr, 0), color);
    const gy = y0 + (d / 2) * tan; // gable triangle apex on the wall plane
    Bw.tri(P(w / 2, y0, d / 2), P(w / 2, y0, -d / 2), P(w / 2, gy, 0), wallColor); Bw.tri(P(-w / 2, y0, -d / 2), P(-w / 2, y0, d / 2), P(-w / 2, gy, 0), wallColor);
    return { ridgeY: yr, ridgeHalf: w / 2 };
  }
  const addWindow = (m, lx, ly, lz, ny) => {
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ny);
    const base = new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().compose(V(lx, ly, lz), q, V(1, 1, 1)));
    winInst.push(base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.03))); sills.push(base.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.97, 0.07)));
  };

  houses.forEach((h, idx) => {
    const hr = mulberry32(seed * 31 + idx * 977); const m = mat(h.x, h.z, h.rot);
    const st = h.storeys; const H = st === 1.5 ? 3.6 : 3.9 + (st - 1) * 3.25; const useBrick = hr() < 0.12; const wallB = useBrick ? B.brick : B.plaster;
    const wc = useBrick ? new THREE.Color().setHSL(0.03 + hr() * 0.02, 0.2, 0.34 + hr() * 0.08) : new THREE.Color(PLASTER[Math.floor(hr() * PLASTER.length)]).multiplyScalar(0.92 + hr() * 0.1);
    const P = (x, y, z) => V(x, y, z).applyMatrix4(m); const w = h.w, d = h.d;
    wallB.quad(P(-w / 2, 0, d / 2), P(w / 2, 0, d / 2), P(w / 2, H, d / 2), P(-w / 2, H, d / 2), wc);
    wallB.quad(P(w / 2, 0, -d / 2), P(-w / 2, 0, -d / 2), P(-w / 2, H, -d / 2), P(w / 2, H, -d / 2), wc);
    wallB.quad(P(w / 2, 0, d / 2), P(w / 2, 0, -d / 2), P(w / 2, H, -d / 2), P(w / 2, H, d / 2), wc);
    wallB.quad(P(-w / 2, 0, -d / 2), P(-w / 2, 0, d / 2), P(-w / 2, H, d / 2), P(-w / 2, H, -d / 2), wc);
    const trim = new THREE.Color(0xe2ddcd).multiplyScalar(0.92 + hr() * 0.08), plinth = new THREE.Color(0xa59d8c).multiplyScalar(0.8 + hr() * 0.2);
    B.plaster.box(-w / 2 - 0.04, 0, -d / 2 - 0.04, w / 2 + 0.04, 0.8, d / 2 + 0.04, m, plinth, 2.0);
    B.plaster.box(-w / 2 - 0.1, H - 0.34, -d / 2 - 0.1, w / 2 + 0.1, H - 0.06, d / 2 + 0.1, m, trim, 2.0, true, true); // cornice without a top face (no white seam under the roof)
    if (st >= 3) B.plaster.box(-w / 2 - 0.05, 3.9 + 3.25 - 0.14, -d / 2 - 0.05, w / 2 + 0.05, 3.9 + 3.25 + 0.14, d / 2 + 0.05, m, trim, 2.0);
    const roofCol = new THREE.Color(0xffffff).multiplyScalar(0.7 + hr() * 0.35); roofCol.offsetHSL((hr() - 0.5) * 0.02, 0, 0);
    let info; const RB = hr() < 0.28 ? B.slate : B.roof; if (RB === B.slate) roofCol.multiplyScalar(0.9);
    const pitch = st === 1.5 ? 46 : h.pitch;
    if (h.roof === 'gableEnd') info = addRoof(RB, wallB, new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(Math.PI / 2)), d, w, H, 'gable', roofCol, pitch, wc);
    else if (h.roof === 'gable' || w < d * 0.9) info = addRoof(RB, wallB, m, w, d, H, h.roof === 'gable' ? 'gable' : 'hip', roofCol, pitch, wc);
    else info = addRoof(RB, wallB, m, w, d, H, 'hip', roofCol, pitch, wc);
    // chimneys: 0-2, varied stacks with caps
    const nch = hr() < 0.22 ? 0 : hr() < 0.7 ? 1 : 2; const cm = new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(h.roof === 'gableEnd' ? Math.PI / 2 : 0));
    for (let k = 0; k < nch; k++) { const cx = (hr() - 0.5) * Math.max(1.2, info.ridgeHalf * 1.5), cz = (hr() - 0.5) * 1.6, s = 0.45 + hr() * 0.3, top = info.ridgeY + 0.7 + hr() * 1.1; const col = new THREE.Color(0x8c6a58).multiplyScalar(0.75 + hr() * 0.35);
      B.brick.box(cx - s, info.ridgeY - 1.6, cz - s * 0.8, cx + s, top, cz + s * 0.8, cm, col, 1.2); B.plaster.box(cx - s - 0.07, top, cz - s * 0.8 - 0.07, cx + s + 0.07, top + 0.16, cz + s * 0.8 + 0.07, cm, 0x58524a, 1.0); }
    // windows per wall and storey
    const doorSlot = Math.floor(hr() * 3); const storeysN = st === 1.5 ? 1 : st;
    const walls = [{ len: w, off: d / 2, yaw: 0, front: true, axis: 'x' }, { len: w, off: -d / 2, yaw: Math.PI, axis: 'x' }, { len: d, off: w / 2, yaw: Math.PI / 2, axis: 'z' }, { len: d, off: -w / 2, yaw: -Math.PI / 2, axis: 'z' }];
    for (const wl of walls) {
      const nw = Math.max(1, Math.floor((wl.len - 1.2) / 2.75)); const step = wl.len / nw;
      for (let k = 0; k < nw; k++) {
        const u = -wl.len / 2 + step * (k + 0.5);
        for (let s = 0; s < storeysN; s++) {
          const yc = (s === 0 ? 2.25 : 3.9 + (s - 1) * 3.25 + 1.85);
          if (wl.front && s === 0 && k === (doorSlot % nw)) { doors.push({ m, u, off: wl.off, ry: wl.yaw }); continue; }
          if (wl.axis === 'z' && hr() < 0.8) continue; // side walls are mostly party walls
          if (!wl.front && hr() < 0.3) continue;
          addWindow(m, wl.axis === 'x' ? u : wl.off, yc, wl.axis === 'x' ? wl.off : u, wl.yaw);
        }
      }
    }
    h.H = H;
    // back yard: fences on the plot boundary (not across streets / other houses) and a shed
    const plotD = 7 + hr() * 5; const back = -d / 2 - plotD; const seg = (ax, az, bx, bz) => { const a = V(ax, 0, az).applyMatrix4(m), b = V(bx, 0, bz).applyMatrix4(m); const mid = a.clone().add(b).multiplyScalar(0.5); const rr = rect(mid.x - 0.1, mid.z - 0.1, mid.x + 0.1, mid.z + 0.1); if (streets.some((s) => hit(rr, s.r, 0.2)) || hit(rr, SQ, 0.2) || hit(rr, CH, 0.3) || rects.some((q) => q !== rects[idx] && hit(rr, q, -0.1))) return;
      const len = a.distanceTo(b); const dir = b.clone().sub(a).normalize(); const fm = new THREE.Matrix4().compose(mid.clone().setY(0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(-dir.z, dir.x)), V(1, 1, 1)); const fc = new THREE.Color(0x8a8070).multiplyScalar(0.8 + hr() * 0.4);
      B.fence.box(-len / 2, 0, -0.03, len / 2, 1.45, 0.03, fm, fc, 1.0); };
    if (hr() < 0.85) { seg(-w / 2, back, w / 2, back); seg(-w / 2, -d / 2, -w / 2, back); seg(w / 2, -d / 2, w / 2, back); }
    if (hr() < 0.5) outbuildings.push({ m, x: (hr() - 0.5) * (w - 3), z: -d / 2 - 2.2 - hr() * (plotD - 4), sw: 3 + hr() * 2.5, sd: 2.6 + hr() * 1.6, sh: 2.2 + hr() * 0.8, hr });
  });
  // outbuildings (sheds with a mono-pitch roof): only where they do not overlap a house or street
  for (const o of outbuildings) {
    const c = V(o.x, 0, o.z).applyMatrix4(o.m); const rr = rect(c.x - 3, c.z - 3, c.x + 3, c.z + 3);
    if (streets.some((s) => hit(rr, s.r, 0)) || hit(rr, SQ, 0) || hit(rr, CH, 0.5) || rects.some((q) => hit(rr, q, -0.2))) continue;
    const tm = new THREE.Matrix4().multiplyMatrices(o.m, new THREE.Matrix4().makeTranslation(o.x, 0, o.z)); const col = new THREE.Color(0x7d6a52).multiplyScalar(0.8 + o.hr() * 0.4);
    B.fence.box(-o.sw / 2, 0, -o.sd / 2, o.sw / 2, o.sh, o.sd / 2, tm, col, 1.0, true, true);
    const P2 = (x, y, z) => V(x, y, z).applyMatrix4(tm); B.slate.quad(P2(-o.sw / 2 - 0.2, o.sh - 0.15, o.sd / 2 + 0.3), P2(o.sw / 2 + 0.2, o.sh - 0.15, o.sd / 2 + 0.3), P2(o.sw / 2 + 0.2, o.sh + 0.4, -o.sd / 2 - 0.3), P2(-o.sw / 2 - 0.2, o.sh + 0.4, -o.sd / 2 - 0.3), 0x6b6f6f);
  }

  // ---------- church (twin tower baroque; procedural, proportions from Wielun_zbombardowaneCentrum.jpg) ----------
  const church = new THREE.Group(); church.name = 'church_twin_tower';
  const CHURCH = { facade_w: 18, tower_w: 5, tower_depth: 5.5, tower_cornice: 15.5, belfry_top: 20.5, spire_h: 12.4, tip_height: 34.9, nave_w: 14, nave_len: 30, nave_wall_h: 11.5 };
  {
    const cm = mat(0, -27.5, 0); const P = (x, y, z) => V(x, y, z).applyMatrix4(cm);
    const pl = new THREE.Color(0xe2dac4), tr = new THREE.Color(0xeee8d8), dk = new THREE.Color(0xa59d88);
    const Wf = CHURCH.facade_w, towerW = CHURCH.tower_w, tD = CHURCH.tower_depth, TC = CHURCH.tower_cornice, BT = CHURCH.belfry_top;
    const wallMat = mPlaster.clone(); wallMat.vertexColors = false; wallMat.color = pl.clone(); const trimMat = mPlaster.clone(); trimMat.vertexColors = false; trimMat.color = tr.clone();
    const backMat = new THREE.MeshStandardMaterial({ color: 0x15130f, roughness: 0.9, side: THREE.DoubleSide });
    const put = (geo, material, zShift = 0) => { geo.translate(0, 0, zShift); boxUV(geo, 2.0); const mesh = new THREE.Mesh(geo, material); mesh.applyMatrix4(cm); mesh.castShadow = mesh.receiveShadow = true; church.add(mesh); return mesh; };
    // facade outline: towers full height, baroque scrolled gable between them
    const s = new THREE.Shape(); const X = Wf / 2, xi = Wf / 2 - towerW; // outer x, tower inner edge
    s.moveTo(-X, 0); s.lineTo(X, 0); s.lineTo(X, BT); s.lineTo(xi, BT); s.lineTo(xi, 13.4);
    s.bezierCurveTo(xi - 0.2, 14.6, xi - 1.4, 14.2, xi - 1.5, 15.4); // volute-like S step
    s.bezierCurveTo(xi - 1.6, 16.6, 1.6, 17.2, 0.5, 18.1); s.lineTo(0, 18.6); s.lineTo(-0.5, 18.1);
    s.bezierCurveTo(-1.6, 17.2, -(xi - 1.6), 16.6, -(xi - 1.5), 15.4); s.bezierCurveTo(-(xi - 1.4), 14.2, -(xi - 0.2), 14.6, -xi, 13.4); s.lineTo(-xi, BT); s.lineTo(-X, BT); s.lineTo(-X, 0);
    const holes = [[0, 0, 3.0, 5.4], [0, 7.4, 2.2, 4.2], [-6.5, 5.0, 1.3, 3.6], [6.5, 5.0, 1.3, 3.6], [-6.5, 10.4, 1.3, 3.6], [6.5, 10.4, 1.3, 3.6], [-6.5, 16.6, 1.8, 3.6], [6.5, 16.6, 1.8, 3.6]];
    for (const [cx, y0, w, h] of holes) s.holes.push(archPath(new THREE.Path(), cx, y0, w, h));
    const oc = new THREE.Path(); oc.absarc(0, 15.2, 0.65, 0, Math.PI * 2, true); s.holes.push(oc);
    put(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false, curveSegments: 10 }), wallMat, -0.9);
    // dark interior seen through the openings
    for (const [cx, y0, w, h] of holes) { const bg = new THREE.ShapeGeometry(archPath(new THREE.Shape(), cx, y0, w + 0.3, h + 0.1), 8); const bm2 = new THREE.Mesh(bg, backMat); bm2.applyMatrix4(cm); bm2.translateZ(-0.55); church.add(bm2); }
    { const bg = new THREE.CircleGeometry(0.75, 16); bg.translate(0, 15.2, 0); const bm2 = new THREE.Mesh(bg, backMat); bm2.applyMatrix4(cm); bm2.translateZ(-0.55); church.add(bm2); }
    // stone frames: arch ring around every opening, standing proud of the facade
    for (const [cx, y0, w, h] of holes) { const f = new THREE.Shape(); archPath(f, cx, y0 - 0.3, w + 0.7, h + 0.65); const hole = archPath(new THREE.Path(), cx, y0, w, h); f.holes.push(hole); put(new THREE.ExtrudeGeometry(f, { depth: 0.22, bevelEnabled: false, curveSegments: 8 }), trimMat, 0.0); }
    // door leaf (dark wood) recessed in the portal
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.1), new THREE.MeshStandardMaterial({ color: 0x3a2b1f, roughness: 0.7 })); door.position.copy(P(0, 2.2, -0.45)); door.quaternion.setFromRotationMatrix(cm); church.add(door);
    // tower bodies (side + back walls, string courses, cornices, corner pilasters)
    const box = (x0, y0, z0, x1, y1, z1, col = pl, b = B.plaster, top = true) => b.box(x0, y0, z0, x1, y1, z1, cm, col, 2.0, true, !top);
    for (const sx of [-1, 1]) {
      const x0 = sx > 0 ? X - towerW : -X, x1 = sx > 0 ? X : -X + towerW;
      box(x0, 0, -tD, x1, BT, -0.85, pl);
      box(x0 - 0.15, 0.0, -tD - 0.15, x1 + 0.15, 1.1, 0.1, dk); // plinth
      for (const yy of [7.0, 13.6]) box(x0 - 0.14, yy, -tD - 0.14, x1 + 0.14, yy + 0.3, 0.14, tr); // string courses
      box(x0 - 0.3, TC - 0.4, -tD - 0.3, x1 + 0.3, TC + 0.3, 0.3, tr); // main cornice
      box(x0 - 0.22, BT - 0.1, -tD - 0.22, x1 + 0.22, BT + 0.45, 0.22, tr); // belfry cornice
      for (const px of [x0 + 0.17, x1 - 0.17]) box(px - 0.17, 1.1, 0.0, px + 0.17, TC - 0.4, 0.2, tr); // corner pilasters on the facade
      // helm (lathe, 8-sided, dark) + lantern + cross
      const pts = [[2.05, 0], [2.05, 0.6], [1.55, 1.3], [1.35, 2.2], [1.8, 3.0], [1.4, 3.8], [0.7, 4.6], [0.7, 5.4], [0.9, 5.9], [0.9, 6.6], [0.55, 7.2], [0.35, 9.5], [0.12, 11.6], [0.0, CHURCH.spire_h]].map(([r, y]) => new THREE.Vector2(r * 0.95, y));
      const lg = new THREE.LatheGeometry(pts, 8); const sm = new THREE.MeshStandardMaterial({ color: 0x2c3230, roughness: 0.55, metalness: 0.15, flatShading: true });
      const cx = (x0 + x1) / 2, cz = -tD / 2 - 0.2; const helm = new THREE.Mesh(lg, sm); helm.position.copy(P(cx, BT + 0.45, cz)); helm.quaternion.setFromRotationMatrix(cm); helm.castShadow = true; church.add(helm);
      const cr = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.5, metalness: 0.6 }); const cv = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.7, 0.12), cr); cv.position.copy(P(cx, BT + 0.45 + CHURCH.spire_h + 0.8, cz)); church.add(cv);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.12), cr); ch.position.copy(P(cx, BT + 0.45 + CHURCH.spire_h + 1.15, cz)); church.add(ch);
      // slender arched windows on the tower side and back faces (recess faked with dark panels + frame)
      for (const [ox, oz, ry] of [[sx > 0 ? x1 : x0, -tD / 2, sx > 0 ? Math.PI / 2 : -Math.PI / 2], [cx, -tD, Math.PI]]) for (const yy of [5.0, 10.4]) archWins.push({ m: new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().compose(V(ox, yy, oz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1))), w: 1.2, h: 3.4 });
    }
    // facade centre: cornice band above the portal storey, pilasters, steps
    box(-X + towerW - 0.2, 13.2, -0.5, X - towerW + 0.2, 13.55, 0.28, tr);
    for (const px of [-3.55, 3.55]) box(px - 0.3, 1.1, 0.0, px + 0.3, 13.2, 0.24, tr);
    box(-2.4, 0, 0.0, 2.4, 0.18, 1.3, dk); box(-2.1, 0.18, 0.0, 2.1, 0.36, 0.8, dk);
    // nave: side walls with real arched openings, slate gable roof, apse
    const nz0 = -tD, NW = CHURCH.nave_w, NL = CHURCH.nave_len, NH = CHURCH.nave_wall_h;
    for (const sx of [-1, 1]) {
      const ws = new THREE.Shape(); ws.moveTo(0, 0); ws.lineTo(NL, 0); ws.lineTo(NL, NH); ws.lineTo(0, NH); ws.lineTo(0, 0);
      for (let k = 0; k < 6; k++) ws.holes.push(archPath(new THREE.Path(), 3.4 + k * 4.8, 3.6, 1.7, 5.4));
      const g = new THREE.ExtrudeGeometry(ws, { depth: 0.5, bevelEnabled: false, curveSegments: 8 }); g.translate(-NL / 2, 0, -0.25); boxUV(g, 2.0);
      g.applyMatrix4(new THREE.Matrix4().compose(V(sx * NW / 2, 0, nz0 - NL / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), sx * Math.PI / 2), V(1, 1, 1)));
      const mesh = new THREE.Mesh(g, wallMat); mesh.applyMatrix4(cm); mesh.castShadow = mesh.receiveShadow = true; church.add(mesh);
    }
    box(-NW / 2, 0, nz0 - NL - 0.5, NW / 2, NH, nz0 - NL, pl); // nave end wall (behind the apse)
    const dark2 = new THREE.Mesh(new THREE.BoxGeometry(NW - 0.5, NH, NL), backMat); dark2.position.copy(P(0, NH / 2, nz0 - NL / 2)); dark2.quaternion.setFromRotationMatrix(cm); church.add(dark2); // interior seen through the openings
    box(-NW / 2 - 0.2, NH - 0.5, nz0 - NL, NW / 2 + 0.2, NH + 0.1, nz0, tr, B.plaster, false);
    const rm = new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().compose(V(0, 0, nz0 - NL / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
    addRoof(B.slate, B.plaster, rm, NL, NW, NH, 'gable', 0xa9aeae, 42, pl);
    const apse = new THREE.CylinderGeometry(NW / 2 - 1.4, NW / 2 - 1.4, 8.8, 8, 1, false, -Math.PI / 2, Math.PI); planarUV(apse, 2.0, ['x', 'y']);
    const am = new THREE.Mesh(apse, wallMat); am.position.copy(P(0, 4.4, nz0 - NL)); am.castShadow = true; church.add(am);
    const ar = new THREE.ConeGeometry(NW / 2 - 1.0, 4.4, 8, 1, false, -Math.PI / 2, Math.PI); planarUV(ar, 1.4, ['x', 'y']);
    const arm = new THREE.Mesh(ar, mSlate); arm.position.copy(P(0, 8.8 + 2.2, nz0 - NL)); arm.castShadow = true; church.add(arm);
  }
  root.add(church);

  // ---------- assemble merged meshes ----------
  const mk = (batch, material, name) => { if (!batch.n) return; const g = batch.build(); const mesh = new THREE.Mesh(g, material); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); return mesh; };
  mk(B.plaster, mPlaster, 'walls_plaster'); mk(B.brick, mBrick, 'walls_brick'); mk(B.roof, mRoof, 'roofs_tile'); mk(B.slate, mSlate, 'roofs_slate'); mk(B.fence, mFence, 'fences_and_sheds');
  const wt = windowTextures();
  const glassMat = new THREE.MeshStandardMaterial({ map: wt.map, emissiveMap: wt.emissiveMap, emissive: 0xffc47a, emissiveIntensity: 0, roughness: 0.35 });
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b6, roughness: 0.8 });
  const inst = (geo, material, mats, name, shadow = false) => { const im = new THREE.InstancedMesh(geo, material, mats.length); mats.forEach((mm, i) => im.setMatrixAt(i, mm)); im.instanceMatrix.needsUpdate = true; im.castShadow = shadow; im.receiveShadow = true; im.name = name; root.add(im); return im; };
  inst(new THREE.PlaneGeometry(1.42, 1.78), glassMat, winInst, 'window_textured_planes');
  if (windowDetail !== 'low') inst(new THREE.BoxGeometry(1.62, 0.1, 0.16), sillMat, sills, 'window_sills');
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.7 });
  const doorMats = doors.map((dd) => { const n = V(Math.sin(dd.ry), 0, Math.cos(dd.ry)); const p = V(dd.u, 1.25, dd.off).addScaledVector(n, 0.05); return new THREE.Matrix4().multiplyMatrices(dd.m, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), dd.ry), V(1, 1, 1))); });
  inst(new THREE.BoxGeometry(1.35, 2.5, 0.1), doorMat, doorMats, 'doors');
  if (archWins.length) {
    const archGlass = new THREE.MeshStandardMaterial({ color: 0x181e24, roughness: 0.1, emissive: 0xffc47a, emissiveIntensity: 0, side: THREE.DoubleSide });
    for (const a of archWins) { const shp = archPath(new THREE.Shape(), 0, 0, a.w, a.h); const g = new THREE.ShapeGeometry(shp, 8); g.translate(0, -a.h / 2, 0); const mesh = new THREE.Mesh(g, archGlass); mesh.applyMatrix4(a.m); mesh.translateZ(0.06); church.add(mesh);
      const f = new THREE.Shape(); archPath(f, 0, 0, a.w + 0.5, a.h + 0.25); f.holes.push(archPath(new THREE.Path(), 0, 0, a.w, a.h)); const fg = new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: false, curveSegments: 6 }); fg.translate(0, -a.h / 2, 0); const fm = new THREE.Mesh(fg, sillMat); fm.applyMatrix4(a.m); church.add(fm); }
    root.userData.archGlass = archGlass;
  }

  // ---------- ground: far field (grass), town yards (earth), street surfaces with edge wear, cobbled square ----------
  const gg = new THREE.PlaneGeometry(groundSize, groundSize); gg.rotateX(-Math.PI / 2); planarUV(gg, 3.0, ['x', 'z']);
  const ground = new THREE.Mesh(gg, mGrass); ground.receiveShadow = true; ground.name = 'ground_grass'; ground.position.y = -0.04; root.add(ground);
  const yg = new THREE.PlaneGeometry(2 * (extent + 30), extent + 30 + zS + 30); yg.rotateX(-Math.PI / 2); planarUV(yg, 2.0, ['x', 'z']); yg.translate(0, 0, (zS + 30 - extent - 30) / 2);
  const yard = new THREE.Mesh(yg, mYard); yard.receiveShadow = true; yard.name = 'town_yards'; yard.position.y = -0.025; root.add(yard);
  const roadBatch = new MeshBatch(1.0); const sqBatch = new MeshBatch(1.6);
  const quadY = (b, r, y) => b.quad(V(r.x0, y, r.z1), V(r.x1, y, r.z1), V(r.x1, y, r.z0), V(r.x0, y, r.z0), 0xffffff);
  quadY(sqBatch, SQ, 0.03); for (const s of streets) quadY(roadBatch, s.r, 0.02);
  const roadMesh = new THREE.Mesh(roadBatch.build(), mStreet); roadMesh.receiveShadow = true; roadMesh.name = 'streets_gravel'; root.add(roadMesh);
  const sqMesh = new THREE.Mesh(sqBatch.build(), mCobble); sqMesh.receiveShadow = true; sqMesh.name = 'square_cobbles'; root.add(sqMesh);
  // edge wear: noisy alpha strips of dirt along the street sides, and a worn rim around the cobbles
  const edgeTex = edgeAlphaTexture(); const mEdge = new THREE.MeshStandardMaterial({ color: 0x7f7459, roughness: 1, transparent: true, alphaMap: edgeTex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const EW = 1.6; const ep = [], eu = [], ei = []; let en = 0;
  const strip = (x0, z0, x1, z1, x2, z2, x3, z3, len) => { ep.push(x0, 0.024, z0, x1, 0.024, z1, x2, 0.024, z2, x3, 0.024, z3); eu.push(0, 0, len / 5, 0, len / 5, 1, 0, 1); ei.push(en, en + 1, en + 2, en, en + 2, en + 3); en += 4; };
  for (const st of streets) { const r = st.r; // v=0 on the road edge, 1 outward; winding faces up (+y)
    if (st.ax === 'z') { const L = r.z1 - r.z0; strip(r.x0, r.z1, r.x0, r.z0, r.x0 - EW, r.z0, r.x0 - EW, r.z1, L); strip(r.x1, r.z0, r.x1, r.z1, r.x1 + EW, r.z1, r.x1 + EW, r.z0, L); }
    else { const L = r.x1 - r.x0; strip(r.x0, r.z0, r.x1, r.z0, r.x1, r.z0 - EW, r.x0, r.z0 - EW, L); strip(r.x1, r.z1, r.x0, r.z1, r.x0, r.z1 + EW, r.x1, r.z1 + EW, L); } }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(eu, 2)); g.setIndex(ei); g.computeVertexNormals();
    const em = new THREE.Mesh(g, mEdge); em.name = 'street_edge_wear'; em.receiveShadow = true; em.renderOrder = 1; root.add(em); }

  // ---------- trees: lining the square and streets (>= 6 m from facades), in back gardens, and a spruce belt on the far fields ----------
  if (withTrees) {
    const tr = []; const rt = mulberry32(seed + 77);
    for (let i = 0; i < 16; i++) { const a = i / 16; const side = Math.floor(a * 4); const t = (a * 4) % 1; const x = side === 0 ? -29 + t * 58 : side === 1 ? 29 : side === 2 ? 29 - t * 58 : -29; const z = side === 0 ? 23 : side === 1 ? 23 - t * 46 : side === 2 ? -23 : -23 + t * 46; if (Math.abs(x) < 8 && z > 18) continue; if (inView(x, z, 8)) tr.push({ x, z, scale: 0.85 + rt() * 0.3, kind: 'deciduous', seed: 5000 + i }); }
    let guard = 0; const target = view ? 90 : 70; while (tr.length < target && guard++ < 6000) {
      const x = (rt() - 0.5) * 2 * (extent - 10), z = -extent + rt() * (zS + extent - 10); const r = rect(x - 3, z - 3, x + 3, z + 3); if (!inView(x, z, 6)) continue;
      if (streets.some((s) => hit(r, s.r, 1)) || hit(r, SQ, 1) || hit(r, CH, 4) || rects.some((h) => hit(r, h, 1.5))) continue;
      tr.push({ x, z, scale: 0.8 + rt() * 0.5, kind: rt() < 0.12 ? 'conifer' : 'deciduous', seed: 9000 + tr.length });
    }
    // (no field belt: at 135 mm any tree nearer than ~300 m on the line of sight would fill the frame; the town's own trees are all >= 190 m from the S06 camera)
    const treeGroup = buildTrees(tr, { seed: seed + 5, leafColor: 0x6f8a3a, leafCardsPerTree: 220 }); treeGroup.name = 'town_trees'; root.add(treeGroup);
  }

  // ---------- night-lighting hook ----------
  root.userData.setNight = (f) => { glassMat.emissiveIntensity = 2.0 * f; if (root.userData.archGlass) root.userData.archGlass.emissiveIntensity = 1.2 * f; };
  const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  let tris = 0; root.traverse((o) => { if (o.isMesh) tris += tri(o.geometry) * (o.isInstancedMesh ? o.count : 1); });
  root.userData.info = { seed, houses: houses.length, storeys_hist: [1.5, 2, 3].map((s) => houses.filter((h) => h.storeys === s).length), windows: winInst.length, triangles: tris, view: view || 'full town', outbuildings: outbuildings.length,
    church: { ...CHURCH, tip_to_facade_ratio: +(CHURCH.tip_height / CHURCH.facade_w).toFixed(2), note: 'ESTIMATED from Wielun_zbombardowaneCentrum.jpg (tip height ~1.9 x facade width); not a survey' }, extent_m: [extent, zS], note: 'Wielun-style, not a survey of the real town', s06: S06 };
  return root;
}
export default buildTown;
