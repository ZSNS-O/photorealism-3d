// War-room map table: Natural Earth 1:50m land (public domain; clipped lon -14..48, lat 33..66 by the orchestrator, data/europe-land.json),
// CC0 paper + wood, city pins with labels and animated route tubes. NO political borders are drawn (modern coastlines only;
// the 1939 borders differ). Route lines and arrows are schematic, not surveyed. Metric: map is ~4.3 m wide on a 4.8 x 4.0 m table.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, boxUV, planarUV, mulberry32 } from './_common.js';

export const MAP = { lon0: 17, lat0: 49.5, k: 0.108, lonMin: -14, lonMax: 48, latMin: 33, latMax: 66, tableTop: 0.92 };
export const proj = (lon, lat) => [(lon - MAP.lon0) * Math.cos(MAP.lat0 * Math.PI / 180) * MAP.k, -(lat - MAP.lat0) * MAP.k];
export const CITIES = { London: [-0.13, 51.51], Paris: [2.35, 48.86], Berlin: [13.40, 52.52], Warsaw: [21.01, 52.23], Moscow: [37.62, 55.75], Rome: [12.50, 41.90],
  Munich: [11.58, 48.14], Prague: [14.42, 50.08], Vienna: [16.37, 48.21], Danzig: [18.65, 54.35], Gleiwitz: [18.67, 50.29], 'Wieluń': [18.57, 51.22] };
// R1: labels sit directly beside their pin on a fixed side ('r' = text starts 0.03 m right of the pin, 'l' = text ends 0.03 m left of it), same z as the pin,
// so no label is nearer another city's pin than its own (Polish cluster: Wieluń 'l', Gleiwitz 'r', Warsaw 'r', Danzig 'r', Prague 'l').
const LABEL_SIDE = { London: 'l', Paris: 'l', Berlin: 'l', Warsaw: 'r', Moscow: 'r', Rome: 'r', Munich: 'l', Prague: 'l', Vienna: 'r', Danzig: 'r', Gleiwitz: 'r', 'Wieluń': 'l' };
const LABEL_W = 0.34, LABEL_H = 0.085, LABEL_GAP = 0.03;
// The ledger's map camera paths (S01/S03/S08) assume a 22 x 13 m map world with 1 deg latitude = 0.32 m; the built map uses k = 0.108 m/deg.
// Pass worldScale: LEDGER_WORLD_SCALE (= 0.32 / 0.108 = 2.963, i.e. the reviewer's 0.3375 factor inverted) to build the map at ledger scale, or keep worldScale 1
// and multiply the ledger camera positions/heights by LEDGER_CAMERA_FACTOR (0.3375).
export const LEDGER_WORLD_SCALE = 0.32 / MAP.k;
export const LEDGER_CAMERA_FACTOR = MAP.k / 0.32;

export async function buildMapTable({ kit = createKit(), landUrl = new URL('./data/europe-land.json', import.meta.url).href, seed = 1939, worldScale = 1 } = {}) {
  const root = new THREE.Group(); root.name = 'europe_map_table';
  const land = await (await fetch(landUrl)).json();
  const T = MAP.tableTop;

  // ---------- table (CC0 Poly Haven wood_table_worn) ----------
  const wood = await kit.pbr('wood_table_worn', { color: new THREE.Color(0xb9a59a), roughness: 1.0, normalScale: 1.2 });
  const TW = 4.9, TD = 4.1;
  const top = new THREE.BoxGeometry(TW, 0.09, TD); boxUV(top, 1.2); const topM = new THREE.Mesh(top, wood); topM.position.set(0, T - 0.045, 0); topM.castShadow = topM.receiveShadow = true; topM.name = 'table_top'; root.add(topM);
  const apron = new THREE.BoxGeometry(TW - 0.4, 0.2, TD - 0.4); boxUV(apron, 1.2); const am = new THREE.Mesh(apron, wood); am.position.set(0, T - 0.19, 0); am.castShadow = true; root.add(am);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(0.2, T - 0.09, 0.2); boxUV(g, 1.2); const m = new THREE.Mesh(g, wood); m.position.set(sx * (TW / 2 - 0.25), (T - 0.09) / 2, sz * (TD / 2 - 0.25)); m.castShadow = m.receiveShadow = true; root.add(m); }

  // ---------- chart paper: sea sheet (CC0 Paper001 colour + procedural graticule/coast wash) ----------
  const paper = await kit.pbr('paper001', { color: 0xffffff, roughness: 0.9, normalScale: 0.5, ao: false });
  const [x0, z0] = proj(MAP.lonMin, MAP.latMax), [x1, z1] = proj(MAP.lonMax, MAP.latMin); const MW = x1 - x0, MH = z1 - z0; // z0 is north (negative)
  const cw = 3072, ch = Math.round(3072 * MH / MW); const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const ctx = cv.getContext('2d');
  const img = paper.map.image; for (let y = 0; y < ch; y += img.height) for (let x = 0; x < cw; x += img.width) ctx.drawImage(img, x, y);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#a9bcc0'; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = 'source-over';
  const px = (lon, lat) => { const [x, z] = proj(lon, lat); return [(x - x0) / MW * cw, (z - z0) / MH * ch]; };
  // graticule (every 5 degrees)
  ctx.strokeStyle = 'rgba(60,80,90,0.35)'; ctx.lineWidth = 2;
  for (let lon = -10; lon <= 45; lon += 5) { ctx.beginPath(); for (let lat = MAP.latMin; lat <= MAP.latMax; lat += 1) { const [a, b] = px(lon, lat); lat === MAP.latMin ? ctx.moveTo(a, b) : ctx.lineTo(a, b); } ctx.stroke(); }
  for (let lat = 35; lat <= 65; lat += 5) { ctx.beginPath(); for (let lon = MAP.lonMin; lon <= MAP.lonMax; lon += 1) { const [a, b] = px(lon, lat); lon === MAP.lonMin ? ctx.moveTo(a, b) : ctx.lineTo(a, b); } ctx.stroke(); }
  // coastal wash (old-chart vignette) and coastline ink
  ctx.lineJoin = 'round'; for (const [w, a] of [[26, 0.08], [14, 0.1], [6, 0.12]]) { ctx.strokeStyle = `rgba(70,100,115,${a})`; ctx.lineWidth = w; for (const ring of land.rings) { ctx.beginPath(); ring.forEach(([lo, la], i) => { const [a2, b2] = px(lo, la); i ? ctx.lineTo(a2, b2) : ctx.moveTo(a2, b2); }); ctx.closePath(); ctx.stroke(); } }
  const seaTex = new THREE.CanvasTexture(cv); seaTex.colorSpace = THREE.SRGBColorSpace; seaTex.anisotropy = 8; seaTex.generateMipmaps = true; seaTex.minFilter = THREE.LinearMipmapLinearFilter;
  const nrm = paper.normalMap.clone(); nrm.repeat.set(MW / 0.6, MH / 0.6); nrm.needsUpdate = true; const rgh = paper.roughnessMap.clone(); rgh.repeat.copy(nrm.repeat); rgh.needsUpdate = true;
  const seaMat = new THREE.MeshStandardMaterial({ map: seaTex, normalMap: nrm, roughnessMap: rgh, roughness: 0.9 }); seaMat.normalScale.set(0.5, 0.5); seaMat.userData = { textureSet: 'paper001', license: 'CC0 ambientCG Paper001 + procedural graticule' };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.set((x0 + x1) / 2, T + 0.0015, (z0 + z1) / 2); sea.receiveShadow = true; sea.name = 'sea_sheet'; root.add(sea);

  // ---------- land: extruded Natural Earth polygons on CC0 Paper006 (kraft) ----------
  const landMat = await kit.pbr('paper006', { color: new THREE.Color(0xe3d3a8), roughness: 0.95, normalScale: 0.7, ao: false });
  const geos = [];
  for (const ring of land.rings) {
    const pts = ring.map(([lo, la]) => { const [x, z] = proj(lo, la); return new THREE.Vector2(x, -z); });
    const sh = new THREE.Shape(pts); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.deleteAttribute('uv'); geos.push(g);
  }
  const lg = mergeGeometries(geos); geos.forEach((g) => g.dispose()); planarUV(lg, 0.6, ['x', 'z'], [0.37, 0.11]);
  const landMesh = new THREE.Mesh(lg, landMat); landMesh.position.y = T + 0.0015; landMesh.castShadow = true; landMesh.receiveShadow = true; landMesh.name = 'land_natural_earth'; root.add(landMesh);

  // ---------- corner weights (brass) ----------
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4c, metalness: 1.0, roughness: 0.38 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.035, 24), brass); m.position.set((x0 + x1) / 2 + sx * (MW / 2 - 0.12), T + 0.02, (z0 + z1) / 2 + sz * (MH / 2 - 0.12)); m.castShadow = true; root.add(m); }

  // ---------- city pins and labels ----------
  const pinMat = new THREE.MeshPhysicalMaterial({ color: 0x8a1812, roughness: 0.22, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.1, emissive: 0x000000 });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xc9c9c9, metalness: 1.0, roughness: 0.3 });
  const pins = {}, labels = {}, pivots = {}, labelCv = {};
  const paintLabel = (lc, name, side) => {
    const lx = lc.getContext('2d'); lx.clearRect(0, 0, lc.width, lc.height);
    lx.font = "bold 76px 'Bitstream Charter','DejaVu Serif',serif"; lx.textAlign = side === 'r' ? 'left' : side === 'l' ? 'right' : 'center'; lx.textBaseline = 'middle'; lx.lineWidth = 12; lx.strokeStyle = 'rgba(236,228,208,0.92)'; lx.lineJoin = 'round';
    const tx = side === 'r' ? 8 : side === 'l' ? 504 : 256, ty = lc.height / 2 + 3; lx.strokeText(name, tx, ty); lx.fillStyle = '#1c1812'; lx.fillText(name, tx, ty);
  };
  const drawLabel = (name, side) => { paintLabel(labelCv[name], name, side); labels[name].material.map.needsUpdate = true; };
  const labelMat = {};
  for (const [name, [lo, la]] of Object.entries(CITIES)) {
    const [x, z] = proj(lo, la); const g = new THREE.Group(); g.position.set(x, T + 0.006, z); g.name = 'pin_' + name;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.016, 20, 14), pinMat.clone()); head.position.y = 0.07; head.castShadow = true;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.071, 6), needleMat); needle.position.y = 0.0355; needle.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.006, 0.01, 10), brass); collar.position.y = 0.055;
    g.add(head, needle, collar); root.add(g); pins[name] = { group: g, head };
    // label: flat printed tag lying on the chart directly beside the pin; drawn after (over) the route tubes (depthTest off, high renderOrder)
    const side = LABEL_SIDE[name] || 'r';
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = Math.round(512 * LABEL_H / LABEL_W); labelCv[name] = lc; paintLabel(lc, name, side);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
    const lm = new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, depthTest: false, color: 0xd8d2c4 }); labelMat[name] = lm;
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(LABEL_W, LABEL_H), lm); lp.rotation.x = -Math.PI / 2; lp.renderOrder = 20;
    // pivot at the pin so the whole label can be yawed to read upright for any camera bearing (api.setLabelYaw)
    const piv = new THREE.Group(); piv.position.set(x, T + 0.0075, z); piv.name = 'labelpivot_' + name; lp.position.set((side === 'r' ? 1 : -1) * (LABEL_GAP + LABEL_W / 2), 0, 0);
    lp.name = 'label_' + name; lp.receiveShadow = false; piv.add(lp); root.add(piv); labels[name] = lp; pivots[name] = piv;
  }

  // ---------- animated route tubes (schematic) ----------
  const routes = {};
  function addRoute(name, pts, { color = 0xb01010, radius = 0.011, arrow = true, emissive = 0.2 } = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([lo, la, h = 0.03]) => { const [x, z] = proj(lo, la); return new THREE.Vector3(x, T + 0.006 + h, z); }));
    const geo = new THREE.TubeGeometry(curve, 160, radius, 10, false); const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.0, emissive: color, emissiveIntensity: emissive });
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.name = 'route_' + name; root.add(mesh);
    let head = null; if (arrow) { head = new THREE.Mesh(new THREE.ConeGeometry(radius * 3.0, radius * 8, 16), mat); head.castShadow = true; root.add(head); }
    const total = geo.index.count; const r = { name, curve, mesh, head, f: 0, set(f) {
      this.f = Math.min(1, Math.max(0, f)); mesh.visible = this.f > 0.001; mesh.geometry.setDrawRange(0, Math.floor(total * this.f / 6) * 6);
      if (head) { head.visible = this.f > 0.02; const u = Math.max(0.001, this.f); head.position.copy(curve.getPointAt(u)); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(u)); }
    } };
    r.set(0); routes[name] = r; return r;
  }
  addRoute('pact', [[13.4, 52.52, 0.05], [25, 56, 0.16], [37.62, 55.75, 0.05]], { color: 0x6a0f0f, radius: 0.008, arrow: false });
  addRoute('protocol_line_schematic', [[26.5, 55.5, 0.012], [22.0, 53.3, 0.012], [21.0, 52.2, 0.012], [21.8, 50.8, 0.012], [22.6, 49.3, 0.012]], { color: 0x16130f, radius: 0.006, arrow: false, emissive: 0 });
  addRoute('invasion_north', [[19.5, 54.3], [20.5, 53.2], [21.0, 52.5]]); addRoute('invasion_west', [[15.5, 52.0], [17.5, 51.8], [19.8, 52.1]]); addRoute('invasion_south', [[19.5, 49.2], [20.6, 50.0], [21.2, 51.2]]);
  addRoute('london_berlin', [[-0.13, 51.51, 0.05], [4, 53, 0.35], [13.0, 52.5, 0.05]], { color: 0x1a3a8a, radius: 0.012 });
  addRoute('paris_berlin', [[2.35, 48.86, 0.05], [7.5, 50, 0.3], [12.8, 52.2, 0.05]], { color: 0x1a3a8a, radius: 0.012 });

  root.userData.api = {
    proj, cities: CITIES, worldScale, ledgerWorldScale: LEDGER_WORLD_SCALE, ledgerCameraFactor: LEDGER_CAMERA_FACTOR, toWorld: (lon, lat) => { const [x, z] = proj(lon, lat); return [x * worldScale, z * worldScale]; }, pins, labels, routes, bounds: { x0, x1, z0, z1, width: MW, height: MH }, tableTop: T,
    lightPin(name, f, color = 0xff2a10) { const p = pins[name]; p.head.material.emissive.setHex(color); p.head.material.emissiveIntensity = 3 * f; },
    // Yaws every label about its pin so the text reads left-to-right for a camera looking along compass bearing b (degrees, 0 = north/-z, 90 = east/+x).
    // Side choice is re-solved in the camera's ground frame (greedy: default side first, flipped if the label would overlap an already placed label or another city's pin).
    setLabelYaw(bearingDeg = 0) {
      const b = bearingDeg * Math.PI / 180, cb = Math.cos(b), sb = Math.sin(b); const scr = (x, z) => [x * cb + z * sb, -x * sb + z * cb];
      const P = {}; for (const n in CITIES) { const [x, z] = proj(...CITIES[n]); P[n] = scr(x, z); }
      const placed = []; const m = 0.012; const order = ['Wieluń', 'Gleiwitz', 'Warsaw', 'Danzig', 'Prague', 'Berlin', 'Munich', 'Vienna', 'Moscow', 'Rome', 'Paris', 'London'];
      const off = (side) => side === 'r' ? [LABEL_GAP + LABEL_W / 2, 0] : side === 'l' ? [-(LABEL_GAP + LABEL_W / 2), 0] : [0, (side === 'u' ? -1 : 1) * (LABEL_GAP + LABEL_H / 2 + 0.01)];
      const rect = (n, side) => { const [u, v] = P[n]; const [du, dv] = off(side); return [u + du - LABEL_W / 2 - m, v + dv - LABEL_H / 2 - m, u + du + LABEL_W / 2 + m, v + dv + LABEL_H / 2 + m]; };
      const hit = (a, c) => a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1];
      for (const n of order) {
        const def = LABEL_SIDE[n] || 'r'; let pick = def;
        for (const side of [def, def === 'r' ? 'l' : 'r', 'u', 'd']) { const r = rect(n, side); const bad = placed.some((q) => hit(r, q)) || Object.keys(P).some((k) => k !== n && P[k][0] > r[0] - 0.02 && P[k][0] < r[2] + 0.02 && P[k][1] > r[1] - 0.02 && P[k][1] < r[3] + 0.02); if (!bad) { pick = side; break; } }
        placed.push(rect(n, pick)); (root.userData.sides ||= {})[n] = pick; const lp = labels[n]; const lt = lp.material.map; lp.position.set(off(pick)[0], 0, off(pick)[1]); drawLabel(n, pick); pivots[n].rotation.y = -b;
      }
    },
    reset() { for (const k in routes) routes[k].set(0); for (const n in pins) pins[n].head.material.emissiveIntensity = 0; },
    update(t) { /* t in seconds: gentle pin pulse hook */ for (const n in pins) { const e = pins[n].head.material.emissiveIntensity; if (e > 0) pins[n].head.material.emissiveIntensity = Math.max(0.5, e * (0.9 + 0.1 * Math.sin(t * 3))); } }
  };
  root.scale.setScalar(worldScale);
  root.userData.worldScale = worldScale;
  root.userData.setNight = (f) => { for (const n in pins) pins[n].head.material.emissiveIntensity = 0.0 * f; };
  const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3; let tris = 0; root.traverse((o) => { if (o.isMesh) tris += tri(o.geometry); });
  root.userData.info = { rings: land.rings.length, land_vertices: land.rings.reduce((a, r) => a + r.length, 0), map_m: [MW, MH], table_m: [TW, TD], triangles: tris, borders: 'none drawn', world_scale: worldScale, ledger_world_scale: LEDGER_WORLD_SCALE, ledger_camera_factor: LEDGER_CAMERA_FACTOR, source: land.source, sea_canvas_px: [cw, ch] };
  return root;
}
export default buildMapTable;
