// SMS Schleswig-Holstein (1939 configuration) PROCEDURAL builder, ES module, Three.js r170.
// Everything here is generated in code from dimensions and from the study photographs (Westerplatte, Sept. 1939); no third-party mesh is
// used (the catalog Deutschland-class hull is deliberately NOT used).  Surface character comes from CC0 textures only
// (ambientCG PaintedMetal014 roughness/normal, Rust009 colour, Planks023A for the deck).
//
// Dimensions: length 127.6 m (overall, en.wikipedia), beam 22.2 m (at the waterline), draught 8.21 m, flush deck with sheer, ram bow.
// Frame: metric, bow along +X, +Y up, +Z starboard, waterline at y = 0 (keel at y = -8.21).
// userData: muzzles (4 x 28 cm, world coordinates, Vector3[]), muzzlesFwd/muzzlesAft, funnels (2 funnel top-centre positions),
//           funnelBases, turretFwd/turretAft (Groups, yaw about local Y), aimTurrets(), masts, dims, tris.
import * as C from './common.js';

const L = 127.6, HB = 11.1, D = 8.21;
// repair round 1: funnel top 24.0 m (was 20.2; photo-implied 22.5-25.8 m, mean 24.1) and funnel radius 1.5-1.75 m x 1.2 long axis (was 2.3-2.75; photo bands: apparent width 2.1-5.1 m in the firing photo, 1.2-2.5 m for the only pale column in the astern photo):
// measured against the two Westerplatte photos, see data/battleship-photo-measure.json and evidence.md
const FUNNEL_TOP = 24.0;
const PAINT = '/textures/ambientcg/PaintedMetal014/extracted/PaintedMetal014_2K-JPG_';
const RUST = '/textures/ambientcg/Rust009/extracted/Rust009_1K-JPG_';
const PLANK = '/textures/ambientcg/Planks023A/extracted/Planks023A_1K-JPG_';

// ---------------------------------------------------------------- hull loft
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const deckY = (t) => (t > 0.55 ? 5.7 + 2.3 * ((t - 0.55) / 0.45) ** 2 : 5.7 + 0.5 * ((0.55 - t) / 0.55) ** 2);   // sheer: low waist, higher bow
const dY = (x) => deckY((x + L / 2) / L);
// plan form 0..1 (waterline full beam): elliptical counter stern, long parallel body, fine ram bow
const planForm = (t) => {
  if (t < 0.20) return Math.sqrt(Math.max(0, 1 - ((0.20 - t) / 0.20) ** 2));
  if (t > 0.76) return Math.max(0, 1 - ((t - 0.76) / 0.24) ** 1.7);
  return 1;
};
const bowRake = (y) => (y > -1.5 ? 0.42 * (y + 1.5) : 0.85 * Math.pow(-1.5 - y, 1.35));        // ram tip at y = -1.5, stem rakes back above, forefoot cuts back below
const sternRake = (y) => (y > 0 ? 0.0 : 2.4 + 0.7 * Math.pow(-y, 1.45));                             // counter stern overhangs above the water
const secH = (y, t) => {                                                                              // section half-breadth factor
  if (y >= 0) return 1 - 0.014 * y + 0.02 * y * sstep(0.7, 1, t);                                   // slight tumblehome amidships, flare forward
  return Math.pow(Math.max(0, 1 - Math.pow(-y / D, 2.7)), 1 / 2.7);                                  // round bilge
};
const stationX = (t, y) => { const xs = -L / 2 + sternRake(y), xb = L / 2 - bowRake(y); return xs + t * (xb - xs); };
const halfW = (t, y) => HB * planForm(t) * secH(y, t);
const hwAtX = (x, y) => { // half breadth at world x (search t)
  let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (stationX(m, y) < x) lo = m; else hi = m; }
  return halfW((lo + hi) / 2, y);
};

function buildHull(THREE) {
  const NT = 110, ts = []; for (let i = 0; i <= NT; i++) ts.push(0.5 - 0.5 * Math.cos(Math.PI * i / NT));
  const levels = (t) => [deckY(t), 3.2, 1.6, 0.5, -0.5, -1.5, -2.5, -4, -6, -7.4, -D];
  const NJ = levels(0).length, ring = NJ * 2 - 1, pos = [], idx = [];
  for (const t of ts) {
    const ys = levels(t);
    for (let j = 0; j < NJ; j++) pos.push(stationX(t, ys[j]), ys[j], -halfW(t, ys[j]));                // port: deck -> keel
    for (let j = NJ - 2; j >= 0; j--) pos.push(stationX(t, ys[j]), ys[j], +halfW(t, ys[j]));           // starboard: keel -> deck
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < ring - 1; j++) { const a = i * ring + j, b = (i + 1) * ring + j, c = (i + 1) * ring + j + 1, d = i * ring + j + 1; idx.push(a, b, c, a, c, d); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  // verify orientation: mid-hull port side, 2nd level normal must point to -Z
  const mid = Math.floor(NT / 2) * ring + 2, nz = g.attributes.normal.getZ(mid);
  if (nz > 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
  // deck
  const NZ = 9, dpos = [], didx = [];
  for (const t of ts) {
    const y = deckY(t), hw = Math.max(halfW(t, y) - 0.12, 0.0);
    for (let k = 0; k < NZ; k++) { const u = k / (NZ - 1) * 2 - 1; dpos.push(stationX(t, y), y + 0.14 * (1 - u * u) * Math.min(1, hw / 3), u * hw); }
  }
  for (let i = 0; i < NT; i++) for (let k = 0; k < NZ - 1; k++) { const a = i * NZ + k, b = (i + 1) * NZ + k, c = (i + 1) * NZ + k + 1, d = i * NZ + k + 1; didx.push(a, b, c, a, c, d); }
  let dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dpos, 3)); dg.setIndex(didx); dg.computeVertexNormals();
  if (dg.attributes.normal.getY(Math.floor(NT / 2) * NZ + 4) < 0) { const ix = dg.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } dg.computeVertexNormals(); }
  return { hull: g, deck: dg };
}

// ---------------------------------------------------------------- merging helpers
function Batcher(THREE) {
  const list = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
  const add = (geom, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    let g = geom.index ? geom.toNonIndexed() : geom.clone(); g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
    e.set(rx, ry, rz, 'YXZ'); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(m4); list.push(g);
  };
  const box = (w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) => add(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  const cyl = (rt, rb, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 20, sx = 1, sz = 1) => add(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, rx, ry, rz, sx, 1, sz);
  const build = () => { const g = C.BufferGeometryUtils.mergeGeometries(list, false); g.computeVertexNormals(); list.length = 0; return g; };
  const norm = () => { const g = C.BufferGeometryUtils.mergeGeometries(list, false); const out = C.BufferGeometryUtils.toCreasedNormals(g, THREE.MathUtils.degToRad(40)); list.length = 0; return out; };
  return { add, box, cyl, build, norm, list };
}

// ---------------------------------------------------------------- shading
const DECL = 'uniform sampler2D tRust; uniform sampler2D tPlank; uniform vec3 cPaint; uniform float uRust; uniform float uBoot; uniform float uSoot; uniform float uSeam; uniform float uDeck; uniform float uSootY;';
const ALBEDO = /* glsl */`
  float lum = dot(triC(tPlank, p, w, 0.5).rgb, vec3(0.30,0.59,0.11));
  vec3 paint = cPaint * (0.90 + 0.20*vnoise(p*0.45) + 0.06*vnoise(p*2.7));
  if (uDeck > 0.5) paint = cPaint * (0.80 + 0.45*lum) * (0.88 + 0.24*vnoise(p*0.3));                      // steel / linoleum-grey deck read from the CC0 planks colour map
  // plate seams (butt every 9 m, strakes every 1.7 m)
  if (uSeam > 0.5) { float lx = abs(fract(p.x/9.0 + 0.5) - 0.5)*9.0, ly = abs(fract(p.y/1.7 + 0.5) - 0.5)*1.7; float ln = min(lx, ly);
    paint *= 1.0 - 0.10*(1.0 - smoothstep(0.015, 0.05, ln)); }
  // rust bleed, vertical streaks, worse low down and on vertical faces
  float stk = fbm3(vec3(p.x*0.95, p.y*0.085, p.z*0.95) + vec3(4.0, 1.0, 2.0));
  float rm = smoothstep(0.60, 0.80, stk) * uRust * (0.35 + 0.65*(1.0 - abs(n.y)));
  vec3 rustC = triC(tRust, p, w, 0.30).rgb * vec3(0.85, 0.55, 0.38);
  paint = mix(paint, rustC, rm);
  float chip = smoothstep(0.88, 0.97, gRoughTex) * (1.0 - abs(n.y)*0.5);
  paint = mix(paint, vec3(0.10, 0.09, 0.085), chip*0.35);
  // boot topping and anti-fouling (hull only)
  if (uBoot > 0.5) {
    float wl = 0.95 + 0.07*sin(p.x*0.55) + 0.06*fbm3(vec3(p.x*0.8, 0.0, p.z*0.8));
    float boot = smoothstep(wl, wl - 0.12, p.y);
    float anti = smoothstep(-0.45, -0.75, p.y);
    paint = mix(paint, vec3(0.035, 0.036, 0.04), boot);
    paint = mix(paint, vec3(0.20, 0.055, 0.04), anti);
  }
  // funnel soot cap
  if (uSoot > 0.0) { float sootH = smoothstep(uSootY - 2.0, uSootY - 0.15, p.y) * uSoot; paint = mix(paint, vec3(0.025, 0.025, 0.027), sootH); }
  gRoughAdd = rm*0.25 + (uDeck > 0.5 ? 0.12 : 0.0); gMetal = chip*0.25;
  return paint;`;

// ---------------------------------------------------------------- builder
export async function makeBattleship(THREE, opts = {}) {
  const base = opts.assetBase ?? C.DEFAULT_ASSET_BASE;
  const [rough, normal, rustC, plankC] = await Promise.all([
    C.loadTexture(THREE, base + PAINT + 'Roughness.jpg'), C.loadTexture(THREE, base + PAINT + 'NormalGL.jpg'),
    C.loadTexture(THREE, base + RUST + 'Color.jpg', { srgb: true }), C.loadTexture(THREE, base + PLANK + 'Color.jpg', { srgb: true })]);
  const mkMat = (key, col, o = {}) => C.triplanarMaterial(THREE, {
    key, rough, normal, scale: o.scale ?? 2.5, roughRange: o.roughRange ?? [0.52, 0.80], normalStrength: o.nk ?? 0.12, metalness: o.metal ?? 0, albedoGLSL: ALBEDO, uniformsGLSL: DECL,
    uniforms: { tRust: { value: rustC }, tPlank: { value: plankC }, cPaint: { value: new THREE.Color(col) }, uRust: { value: o.rust ?? 0.35 }, uBoot: { value: o.boot ?? 0 }, uSoot: { value: o.soot ?? 0 }, uSeam: { value: o.seam ?? 0 }, uDeck: { value: o.deck ?? 0 }, uSootY: { value: o.sootY ?? 20 } } });
  const PALE = 0x7b8287;                                   // pale grey (study-photo tone; no colour photo exists, see evidence.md)
  const hullMat = mkMat('bb-hull', PALE, { boot: 1, seam: 1, rust: 0.35 });
  const deckMat = mkMat('bb-deck', 0x7e796c, { deck: 1, rust: 0.15, scale: 3 });
  const superMat = mkMat('bb-super', PALE, { seam: 1, rust: 0.18 });
  const funnelMat = mkMat('bb-funnel', 0x858c91, { soot: 1, sootY: FUNNEL_TOP, rust: 0.2, seam: 1 });
  const gunMat = mkMat('bb-gun', 0x4e555a, { metal: 0.5, rust: 0.12, roughRange: [0.38, 0.65] });
  const darkMat = mkMat('bb-dark', 0x202428, { rust: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d1215, roughness: 0.25, metalness: 0.2 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x40464a, roughness: 0.7, metalness: 0.2 });

  const root = new THREE.Group(); root.name = 'schleswig_holstein';
  const { hull, deck } = buildHull(THREE);
  const hullMesh = new THREE.Mesh(hull, hullMat); hullMesh.name = 'hull'; root.add(hullMesh);
  const deckMesh = new THREE.Mesh(deck, deckMat); deckMesh.name = 'deck'; root.add(deckMesh);

  const S = Batcher(THREE), F = Batcher(THREE), K = Batcher(THREE), G = Batcher(THREE), R = Batcher(THREE);   // super, funnels, dark, glass, rails
  const rnd = C.rng(1939);

  // ---- casemates: 5 x 15 cm per side (10 x 15 cm in the 1939 configuration)
  const caseX = [28, 15.5, 2.5, -10.5, -23.5];
  for (const sgn of [-1, 1]) for (const cx of caseX) {
    const yc = 3.7, hw = hwAtX(cx, yc), hwb = hwAtX(cx, 1.9);
    S.box(4.6, 2.5, 1.6, cx, yc, sgn * (hw - 0.25 + 0.55), 0, 0, 0);                                  // sponson box, outboard face about 0.9 m proud of the hull
    S.box(5.0, 0.3, 1.9, cx, yc + 1.4, sgn * (hw + 0.4), 0, 0, 0);                                   // roof lip
    const zf = sgn * (hw + 1.36);
    K.cyl(0.62, 0.62, 0.30, cx, yc + 0.1, zf, Math.PI / 2, 0, 0, 20);                                  // port ring
    K.cyl(0.08, 0.08, 1.5, cx, yc + 0.1, zf + sgn * 0.7, Math.PI / 2, 0, 0, 10);                    // 15 cm barrel stub (L/45 would be 6.75 m; stub = muzzle protruding from the port)
    G.cyl(0.45, 0.45, 0.32, cx, yc + 0.1, zf + sgn * 0.02, Math.PI / 2, 0, 0, 16);
    void hwb;
  }

  // lower hull row of small scuttle ports
  for (const sgn of [-1, 1]) for (let x = -54; x <= 56; x += 4.4) { const yp = 1.7, hw = hwAtX(x, yp); K.cyl(0.2, 0.2, 0.12, x, yp, sgn * (hw + 0.03), Math.PI / 2, 0, 0, 10); }
  // ---- barbettes and twin 28 cm turrets
  const barrels = []; const turrets = {};
  const mkTurret = (name, cx, dir) => {
    const gT = new THREE.Group(); gT.name = name; const y0 = dY(cx);
    const B = Batcher(THREE), Bd = Batcher(THREE);
    B.cyl(5.7, 5.9, 2.2, 0, 1.1 - 0.15, 0, 0, 0, 0, 40);                                              // barbette
    gT.userData.barbetteTop = 2.0;
    const sh = new THREE.Shape(); [[-4.7, -4.3], [1.8, -4.7], [4.4, -3.4], [5.0, -1.6], [5.0, 1.6], [4.4, 3.4], [1.8, 4.7], [-4.7, 4.3]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 2.7, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 2, curveSegments: 4 }); eg.rotateX(-Math.PI / 2);
    B.add(eg, 0, 2.0, 0);                                                                              // turret body
    B.box(3.0, 0.5, 6.0, -1.6, 5.0, 0, 0, 0, 0.0);                                                    // rear roof plate
    B.cyl(0.7, 0.7, 0.7, -2.2, 5.3, 2.2, 0, 0, 0, 14);                                                // sighting hoods
    B.cyl(0.7, 0.7, 0.7, -2.2, 5.3, -2.2, 0, 0, 0, 14);
    Bd.box(1.1, 1.5, 1.2, 4.9, 3.5, -1.35); Bd.box(1.1, 1.5, 1.2, 4.9, 3.5, 1.35);                    // gun-port mantlets
    Bd.box(0.15, 0.9, 6.4, 5.2, 3.4, 0);
    const sup = new THREE.Mesh(B.norm(), superMat); sup.name = name + '_body'; gT.add(sup);
    gT.add(Object.assign(new THREE.Mesh(Bd.build(), darkMat), { name: name + '_ports' }));
    const muz = [];
    for (const z of [-1.35, 1.35]) {
      const brl = new THREE.Group(); brl.name = name + (z < 0 ? '_barrel_port' : '_barrel_stbd'); brl.position.set(3.0, 3.5, z);
      const BG = Batcher(THREE); const len = 11.2;
      BG.cyl(0.25, 0.30, 3.2, 1.6 - 1.5, 0, 0, 0, 0, Math.PI / 2, 16);                                  // breech/jacket
      BG.cyl(0.155, 0.19, len - 2.0, 3.2 + (len - 3.2) / 2 - 1.5, 0, 0, 0, 0, Math.PI / 2, 16);         // tube
      BG.cyl(0.19, 0.19, 0.5, len - 1.5 - 0.25, 0, 0, 0, 0, Math.PI / 2, 16);                           // muzzle swell
      const bm = new THREE.Mesh(BG.norm(), gunMat); bm.name = brl.name + '_mesh'; brl.add(bm);
      brl.userData.muzzleLocal = new THREE.Vector3(len - 1.5, 0, 0); brl.rotation.z = 0.06;             // slight elevation (~3.5 deg), trunnion at barrel origin
      gT.add(brl); muz.push(brl);
    }
    gT.position.set(cx, y0, 0); gT.rotation.y = dir > 0 ? 0 : Math.PI;
    gT.userData.barrels = muz; gT.userData.kind = 'twin 28 cm SK L/40'; root.add(gT); turrets[name] = gT; return gT;
  };
  mkTurret('turret_fwd', 38.5, +1); mkTurret('turret_aft', -37.0, -1);

  // ---- fore bridge block, chart house, bridge
  const fx = 21.5, fd = dY(fx);
  S.box(12.0, 4.0, 13.0, fx, fd + 2.0, 0);                                                              // forward superstructure base
  S.box(9.6, 3.0, 11.4, fx - 0.4, fd + 4.0 + 1.5, 0);
  S.box(6.6, 2.6, 13.6, fx + 0.2, fd + 7.0 + 1.3, 0);                                                   // compass bridge
  S.box(7.4, 0.35, 17.0, fx, fd + 7.02, 0);                                                            // bridge wings (open)
  S.box(0.3, 1.1, 17.0, fx + 3.5, fd + 7.65, 0);                                                       // wing screens
  S.box(4.6, 1.1, 6.0, fx + 0.5, fd + 9.6 + 0.55, 0);                                                  // roof platform
  G.box(0.1, 0.6, 11.6, fx + 3.55, fd + 8.3, 0); G.box(0.1, 0.5, 8.0, fx + 4.25 - 0.2, fd + 5.2, 0);  // bridge windows (dark)
  G.box(0.1, 0.55, 9.0, fx + 6.05, fd + 2.6, 0);
  S.box(4.2, 7.0, 4.4, fx - 1.4, fd + 9.6 + 3.5 + 0.55, 0); S.box(5.6, 0.4, 7.6, fx - 1.4, fd + 12.4, 0);   // tower under the fighting top
  // heavy tubular foremast
  const mastBase = fd + 4.0, mastTop = 37.5;
  S.cyl(0.42, 1.15, mastTop - mastBase, fx - 1.4, (mastTop + mastBase) / 2, 0, 0, 0, 0, 24);
  S.cyl(0.22, 0.30, 9.0, fx - 1.4, mastTop + 4.0, 0, 0, 0, 0, 14);                                    // topmast (repair round 1: unchanged, tip 47 m: measured 37.8-54 m, mean 44.8 m, see data/battleship-photo-measure.json)
  const topY = 25.0;
  S.cyl(3.0, 2.0, 1.1, fx - 1.4, topY - 1.6, 0, 0, 0, 0, 24);                                         // fighting top: tapered drum
  S.cyl(3.2, 3.2, 1.7, fx - 1.4, topY - 0.15, 0, 0, 0, 0, 24);
  S.cyl(3.45, 3.45, 0.25, fx - 1.4, topY + 0.8, 0, 0, 0, 0, 24);                                      // roof lip
  S.cyl(2.4, 2.4, 1.2, fx - 1.4, 31.4, 0, 0, 0, 0, 20);                                              // second (rangefinder) top
  S.cyl(2.7, 2.7, 0.22, fx - 1.4, 32.1, 0, 0, 0, 0, 20);
  S.cyl(0.18, 0.18, 4.4, fx - 1.4, 33.9, 1.0, Math.PI / 2, 0, 0, 12);                                // rangefinder hood
  K.cyl(0.14, 0.14, 4.0, fx - 1.4, 33.9, -1.0, Math.PI / 2, 0, 0, 10);
  S.cyl(3.0, 3.0, 0.35, fx - 1.4, 19.0, 0, 0, 0, 0, 24); S.cyl(2.2, 2.2, 2.0, fx - 1.4, 18.0, 0, 0, 0, 0, 20);                                              // searchlight platform
  for (const a of [0, 1, 2, 3]) { const ang = a * Math.PI / 2 + 0.4; S.cyl(0.8, 0.8, 1.1, fx - 1.4 + Math.cos(ang) * 2.0, 19.9, Math.sin(ang) * 2.0, 0, 0, 0, 16); }
  S.cyl(0.09, 0.09, 11.0, fx - 1.4, 35.5, 0, 0, 0, Math.PI / 2, 8);                                  // yard
  S.cyl(0.05, 0.05, 7, fx - 1.4, 43.5, 0, 0, 0, 0.0, 6);                                        // (aerial spar)
  // gun-director / range-finder blocks around the fighting top
  for (const sgn of [-1, 1]) { S.box(1.6, 0.9, 0.9, fx - 1.4, topY - 0.2, sgn * 3.55); }

  // ---- midships: boiler casing, two funnels, boat deck
  const cd = dY(-2.0);
  S.box(16.5, 3.4, 13.0, -2.0, cd + 1.7, 0);                                                           // engine/boiler casing
  S.box(14.5, 0.3, 14.0, -2.0, cd + 3.55, 0);                                                          // boat deck
  const funPos = [[+5.2, 0.0], [-8.8, 0.0]]; const funnelTops = [], funnelBases = [];
  funPos.forEach(([fxp]) => { const yb = cd + 3.4, yt = FUNNEL_TOP; F.cyl(1.5, 1.75, yt - yb, fxp, (yb + yt) / 2, 0, 0, 0, 0, 36, 1.2, 1.0); F.cyl(1.55, 1.55, 0.3, fxp, yt - 2.4, 0, 0, 0, 0, 36, 1.22, 1.02); F.cyl(1.6, 1.6, 0.25, fxp, yt, 0, 0, 0, 0, 36, 1.2, 1.0); funnelTops.push(new THREE.Vector3(fxp, yt, 0)); funnelBases.push(new THREE.Vector3(fxp, yb, 0)); });
  for (const fxp of [5.2, -8.8]) for (const sg of [-1, 1]) F.cyl(0.14, 0.14, 7.5, fxp + 0.0, cd + 8.0, sg * 2.2, 0, 0, 0, 8);           // funnel stays/rungs (simplified)
  F.box(3.4, 5.5, 1.0, -1.8, 7.0 + cd * 0.3, 0);                                                       // trunk between funnels (forward funnel was trunked into the central one)
  // boats on skids
  for (const sg of [-1, 1]) for (const bx of [-6.2, 0.4]) { S.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), bx, cd + 3.7, sg * 4.2, 0, 0, 0, 4.2, 1.1, 1.25); }
  // searchlights on the funnel platforms
  for (const sg of [-1, 1]) { S.box(2.4, 0.3, 2.4, -1.8, 12.8, sg * 3.2); S.cyl(0.55, 0.55, 0.9, -1.8, 13.4, sg * 3.2, 0, 0, 0, 14); }
  // boat cranes
  for (const sg of [-1, 1]) { S.cyl(0.18, 0.22, 5.0, -2.4, cd + 6.2, sg * 5.2, 0, 0, 0, 10); S.cyl(0.1, 0.14, 7.0, -2.4, cd + 8.5, sg * 6.6, sg * -0.5, 0, 0, 8); }

  // ---- aft: mainmast (pole mast), aft bridge block, 10.5 cm AA mounts
  const ax = -22.5, ad = dY(ax);
  S.box(9.0, 3.4, 10.4, ax, ad + 1.7, 0); S.box(6.0, 2.4, 8.4, ax - 0.4, ad + 3.4 + 1.2, 0); S.box(2.0, 0.3, 9.4, ax + 0.4, ad + 5.9, 0);
  G.box(0.1, 0.45, 7.2, ax + 2.65, ad + 4.6, 0);
  S.cyl(0.18, 0.42, 25.5, ax - 3.0, ad + 12.75, 0, 0, 0, 0, 16);                                       // mainmast pole
  S.cyl(0.10, 0.18, 6.0, ax - 3.0, ad + 28.5, 0, 0, 0, 0, 10);
  S.cyl(1.7, 1.2, 0.7, ax - 3.0, 17.3, 0, 0, 0, 0, 20); S.cyl(1.9, 1.9, 0.18, ax - 3.0, 17.75, 0, 0, 0, 0, 20);        // small top
  S.cyl(0.08, 0.08, 7.5, ax - 3.0, 22.5, 0, Math.PI / 2, 0, 0, 8);                                    // crosstrees
  S.cyl(0.06, 0.06, 9.0, ax - 3.0 - 3.6, ad + 19.0, 0, 0, 0, 1.2, 6);                                  // gaff
  for (const [x, z] of [[-6.5, -7.2], [-6.5, 7.2], [-13.0, 0.0]]) {                                     // 3 x twin 10.5 cm AA on pedestals
    const yb = dY(x) + 0.14;
    S.cyl(0.9, 1.0, 1.1, x, yb + 0.55, z, 0, 0, 0, 16);
    S.cyl(1.25, 1.25, 1.2, x, yb + 1.7, z, 0, 0, 0, 20);                                               // gun shield (open-backed look not modelled)
    K.cyl(0.07, 0.07, 3.4, x + 1.6, yb + 1.9, z - 0.3, 0, 0, Math.PI / 2 - 0.5, 8); K.cyl(0.07, 0.07, 3.4, x + 1.6, yb + 1.9, z + 0.3, 0, 0, Math.PI / 2 - 0.5, 8);
  }
  // ---- fore/aft deck furniture: capstans, hatches, cowl ventilators, hawse, bollards
  const furn = (x, z, kind) => {
    const y = dY(x) + 0.12;
    if (kind === 0) { S.cyl(0.55, 0.65, 1.2, x, y + 0.6, z, 0, 0, 0, 12); S.cyl(0.8, 0.8, 0.12, x, y + 1.25, z, 0, 0, 0, 12); }                       // capstan
    else if (kind === 1) { S.box(2.4, 0.5, 1.8, x, y + 0.25, z); }                                                                                    // hatch
    else { S.cyl(0.35, 0.4, 1.1, x, y + 0.55, z, 0, 0, 0, 10); S.cyl(0.5, 0.35, 0.55, x + 0.28, y + 1.25, z, 0, 0, 0.5, 10); }                       // cowl vent
  };
  furn(55.5, 0, 0); furn(-53.0, 0, 0); furn(50.5, 3.0, 1); furn(50.5, -3.0, 1); furn(58.8, 0, 2);
  for (let i = 0; i < 22; i++) { const x = (rnd() - 0.5) * 100, z = (rnd() < 0.5 ? -1 : 1) * (3.5 + rnd() * 5.0); if ((x > 14 && x < 30) || (x > -26 && x < -18) || Math.abs(x - 38.5) < 8 || Math.abs(x + 37) < 8 || (x > -11 && x < 7 && Math.abs(z) < 6)) continue; furn(x, z, 1 + (i & 1)); }
  K.cyl(0.55, 0.55, 0.16, 61.0, dY(61) + 0.2, 0, 0, 0, 0, 16);                                          // jack staff base
  S.cyl(0.05, 0.05, 4.0, 62.0, dY(62) + 2.1, 0, 0, 0, 0.0, 6);

  // ---- railings: posts + 2 rails along both deck edges
  const rl = []; const x0 = -L / 2 + 6, x1 = L / 2 - 3.5;
  for (let x = x0; x <= x1; x += 2.0) { const y = dY(x); rl.push([x, y, hwAtX(x, y) - 0.2]); }
  for (const sg of [-1, 1]) {
    for (const [x, y, z] of rl) R.box(0.05, 1.0, 0.05, x, y + 0.5, sg * z);
    for (let i = 0; i < rl.length - 1; i++) for (const hr of [0.55, 1.0]) {
      const a = rl[i], b = rl[i + 1]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + hr, mz = sg * (a[2] + b[2]) / 2; const dx = b[0] - a[0], dz = sg * (b[2] - a[2]);
      const ln = Math.hypot(dx, dz); R.box(ln, 0.035, 0.035, mx, my, mz, -Math.atan2(dz, dx), 0, 0);
    }
  }

  // stays (mast head to deck), thin rods
  const stay = (a, b, th = 0.045) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ln = Math.hypot(dx, dy, dz); const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), new THREE.Vector3(dx, dy, dz), new THREE.Vector3(0, 1, 0)); const e = new THREE.Euler().setFromRotationMatrix(m, 'YXZ');
    const g = new THREE.BoxGeometry(th, th, ln).toNonIndexed(); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(1, 1, 1))); R.list.push(g); };
  for (const sg of [-1, 1]) { stay([fx - 1.4, 35.0, 0], [58.0, dY(58) + 0.2, sg * 1.5]); stay([fx - 1.4, 34.0, 0], [fx - 1.4, 10.5, sg * 6.0]); stay([fx - 1.4, 34.0, 0], [-4, 14.0, sg * 5.0]); stay([ax - 3.0, ad + 24.0, 0], [ax - 3.0, ad + 3.5, sg * 5.0]); stay([ax - 3.0, ad + 24.0, 0], [-58.0, dY(-58) + 0.2, sg * 1.5]); }
  const add = (b, mat, name, norm = true) => { const m = new THREE.Mesh(norm ? b.norm() : b.build(), mat); m.name = name; root.add(m); return m; };
  add(S, superMat, 'superstructure_masts'); add(F, funnelMat, 'funnels'); add(K, darkMat, 'dark_fittings'); add(G, glassMat, 'windows', false); add(R, railMat, 'railings', false);
  C.setShadows(root);

  // ---- userData
  root.updateMatrixWorld(true);
  const muzzles = []; const muzzleSets = { turret_fwd: [], turret_aft: [] };
  for (const [nm, t] of Object.entries(turrets)) for (const b of t.userData.barrels) { const w = b.localToWorld(b.userData.muzzleLocal.clone()); muzzles.push(w); muzzleSets[nm].push(w); }
  const aimTurrets = (yawFwd = 0, yawAft = 0, elev = 0.06) => { turrets.turret_fwd.rotation.y = yawFwd; turrets.turret_aft.rotation.y = Math.PI + yawAft; for (const t of Object.values(turrets)) for (const b of t.userData.barrels) b.rotation.z = elev; root.updateMatrixWorld(true); };
  const box = new THREE.Box3().setFromObject(root);
  let tris = 0; root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  root.userData = {
    noseAxis: '+X', up: '+Y', unit: 'm', groundY: 0, seaColor: 0x47565e, starboard: '+Z',
    muzzles, muzzlesFwd: muzzleSets.turret_fwd, muzzlesAft: muzzleSets.turret_aft, funnels: funnelTops, funnelBases, funnelCount: 2,
    turretFwd: turrets.turret_fwd, turretAft: turrets.turret_aft, aimTurrets,
    masts: { foremast: new THREE.Vector3(fx - 1.4, 37.5, 0), mainmast: new THREE.Vector3(ax - 3.0, ad + 25.5, 0) },
    dims: box.getSize(new THREE.Vector3()).toArray(), real: { L, beam_waterline: 2 * HB, draught: D },
    tris, license: 'procedural; CC0 textures (ambientCG PaintedMetal014, Rust009, Planks023A)',
  };
  return root;
}
