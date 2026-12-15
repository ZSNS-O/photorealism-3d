// War-room table: an extruded relief map of Europe, 1938-39, whose regions change hands over time.
import * as THREE from 'three';
import { clamp, smooth, ease, lerp, win, noiseCanvas, tex, labelCanvas } from './util.js';

const LON0 = 18, LAT0 = 50, KX = Math.cos(LAT0 * Math.PI / 180);
export const P = (lon, lat, y = 0) => new THREE.Vector3((lon - LON0) * KX, y, -(lat - LAT0));
const H = 0.16; // land thickness

const C = {
  DE: '#6b6e66', CLIENT: '#9a8f5e', PL: '#c9a089', SU: '#8e2b24', AL: '#5f7890', CZ: '#a7b08a', HU: '#b3a98f',
  N1: '#cdbf9c', N2: '#c2b693', N3: '#d3c7a6', DEOCC: '#7d7768',
};
const allied = new Set(['United Kingdom', 'France', 'Algeria (France)', 'Morocco (France)', 'Tunisia', 'Syria (France)']);
// owner timeline: [[t, colorKey], ...], colour blends over 1.6 s after each t
const OWN = {
  Germany: [[0, 'DE']], USSR: [[0, 'SU']], Sudetenland: [[0, 'CZ'], [16.8, 'DE']],
  'Bohemia-Moravia': [[0, 'CZ'], [29.6, 'DE']], Slovakia: [[0, 'CZ'], [30.6, 'CLIENT']], 'Carpatho-Ukraine': [[0, 'CZ'], [31.2, 'HU']],
  Memel: [[0, 'N2'], [32.0, 'DE']], 'Poland-West': [[0, 'PL'], [107.5, 'DEOCC']], 'Poland-East': [[0, 'PL'], [102.5, 'SU']], Hungary: [[0, 'HU']],
};
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function buildMap(data) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0a09');
  scene.fog = new THREE.Fog('#0b0a09', 60, 140);

  // table + sea "paper"
  const wood = tex(noiseCanvas(512, 512, 11, (u, v, f) => { const g = f(u * 3, v * 40) * 0.6 + f(u * 20, v * 200) * 0.4; const k = 0.55 + 0.45 * Math.sin(g * 18);
    return [70 + 40 * k, 42 + 22 * k, 24 + 12 * k]; }), true, 3);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(220, 160), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55, metalness: 0 }));
  table.rotation.x = -Math.PI / 2; table.position.y = -0.06; table.receiveShadow = true; scene.add(table);
  const paper = tex(noiseCanvas(512, 512, 5, (u, v, f) => { const n = f(u * 14, v * 14); return [96 + 26 * n, 118 + 24 * n, 124 + 22 * n]; }), true, 4);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(40 * KX * 1.5 + 2, 32), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.9 }));
  sea.rotation.x = -Math.PI / 2; sea.position.copy(P(17, 49, 0)); sea.receiveShadow = true; scene.add(sea);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(40 * KX * 1.5 + 3, 0.1, 33), new THREE.MeshStandardMaterial({ color: '#2a1d12', roughness: 0.6 }));
  frame.position.copy(P(17, 49, -0.1)); frame.receiveShadow = true; scene.add(frame);

  // graticule
  const gpts = [];
  for (let lon = -10; lon <= 44; lon += 5) for (let lat = 34; lat < 64; lat += 1) gpts.push(P(lon, lat, 0.005), P(lon, lat + 1, 0.005));
  for (let lat = 35; lat <= 60; lat += 5) for (let lon = -11; lon < 45; lon += 1) gpts.push(P(lon, lat, 0.005), P(lon + 1, lat, 0.005));
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gpts), new THREE.LineBasicMaterial({ color: '#8fa2a6', transparent: true, opacity: 0.18 })));

  const landTex = tex(noiseCanvas(256, 256, 9, (u, v, f) => { const n = 0.85 + 0.15 * f(u * 16, v * 16); return [255 * n, 255 * n, 255 * n]; }), true, 0.2);
  const regions = [];
  const borderPts = [];
  for (const r of data.regions) {
    const shapes = r.polys.map((p) => {
      const s = new THREE.Shape(p.outer.map(([x, y]) => new THREE.Vector2((x - LON0) * KX, (y - LAT0))));
      for (const h of p.holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2((x - LON0) * KX, (y - LAT0)))));
      for (let i = 0; i < p.outer.length - 1; i++) borderPts.push(P(...p.outer[i], H + 0.004), P(...p.outer[i + 1], H + 0.004));
      return s;
    });
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: H, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const own = OWN[r.name] || [[0, allied.has(r.name) ? 'AL' : ['N1', 'N2', 'N3'][hash(r.name) % 3]]];
    const mat = new THREE.MeshStandardMaterial({ color: C[own[0][1]], roughness: 0.82, map: landTex, emissive: '#000000' });
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    regions.push({ name: r.name, mesh: m, own });
  }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(borderPts), new THREE.LineBasicMaterial({ color: '#2b241b', transparent: true, opacity: 0.85 })));

  // lines: secret-protocol line (23 Aug) and final partition line (28 Sep)
  const mkLine = (pts, color, width) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => P(x, y, H + 0.03)));
    const geo = new THREE.TubeGeometry(curve, 160, width, 6, false);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 });
    const m = new THREE.Mesh(geo, mat); scene.add(m); return { m, n: geo.index.count };
  };
  const pact = mkLine(data.lines.pact, '#ff3b2a', 0.05);
  const fin = mkLine(data.lines.final, '#ffd36b', 0.04);

  // cities and markers
  const cities = [
    ['Berlin', 13.4, 52.52], ['Warsaw', 21.01, 52.23], ['Moscow', 37.62, 55.75], ['London', -0.13, 51.5], ['Paris', 2.35, 48.86],
    ['Munich', 11.58, 48.14], ['Prague', 14.42, 50.08], ['Rome', 12.5, 41.9], ['Danzig', 18.65, 54.35], ['Gleiwitz', 18.67, 50.29],
    ['Wieluń', 18.57, 51.22], ['Kock', 22.45, 51.64], ['Vienna', 16.37, 48.21], ['Kraków', 19.94, 50.06], ['Lwów', 24.03, 49.84],
  ];
  const city = {};
  for (const [n, lon, lat] of cities) {
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 16), new THREE.MeshStandardMaterial({ color: '#1b1712', emissive: '#000', roughness: 0.4 }));
    dot.position.copy(P(lon, lat, H + 0.03)); scene.add(dot);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(labelCanvas([n], { w: 512, h: 96, size: 50 })), transparent: true, depthWrite: false, opacity: 0 }));
    sp.scale.set(2.4, 0.45, 1); sp.position.copy(P(lon, lat, H + 0.45)); scene.add(sp);
    city[n] = { dot, sp, pos: P(lon, lat, H) };
  }
  const CITY_SHOW = { // label visibility windows
    Berlin: [[0, 123]], Warsaw: [[0, 123]], London: [[0, 27], [113, 123]], Paris: [[0, 27], [113, 123]], Moscow: [[37, 50], [100, 113.5]], Rome: [[0, 10]],
    Munich: [[10, 27]], Prague: [[10, 38]], Vienna: [[27, 37.5]], Danzig: [[78, 88.5]], Gleiwitz: [[78, 88.5]], 'Wieluń': [[78, 88.5]], Kock: [[103, 113.5]],
    'Kraków': [[78, 88.5]], 'Lwów': [[100, 113.5]],
  };

  // character plaques: standing name cards, the documentary's "cast"
  const plaques = [];
  const plaque = (name, role, at, off, t0, t1) => {
    const c = labelCanvas([name, role], { w: 640, h: 200, bg: '#efe4c8', fg: '#1d1a14', size: 64, sub: 38, border: '#7a5b2c', subColor: '#6b4a1c' });
    const g = c.getContext('2d'); g.fillStyle = '#1d1a14';
    const card = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.69), new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.7, side: THREE.DoubleSide, transparent: true }));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), new THREE.MeshStandardMaterial({ color: '#b08a45', metalness: 0.8, roughness: 0.35 }));
    const grp = new THREE.Group(); grp.add(card, pole); card.position.y = 1.25; pole.position.y = 0.5;
    card.castShadow = true; pole.castShadow = true;
    const base = city[at].pos.clone().add(new THREE.Vector3(off[0], 0, off[1])); grp.position.copy(base); scene.add(grp);
    plaques.push({ grp, card, t0, t1 });
  };
  plaque('Adolf Hitler', 'Germany', 'Munich', [-3.8, 1.5], 11.0, 27.2);
  plaque('Neville Chamberlain', 'United Kingdom', 'Munich', [-1.3, 2.5], 11.6, 27.2);
  plaque('Édouard Daladier', 'France', 'Munich', [1.3, 2.5], 12.2, 27.2);
  plaque('Benito Mussolini', 'Italy', 'Munich', [3.8, 1.5], 12.8, 27.2);
  plaque('Joachim von Ribbentrop', 'German foreign minister', 'Moscow', [-8.5, 1.5], 38.6, 50.3);
  plaque('Vyacheslav Molotov', 'Soviet foreign minister', 'Moscow', [-4.2, 3.2], 39.3, 50.3);
  plaque('Joseph Stalin', 'present at the signing', 'Moscow', [0.0, 4.2], 40.0, 50.3);

  // invasion arrows: ribbons that grow along a curve
  const arrows = [];
  const arrow = (pts, color, t0, t1) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => P(x, y, H + 0.06)));
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.5, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = true; scene.add(m);
    arrows.push({ curve, m, t0, t1 });
  };
  const DEc = '#3c3f3a', SUc = '#c2382c';
  arrow([[15.8, 53.9], [17.2, 53.6], [18.6, 53.4], [19.6, 53.55]], DEc, 79.0, 84.5);   // 4th Army across the Corridor
  arrow([[20.6, 53.95], [20.7, 53.2], [21.0, 52.55]], DEc, 79.6, 85.5);                // 3rd Army from East Prussia
  arrow([[17.1, 51.4], [18.2, 51.6], [19.4, 51.75]], DEc, 80.2, 85.5);                 // 8th Army toward Łódź
  arrow([[18.4, 50.8], [19.3, 51.1], [20.3, 51.65], [20.9, 52.05]], DEc, 80.0, 86.0);  // 10th Army toward Warsaw
  arrow([[19.3, 49.35], [19.9, 49.85], [20.9, 50.2], [21.9, 50.25]], DEc, 80.6, 86.5); // 14th Army from Slovakia / Silesia
  arrow([[27.6, 53.6], [25.6, 53.3], [23.6, 53.0]], SUc, 101.5, 106.5);
  arrow([[27.3, 51.7], [25.5, 51.6], [24.0, 51.5]], SUc, 101.9, 106.8);
  arrow([[27.3, 49.4], [25.6, 49.6], [24.3, 49.8]], SUc, 102.3, 107.2);

  // pulse rings (Wieluń, Westerplatte, Warsaw, Kock)
  const rings = [];
  const ring = (at, color, t0, t1) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(city[at].pos).setY(H + 0.05); scene.add(m); rings.push({ m, t0, t1 });
  };
  ring('Wieluń', '#ff7a3a', 79, 88); ring('Danzig', '#ff7a3a', 79, 88); ring('Gleiwitz', '#ffd36b', 79, 88);
  ring('Warsaw', '#ffd36b', 106, 113.5); ring('Kock', '#ffd36b', 108.5, 113.5);
  ring('Prague', '#ffd36b', 28, 33); ring('Moscow', '#ff3b2a', 38, 46);

  // lights
  scene.add(new THREE.HemisphereLight('#c9d4dc', '#3a2a1a', 0.55));
  const key = new THREE.SpotLight('#ffe2b8', 900, 0, 0.55, 0.6, 1.6);
  key.position.set(-6, 34, 18); key.target.position.copy(P(19, 51)); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.camera.near = 10; key.shadow.camera.far = 80;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#8fb0d0', 0.35); fill.position.set(20, 10, -20); scene.add(fill);

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 400);
  // camera keyframes per segment: [t0, t1, from, to]; from/to = [lon, lat, dist, pitchDeg, yawDeg]
  const KEYS = [
    [0, 10.3, [15, 50, 52, 66, -4], [15.5, 50, 40, 60, 0]],
    [10.3, 27.4, [12.6, 49.0, 17, 52, -10], [13.6, 49.4, 13.5, 48, 4]],
    [27.4, 37.6, [16.2, 50.4, 19, 55, 6], [19, 51.2, 23, 58, -2]],
    [37.6, 50.4, [30, 53.8, 30, 55, 8], [22.5, 52.2, 20, 60, -4]],
    [78.2, 88.6, [19.2, 51.4, 22, 62, -6], [19.8, 52.0, 15, 50, 4]],
    [100.6, 113.6, [23.2, 52.2, 21, 58, 6], [21.6, 52.0, 16.5, 52, -4]],
    [113.6, 123, [20, 51.6, 18, 55, -4], [16, 51.0, 50, 68, 0]],
  ];
  const tmpT = new THREE.Vector3();

  function update(t) {
    // camera
    const k = KEYS.find((s) => t >= s[0] && t < s[1]) || KEYS[KEYS.length - 1];
    const e = ease((t - k[0]) / (k[1] - k[0]));
    const v = k[2].map((a, i) => lerp(a, k[3][i], e));
    tmpT.copy(P(v[0], v[1], 0));
    const pitch = v[3] * Math.PI / 180, yaw = v[4] * Math.PI / 180;
    camera.position.set(tmpT.x + Math.sin(yaw) * Math.cos(pitch) * v[2], Math.sin(pitch) * v[2], tmpT.z + Math.cos(yaw) * Math.cos(pitch) * v[2]);
    camera.lookAt(tmpT);

    // regions
    for (const r of regions) {
      let cur = r.own[0][1], prev = cur, kk = 1, lastT = -99;
      for (let i = 1; i < r.own.length; i++) if (t >= r.own[i][0]) { prev = r.own[i - 1][1]; cur = r.own[i][1]; lastT = r.own[i][0]; }
      kk = smooth((t - lastT) / 1.6);
      r.mesh.material.color.set(C[prev]).lerp(new THREE.Color(C[cur]), kk);
      const bump = lastT > 0 ? Math.sin(clamp((t - lastT) / 1.6) * Math.PI) : 0;
      r.mesh.scale.y = 1 + 1.6 * bump;
      let glow = 0;
      if (r.name === 'Sudetenland') glow = win(t, 13.5, 18.5, 0.8) * (0.5 + 0.5 * Math.sin(t * 5));
      if (r.name.startsWith('Poland') && t > 32.5 && t < 37.5) glow = win(t, 32.5, 37.5, 0.8) * 0.6;
      if ((r.name === 'United Kingdom' || r.name === 'France') && t > 32.5 && t < 37.5) glow = win(t, 32.5, 37.5, 0.8) * 0.5;
      r.mesh.material.emissive.set(r.name.startsWith('Poland') || r.name === 'Sudetenland' ? '#ffcf7a' : '#7fb2ff').multiplyScalar(glow * 0.45);
    }
    // lines
    const pk = smooth((t - 41) / 5);
    pact.m.material.opacity = t < 50.6 ? clamp((t - 41) / 0.6) : (t > 78 && t < 113.6 ? 0.35 : 0);
    pact.m.geometry.setDrawRange(0, Math.floor((t < 50.6 ? pk : 1) * pact.n / 3) * 3);
    const fk = smooth((t - 106.5) / 3);
    fin.m.material.opacity = t > 106.5 ? 1 : 0; fin.m.geometry.setDrawRange(0, Math.floor(fk * fin.n / 3) * 3);
    // city labels
    for (const [n, c] of Object.entries(city)) {
      const w = (CITY_SHOW[n] || []).reduce((a, [a0, a1]) => Math.max(a, win(t, a0, a1, 0.8)), 0);
      c.sp.material.opacity = w; c.sp.visible = w > 0.01;
      const d = camera.position.distanceTo(c.pos); const s = clamp(d / 18, 0.55, 2.4); c.sp.scale.set(2.4 * s, 0.45 * s, 1);
    }
    for (const p of plaques) {
      const a = smooth((t - p.t0) / 0.7) * smooth((p.t1 - t) / 0.5);
      const ds = clamp(camera.position.distanceTo(p.grp.position) / 16, 0.8, 2.2);
      p.grp.visible = a > 0.01; p.grp.scale.setScalar(Math.max(0.001, a * ds));
      p.card.quaternion.copy(camera.quaternion); // billboard the card, pole stays upright
    }
    for (const a of arrows) {
      const k2 = smooth((t - a.t0) / (a.t1 - a.t0));
      a.m.visible = k2 > 0.01 && t < 113.6;
      if (a.m.visible) { a.m.geometry.dispose(); a.m.geometry = ribbon(a.curve, k2, 0.22); }
    }
    for (const r of rings) {
      const ph = ((t - r.t0) % 1.6) / 1.6; const w = win(t, r.t0, r.t1, 0.5);
      r.m.material.opacity = w * (1 - ph); r.m.scale.setScalar(1 + ph * 4);
    }
  }
  return { scene, camera, update };
}

// flat ribbon with arrowhead along a curve, length fraction k
function ribbon(curve, k, w) {
  const n = 48, pos = [], idx = [];
  const L = Math.max(0.02, k);
  const head = 0.12;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * L * (1 - head * 0.6);
    const p = curve.getPointAt(Math.min(u, 1)), tg = curve.getTangentAt(Math.min(u, 1));
    const side = new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(w * (0.55 + 0.45 * (i / n)));
    pos.push(p.x + side.x, p.y, p.z + side.z, p.x - side.x, p.y, p.z - side.z);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const uB = L * (1 - head * 0.6), pB = curve.getPointAt(uB), tB = curve.getTangentAt(uB);
  const sB = new THREE.Vector3(-tB.z, 0, tB.x).normalize().multiplyScalar(w * 2.1);
  const tip = curve.getPointAt(Math.min(1, uB + 0.0001)).add(tB.clone().multiplyScalar(w * 3.2));
  const b = pos.length / 3;
  pos.push(pB.x + sB.x, pB.y, pB.z + sB.z, pB.x - sB.x, pB.y, pB.z - sB.z, tip.x, tip.y, tip.z);
  idx.push(b, b + 1, b + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
