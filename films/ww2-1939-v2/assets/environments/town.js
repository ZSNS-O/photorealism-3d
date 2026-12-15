// Wielun-style small town: 2-3 storey masonry houses (plaster / brick, hipped and gabled tile roofs) around a market
// square, with a twin-tower baroque church. Procedural and seeded: same seed => identical town. Metric, Y up.
// Massing follows the two Wielun photographs in T2 (pale stucco, hipped roofs, church with two slender spires, tree-lined
// square). Exact footprints and the church's dimensions are NOT documented: towers ~35 m is an estimate (T2 report).
// The Thingiverse neo-Gothic church is not used (weak licence, wrong style): everything here is procedural + CC0 textures.
import * as THREE from 'three';
import { createKit, mulberry32, planarUV } from './_common.js';
import { MeshBatch } from './meshbatch.js';
import { buildTrees } from './trees.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PLASTER = [0xe8dfc8, 0xdccfa6, 0xd3cfc2, 0xdfc8b4, 0xcdd3bb, 0xe3d6b8, 0xd8c7a0, 0xe0ddd3];
const STREET_W = 9;

export async function buildTown({ kit = createKit(), seed = 1939, extent = 150, groundSize = 700, withTrees = true, houseScale = 1 } = {}) {
  const rnd = mulberry32(seed); const root = new THREE.Group(); root.name = 'town';

  // ---------- materials: CC0 textures (Poly Haven / ambientCG), constant matte roughness for plaster ----------
  const mPlaster = await kit.pbr('painted_plaster017', { roughness: 0.95, useRoughMap: false, normalScale: 0.9, extra: { vertexColors: true } });
  const mPlasterWorn = await kit.pbr('worn_plaster_wall', { roughness: 0.95, normalScale: 1.0, extra: { vertexColors: true } });
  const mBrick = await kit.pbr('worn_brick_wall', { roughness: 0.9, normalScale: 1.0, extra: { vertexColors: true } });
  const mRoof = await kit.pbr('roof_tiles_14', { roughness: 0.9, normalScale: 1.2, extra: { vertexColors: true } });
  const mSlate = await kit.pbr('roofing_tiles013a', { roughness: 0.85, normalScale: 1.0, color: new THREE.Color(0x9aa0a0), extra: { vertexColors: true } });
  const mRoad = await kit.pbr('gravel_road', { roughness: 1.0, normalScale: 1.0, color: new THREE.Color(0xd8d2c4) });
  const mGrass = await kit.pbr('grass004', { roughness: 1.0, normalScale: 0.8, color: new THREE.Color(0x8d9a68), useRoughMap: false });

  const B = { plaster: new MeshBatch(2.0), worn: new MeshBatch(2.5), brick: new MeshBatch(2.0), roof: new MeshBatch(1.6), slate: new MeshBatch(1.4) };
  const winFrames = [], winGlass = [], mullions = [], doors = [], archWins = [], chimneyBoxes = [];
  const houses = []; const rects = [];

  // ---------- layout ----------
  const rect = (x0, z0, x1, z1) => ({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
  const hit = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
  const hw = STREET_W / 2;
  const SQ = rect(-34, -27, 34, 27); // market square
  const streets = [
    { r: rect(-hw, 27, hw, extent), ax: 'z' }, { r: rect(-22 - hw, -extent, -22 + hw, -27), ax: 'z' }, { r: rect(22 - hw, -extent, 22 + hw, -27), ax: 'z' },
    { r: rect(-75 - hw, -extent + 10, -75 + hw, extent - 10), ax: 'z' }, { r: rect(75 - hw, -extent + 10, 75 + hw, extent - 10), ax: 'z' },
    { r: rect(34, -hw, extent, hw), ax: 'x' }, { r: rect(-extent, -hw, -34, hw), ax: 'x' },
    { r: rect(-extent + 10, -75 - hw, extent - 10, -75 + hw), ax: 'x' }, { r: rect(-extent + 10, 75 - hw, extent - 10, 75 + hw), ax: 'x' }];
  const CH = rect(-11.5, -66, 11.5, -27.5); // church footprint (facade toward +z, into the square)
  const blockers = [SQ, CH];

  const tryPlace = (cx, cz, w, d, rot) => {
    const sw = rot % Math.PI === 0 ? w : d, sd = rot % Math.PI === 0 ? d : w;
    const r = rect(cx - sw / 2, cz - sd / 2, cx + sw / 2, cz + sd / 2);
    for (const s of streets) if (hit(r, s.r, -0.05)) return null;
    for (const b of blockers) if (hit(r, b, -0.05)) return null;
    for (const h of rects) if (hit(r, h, 0.15)) return null;
    return r;
  };
  const lineRow = (p0, dirU, toStreet, depthRange, len, yaw, margin = 0) => {
    // houses along a frontage line: p0 start point on the frontage line, dirU unit vector along it, toStreet unit vector (facade normal)
    let t = margin;
    while (t < len - 6) {
      const w = (7 + rnd() * 6.5) * houseScale, d = 10.5 + rnd() * 4;
      const along = p0.clone().addScaledVector(dirU, t + w / 2); const c = along.clone().addScaledVector(toStreet, -(d / 2 + 0.6));
      const r = tryPlace(c.x, c.z, w, d, yaw);
      if (!r) { t += 3.0; continue; }
      rects.push(r);
      const storeys = rnd() < 0.55 ? 2 : (rnd() < 0.7 ? 3 : 2);
      houses.push({ x: c.x, z: c.z, w, d, rot: yaw, storeys, roof: rnd() < 0.62 ? 'hip' : (rnd() < 0.72 ? 'gable' : 'gableEnd') });
      t += w + (rnd() < 0.15 ? 2.5 : 0.0);
    }
  };
  for (const s of streets) {
    const r = s.r;
    if (s.ax === 'z') {
      const xl = r.x0, xr = r.x1, z0 = r.z0, L = r.z1 - r.z0;
      lineRow(V(xl, 0, z0), V(0, 0, 1), V(1, 0, 0), 0, L, Math.PI / 2); // left side faces +x
      lineRow(V(xr, 0, z0), V(0, 0, 1), V(-1, 0, 0), 0, L, -Math.PI / 2);
    } else {
      const zt = r.z0, zb = r.z1, x0 = r.x0, L = r.x1 - r.x0;
      lineRow(V(x0, 0, zt), V(1, 0, 0), V(0, 0, 1), 0, L, 0);
      lineRow(V(x0, 0, zb), V(1, 0, 0), V(0, 0, -1), 0, L, Math.PI);
    }
  }
  // houses facing the market square
  lineRow(V(-34, 0, 27), V(1, 0, 0), V(0, 0, -1), 0, 68, Math.PI); // south side
  lineRow(V(-34, 0, -27), V(1, 0, 0), V(0, 0, 1), 0, 68, 0); // north side (church blocks the centre)
  lineRow(V(-34, 0, -27), V(0, 0, 1), V(1, 0, 0), 0, 54, Math.PI / 2); // west side
  lineRow(V(34, 0, -27), V(0, 0, 1), V(-1, 0, 0), 0, 54, -Math.PI / 2);

  // ---------- house construction ----------
  const M = new THREE.Matrix4(), Mr = new THREE.Matrix4();
  const mat = (x, z, rot, ry = 0) => new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rot + ry), V(1, 1, 1));

  function addRoof(Bt, Bw, m, w, d, y0, kind, color, pitch = 38, wallColor) {
    // ridge along local x of frame m; footprint w (along ridge) x d (across)
    const tan = Math.tan(pitch * Math.PI / 180); const ov = 0.45, rake = 0.3;
    const P = (x, y, z) => V(x, y, z).applyMatrix4(m);
    const hd = d / 2 + ov, ye = y0 - ov * tan * 0.6;
    if (kind === 'hip') {
      const hwr = w / 2 + ov; const yr = ye + Math.min(hwr, hd) * tan; const Lr = Math.max(0, hwr - hd);
      Bt.quad(P(-hwr, ye, hd), P(hwr, ye, hd), P(Lr, yr, 0), P(-Lr, yr, 0), color);
      Bt.quad(P(hwr, ye, -hd), P(-hwr, ye, -hd), P(-Lr, yr, 0), P(Lr, yr, 0), color);
      Bt.tri(P(hwr, ye, hd), P(hwr, ye, -hd), P(Lr, yr, 0), color);
      Bt.tri(P(-hwr, ye, -hd), P(-hwr, ye, hd), P(-Lr, yr, 0), color);
      return { ridgeY: yr, ridgeHalf: Lr };
    }
    const X = w / 2 + rake; const yr = ye + hd * tan;
    Bt.quad(P(-X, ye, hd), P(X, ye, hd), P(X, yr, 0), P(-X, yr, 0), color);
    Bt.quad(P(X, ye, -hd), P(-X, ye, -hd), P(-X, yr, 0), P(X, yr, 0), color);
    const gy = y0 + (d / 2) * tan; // gable triangle apex on the wall plane
    Bw.tri(P(w / 2, y0, d / 2), P(w / 2, y0, -d / 2), P(w / 2, gy, 0), wallColor);
    Bw.tri(P(-w / 2, y0, -d / 2), P(-w / 2, y0, d / 2), P(-w / 2, gy, 0), wallColor);
    return { ridgeY: yr, ridgeHalf: w / 2 };
  }

  const addWindow = (m, lx, ly, lz, ny, scale = 1) => { // place a window on a wall; (lx,ly,lz) local wall point, ny = yaw relative to frame
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ny);
    const base = new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().compose(V(lx, ly, lz), q, V(scale, scale, scale)));
    winFrames.push(base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.04)));
    winGlass.push(base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.11)));
    mullions.push(base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.125)));
  };

  houses.forEach((h, idx) => {
    const hr = mulberry32(seed * 31 + idx * 977); const m = mat(h.x, h.z, h.rot);
    const st = h.storeys; const H = 3.9 + (st - 1) * 3.25; const useBrick = hr() < 0.18; const wallB = useBrick ? B.brick : (hr() < 0.25 ? B.worn : B.plaster);
    const wc = useBrick ? new THREE.Color().setHSL(0.05 + hr() * 0.02, 0.2, 0.55 + hr() * 0.12) : new THREE.Color(PLASTER[Math.floor(hr() * PLASTER.length)]).multiplyScalar(0.85 + hr() * 0.18);
    const P = (x, y, z) => V(x, y, z).applyMatrix4(m); const w = h.w, d = h.d;
    wallB.quad(P(-w / 2, 0, d / 2), P(w / 2, 0, d / 2), P(w / 2, H, d / 2), P(-w / 2, H, d / 2), wc);
    wallB.quad(P(w / 2, 0, -d / 2), P(-w / 2, 0, -d / 2), P(-w / 2, H, -d / 2), P(w / 2, H, -d / 2), wc);
    wallB.quad(P(w / 2, 0, d / 2), P(w / 2, 0, -d / 2), P(w / 2, H, -d / 2), P(w / 2, H, d / 2), wc);
    wallB.quad(P(-w / 2, 0, -d / 2), P(-w / 2, 0, d / 2), P(-w / 2, H, d / 2), P(-w / 2, H, -d / 2), wc);
    // plinth and cornice bands
    const trim = new THREE.Color(0xe9e4d6).multiplyScalar(0.9 + hr() * 0.1), plinth = wc.clone().multiplyScalar(0.62);
    B.plaster.box(-w / 2 - 0.05, 0, -d / 2 - 0.05, w / 2 + 0.05, 0.85, d / 2 + 0.05, m, plinth, 2.0);
    B.plaster.box(-w / 2 - 0.14, H - 0.38, -d / 2 - 0.14, w / 2 + 0.14, H, d / 2 + 0.14, m, trim, 2.0);
    if (st > 2) B.plaster.box(-w / 2 - 0.06, 3.9 + 3.25 - 0.14, -d / 2 - 0.06, w / 2 + 0.06, 3.9 + 3.25 + 0.14, d / 2 + 0.06, m, trim, 2.0);
    // roof
    const roofCol = new THREE.Color(0xffffff).multiplyScalar(0.7 + hr() * 0.35); roofCol.offsetHSL((hr() - 0.5) * 0.02, 0, 0);
    let info; const RB = hr() < 0.3 ? B.slate : B.roof; if (RB === B.slate) roofCol.multiplyScalar(0.9);
    if (h.roof === 'gableEnd') info = addRoof(RB, wallB, new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(Math.PI / 2)), d, w, H, 'gable', roofCol, 40, wc);
    else if (h.roof === 'gable' || w < d * 0.9) info = addRoof(RB, wallB, m, w, d, H, h.roof === 'gable' ? 'gable' : 'hip', roofCol, 38, wc);
    else info = addRoof(RB, wallB, m, w, d, H, 'hip', roofCol, 38, wc);
    // gableEnd: the roof ridge runs along local z, so the 'gable' triangles land on the front/back walls (already handled by the rotated frame)
    // chimney
    if (hr() < 0.75) { const cx = (hr() - 0.5) * Math.max(1, info.ridgeHalf * 1.2), cz = (hr() - 0.5) * 1.2; const cm = new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(h.roof === 'gableEnd' ? Math.PI / 2 : 0)); B.brick.box(cx - 0.4, info.ridgeY - 1.2, cz - 0.4, cx + 0.4, info.ridgeY + 0.9, cz + 0.4, cm, new THREE.Color(0x8c6a58).multiplyScalar(0.8 + hr() * 0.3), 1.5); }
    // windows: per wall, per storey
    const doorSlot = Math.floor(hr() * 3);
    const walls = [{ len: w, off: d / 2, yaw: 0, front: true, axis: 'x' }, { len: w, off: -d / 2, yaw: Math.PI, axis: 'x' }, { len: d, off: w / 2, yaw: Math.PI / 2, axis: 'z' }, { len: d, off: -w / 2, yaw: -Math.PI / 2, axis: 'z' }];
    for (const wl of walls) {
      const nw = Math.max(1, Math.floor((wl.len - 1.2) / 2.75)); const step = wl.len / nw;
      for (let k = 0; k < nw; k++) {
        const u = -wl.len / 2 + step * (k + 0.5);
        for (let s = 0; s < st; s++) {
          const yc = (s === 0 ? 2.25 : 3.9 + (s - 1) * 3.25 + 1.85);
          if (wl.front && s === 0 && k === (doorSlot % nw)) { doors.push({ m, u, off: wl.off, ry: wl.yaw }); continue; }
          if (!wl.front && hr() < 0.3) continue; // fewer windows on side/back walls
          const lx = wl.axis === 'x' ? u : wl.off, lz = wl.axis === 'x' ? wl.off : u;
          addWindow(m, lx, yc, lz, wl.yaw);
        }
      }
    }
    h.H = H;
  });

  // ---------- church (twin tower baroque; procedural) ----------
  const church = new THREE.Group(); church.name = 'church_twin_tower';
  {
    const cm = mat(0, -27.5, 0); const P = (x, y, z) => V(x, y, z).applyMatrix4(cm);
    const pl = new THREE.Color(0xe4dcc6), tr = new THREE.Color(0xf0ebdd), dk = new THREE.Color(0xb7ae98);
    const Wf = 21, towerW = 6.6, towerH = 17.5, naveW = 15, naveL = 34, naveH = 12.0, fz = 0; // facade at z=0 local, body toward -z
    const box = (x0, y0, z0, x1, y1, z1, col = pl, b = B.plaster) => b.box(x0, y0, z0, x1, y1, z1, cm, col, 2.0);
    // towers + central facade block
    for (const sx of [-1, 1]) {
      const cx = sx * (Wf / 2 - towerW / 2);
      box(cx - towerW / 2, 0, -towerW - 0.5, cx + towerW / 2, towerH, 0, pl);
      box(cx - towerW / 2 - 0.2, 0.0, -towerW / 2 - 0.2, cx + towerW / 2 + 0.2, 1.2, 0.2, dk); // plinth
      for (const yy of [6.0, 12.0]) box(cx - towerW / 2 - 0.22, yy, -towerW - 0.7, cx + towerW / 2 + 0.22, yy + 0.35, 0.22, tr); // string courses
      box(cx - towerW / 2 - 0.32, towerH - 0.45, -towerW - 0.8, cx + towerW / 2 + 0.32, towerH + 0.35, 0.32, tr); // main cornice
      // belfry stage (above cornice) with arched openings
      const bh = 3.0; box(cx - towerW / 2 + 0.5, towerH + 0.35, -towerW + 0.0, cx + towerW / 2 - 0.5, towerH + 0.35 + bh, -0.5, pl);
      box(cx - towerW / 2 + 0.3, towerH + 0.35 + bh, -towerW - 0.2, cx + towerW / 2 - 0.3, towerH + 0.7 + bh, -0.3, tr);
      // octagonal drum + spire (slate), finial ball + cross
      const g1 = new THREE.CylinderGeometry(1.9, 2.3, 2.4, 8); g1.translate(0, 0, 0); const dm = new THREE.Mesh(g1, new THREE.MeshStandardMaterial({ color: 0xcfc7b3, roughness: 0.9 }));
      dm.position.copy(V(cx, towerH + 0.7 + bh + 1.2, -towerW / 2 - 0.25).applyMatrix4(cm)); dm.castShadow = true; church.add(dm);
      const sg = new THREE.ConeGeometry(2.25, 9.0, 8, 1, false); planarUV(sg, 1.4, ['x', 'y']);
      const sp = new THREE.Mesh(sg, mSlate); sp.position.copy(V(cx, towerH + 0.7 + bh + 2.4 + 4.5, -towerW / 2 - 0.25).applyMatrix4(cm)); sp.castShadow = true; church.add(sp);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5, metalness: 0.6 })); cross.position.copy(V(cx, towerH + 0.7 + bh + 2.4 + 9.0 + 0.7, -towerW / 2 - 0.25).applyMatrix4(cm)); church.add(cross);
      const cb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), cross.material); cb.position.copy(cross.position).add(V(0, 0.3, 0)); church.add(cb);
      // arched belfry openings on the four sides (dark)
      for (const [ox, oz, ry] of [[0, 0.02, 0], [0, -towerW - 0.02 + 0.0, Math.PI], [-towerW / 2 + 0.52, -towerW / 2, -Math.PI / 2], [towerW / 2 - 0.52, -towerW / 2, Math.PI / 2]]) {
        const q = new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().compose(V(cx + ox, towerH + 0.35 + bh / 2 - 0.3, oz + (ry === 0 ? -0.5 : 0)), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1))); archWins.push({ m: q, w: 1.3, h: 2.6 });
      }
      // tall arched windows on the tower faces
      for (const yy of [8.8, 14.4]) archWins.push({ m: new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().makeTranslation(cx, yy, 0.12)), w: 1.1, h: 2.2 });
    }
    // central facade block + curved pediment (stepped), cornice, portal
    const cw = Wf - 2 * towerW;
    box(-cw / 2, 0, -6, cw / 2, 14.2, 0, pl);
    box(-cw / 2 - 0.2, 13.4, -6.2, cw / 2 + 0.2, 14.4, 0.3, tr);
    for (let k = 0; k < 6; k++) { const t = k / 5; box(-(cw / 2 - 0.6 - t * 2.6), 14.4 + k * 0.8, -5, (cw / 2 - 0.6 - t * 2.6), 15.2 + k * 0.8, -0.2, pl); }
    for (const sx of [-1, 1]) box(sx * (cw / 2 - 0.55) - 0.45, 1.2, -0.1, sx * (cw / 2 - 0.55) + 0.45, 13.0, 0.35, tr); // pilasters
    box(-1.6, 0, -0.1, 1.6, 0.4, 1.0, dk); // steps
    archWins.push({ m: new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().makeTranslation(0, 3.4, 0.14)), w: 2.4, h: 4.6, door: true });
    archWins.push({ m: new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().makeTranslation(0, 8.6, 0.14)), w: 2.0, h: 3.4 });
    // nave + roof + apse
    const nz0 = -6;
    box(-naveW / 2, 0, nz0 - naveL, naveW / 2, naveH, nz0, pl);
    box(-naveW / 2 - 0.2, naveH - 0.5, nz0 - naveL, naveW / 2 + 0.2, naveH + 0.15, nz0, tr);
    const rm = new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().compose(V(0, 0, nz0 - naveL / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
    addRoof(B.slate, B.plaster, rm, naveL, naveW, naveH, 'gable', 0xb8bcbc, 42, pl);
    for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) { const z = nz0 - 3.2 - k * 5.4; archWins.push({ m: new THREE.Matrix4().multiplyMatrices(cm, new THREE.Matrix4().compose(V(sx * naveW / 2, 6.4, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), sx * Math.PI / 2), V(1, 1, 1))), w: 1.4, h: 4.0 }); }
    // apse: half-octagon prism
    const apse = new THREE.CylinderGeometry(naveW / 2 - 1.4, naveW / 2 - 1.4, 8.8, 8, 1, false, -Math.PI / 2 - 0.0, Math.PI); planarUV(apse, 2.0, ['x', 'y']);
    const am = new THREE.Mesh(apse, mPlaster.clone()); am.material.vertexColors = false; am.material.color = pl.clone(); am.position.copy(V(0, 4.4, nz0 - naveL).applyMatrix4(cm)); am.castShadow = true; church.add(am);
    const ar = new THREE.ConeGeometry(naveW / 2 - 1.0, 4.4, 8, 1, false, -Math.PI / 2, Math.PI); planarUV(ar, 1.4, ['x', 'y']);
    const arm = new THREE.Mesh(ar, mSlate); arm.position.copy(V(0, 8.8 + 2.2, nz0 - naveL).applyMatrix4(cm)); arm.castShadow = true; church.add(arm);
  }
  root.add(church);

  // ---------- assemble merged meshes ----------
  const mk = (batch, material, name) => { if (!batch.n) return; const g = batch.build(); const mesh = new THREE.Mesh(g, material); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); return mesh; };
  mk(B.plaster, mPlaster, 'walls_plaster'); mk(B.worn, mPlasterWorn, 'walls_worn_plaster'); mk(B.brick, mBrick, 'walls_brick'); mk(B.roof, mRoof, 'roofs_tile'); mk(B.slate, mSlate, 'roofs_slate');
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1d242b, roughness: 0.06, metalness: 0.0, emissive: 0xffc47a, emissiveIntensity: 0 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xece7da, roughness: 0.65 });
  const inst = (geo, material, mats, name, shadow = false) => { const im = new THREE.InstancedMesh(geo, material, mats.length); mats.forEach((mm, i) => im.setMatrixAt(i, mm)); im.instanceMatrix.needsUpdate = true; im.castShadow = shadow; im.receiveShadow = true; im.name = name; root.add(im); return im; };
  inst(new THREE.BoxGeometry(1.42, 1.85, 0.12), frameMat, winFrames, 'window_frames');
  inst(new THREE.PlaneGeometry(1.14, 1.58), glassMat, winGlass, 'window_glass');
  const mulA = new THREE.BoxGeometry(0.05, 1.58, 0.04), mulB = new THREE.BoxGeometry(1.14, 0.05, 0.04);
  inst(mulA, frameMat, mullions, 'window_mullions_v'); inst(mulB, frameMat, mullions.map((mm) => mm.clone()), 'window_mullions_h');
  // doors
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.7 });
  const doorMats = doors.map((dd) => new THREE.Matrix4().multiplyMatrices(dd.m, new THREE.Matrix4().compose(V(dd.u, 1.25, dd.off + 0.06), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), dd.ry), V(1, 1, 1))));
  doors.forEach((dd, i) => { const lx = dd.u, lz = dd.off; const n = V(Math.sin(dd.ry), 0, Math.cos(dd.ry)); const p = V(lx, 1.25, lz).addScaledVector(n, 0.06); doorMats[i] = new THREE.Matrix4().multiplyMatrices(dd.m, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), dd.ry), V(1, 1, 1))); });
  inst(new THREE.BoxGeometry(1.35, 2.5, 0.12), doorMat, doorMats, 'doors');
  // arched church windows: dark glass
  if (archWins.length) {
    const archGlass = new THREE.MeshStandardMaterial({ color: 0x181e24, roughness: 0.1, emissive: 0xffc47a, emissiveIntensity: 0, side: THREE.DoubleSide });
    for (const a of archWins) {
      const shp = new THREE.Shape(); const hw2 = a.w / 2, hh = a.h - hw2; shp.moveTo(-hw2, 0); shp.lineTo(hw2, 0); shp.lineTo(hw2, hh); shp.absarc(0, hh, hw2, 0, Math.PI, false); shp.lineTo(-hw2, 0);
      const g = new THREE.ShapeGeometry(shp, 8); g.translate(0, -a.h / 2, 0); const mesh = new THREE.Mesh(g, a.door ? new THREE.MeshStandardMaterial({ color: 0x3b2b1f, roughness: 0.7 }) : archGlass); mesh.applyMatrix4(a.m); mesh.translateZ(0.06); church.add(mesh);
    }
    root.userData.archGlass = archGlass;
  }

  // ---------- ground: grass field, gravel streets and the market square ----------
  const gg = new THREE.PlaneGeometry(groundSize, groundSize); gg.rotateX(-Math.PI / 2); planarUV(gg, 2.5, ['x', 'z']);
  const ground = new THREE.Mesh(gg, mGrass); ground.receiveShadow = true; ground.name = 'ground_grass'; ground.position.y = -0.02; root.add(ground);
  const roadBatch = new MeshBatch(2.0);
  const road = (r, y) => roadBatch.quad(V(r.x0, y, r.z1), V(r.x1, y, r.z1), V(r.x1, y, r.z0), V(r.x0, y, r.z0), 0xffffff);
  road(SQ, 0.03); for (const s of streets) road(s.r, 0.02);
  const roadMesh = new THREE.Mesh(roadBatch.build(), mRoad); roadMesh.receiveShadow = true; roadMesh.name = 'streets_and_square'; root.add(roadMesh);

  // ---------- trees: lining the square and streets, in back gardens ----------
  if (withTrees) {
    const tr = []; const rt = mulberry32(seed + 77);
    for (let i = 0; i < 14; i++) { const a = i / 14; const side = Math.floor(a * 4); const t = (a * 4) % 1; const x = side === 0 ? -29 + t * 58 : side === 1 ? 29 : side === 2 ? 29 - t * 58 : -29; const z = side === 0 ? 23 : side === 1 ? 23 - t * 46 : side === 2 ? -23 : -23 + t * 46; if (Math.abs(x) < 8 && z > 18) continue; tr.push({ x, z, scale: 0.85 + rt() * 0.3, kind: 'deciduous', seed: 5000 + i }); }
    let guard = 0; while (tr.length < 62 && guard++ < 4000) {
      const x = (rt() - 0.5) * 2 * (extent - 10), z = (rt() - 0.5) * 2 * (extent - 10); const r = rect(x - 3, z - 3, x + 3, z + 3);
      if (streets.some((s) => hit(r, s.r, 1)) || hit(r, SQ, 1) || hit(r, CH, 4) || rects.some((h) => hit(r, h, 1.5))) continue;
      tr.push({ x, z, scale: 0.8 + rt() * 0.5, kind: rt() < 0.12 ? 'conifer' : 'deciduous', seed: 9000 + tr.length });
    }
    const treeGroup = buildTrees(tr, { seed: seed + 5, leafColor: 0x58702f, leafCardsPerTree: 380 }); treeGroup.name = 'town_trees'; root.add(treeGroup);
  }

  // ---------- night-lighting hook ----------
  root.userData.setNight = (f) => { glassMat.emissiveIntensity = 2.0 * f; if (root.userData.archGlass) root.userData.archGlass.emissiveIntensity = 1.2 * f; };
  const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  let tris = 0; root.traverse((o) => { if (o.isMesh) tris += tri(o.geometry) * (o.isInstancedMesh ? o.count : 1); });
  root.userData.info = { seed, houses: houses.length, storeys_hist: [2, 3].map((s) => houses.filter((h) => h.storeys === s).length), windows: winGlass.length, triangles: tris,
    church: 'procedural twin-tower baroque, tower cornice 17.5 m, cross tip ~34 m (ESTIMATED from the T2 note: towers about 35 m, not documented)', extent_m: extent, note: 'Wielun-style, not a survey of the real town' };
  return root;
}
export default buildTown;
