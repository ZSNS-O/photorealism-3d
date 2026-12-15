// 1939 — How the Second World War began. Draft test film, Three.js r170 / WebGL2 only.
// All geometry here is procedural proxy geometry (see assets.json); no human figures are shown.
// Every animation is a pure function of time t (seconds) so frame capture is deterministic.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

const q = new URLSearchParams(location.search);
const W = Number(q.get('width') || 1280), H = Number(q.get('height') || 720);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 required');
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);

// ---------- helpers ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function camPath(cam, t, keys) { // keys: [{t, p:[...], l:[...]}]
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1]; const u = ease(clamp((t - a.t) / (b.t - a.t)));
  cam.position.set(lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u));
  cam.lookAt(lerp(a.l[0], b.l[0], u), lerp(a.l[1], b.l[1], u), lerp(a.l[2], b.l[2], u));
}
function canvasTex(w, h, draw, srgb = true, repeat = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noiseCanvas(ctx, w, h, seed, base, spread, blobs = 4000, size = 3) {
  const r = rng(seed); ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < blobs; i++) {
    const v = (r() - 0.5) * spread; ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    const s = r() * size + 0.5; ctx.fillRect(r() * w, r() * h, s, s);
  }
}
const smokeTex = canvasTex(256, 256, (ctx, w, h) => {
  const r = rng(7);
  for (let i = 0; i < 60; i++) {
    const x = w / 2 + (r() - 0.5) * w * 0.45, y = h / 2 + (r() - 0.5) * h * 0.45, rad = 30 + r() * 60;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
});
const glowTex = canvasTex(128, 128, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,230,180,0.6)'); g.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});
// Deterministic smoke system: each puff has birth time, origin, drift; evaluated purely from t.
class Smoke {
  constructor(scene, n, opts) {
    this.o = opts; this.sprites = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: smokeTex, color: opts.color || 0x55524e, transparent: true, depthWrite: false, opacity: 0, fog: true });
      const s = new THREE.Sprite(m); s.visible = false; scene.add(s); this.sprites.push(s);
    }
    this.r = rng(opts.seed || 3); this.puffs = [];
  }
  emit(time, origin, count, spread = 1, vel = [0, 1, 0]) {
    for (let i = 0; i < count; i++) this.puffs.push({ t0: time + this.r() * 0.6, o: origin.clone().add(v3((this.r() - .5) * spread, this.r() * spread * .5, (this.r() - .5) * spread)),
      v: v3(vel[0] + (this.r() - .5) * .6, vel[1] * (0.6 + this.r() * .8), vel[2] + (this.r() - .5) * .6), rot: this.r() * 6, s: 0.7 + this.r() * 0.8 });
  }
  update(t) {
    const { life = 8, size = 4, grow = 3, wind = [0.6, 0, 0], opacity = 0.8 } = this.o;
    this.sprites.forEach((s, i) => {
      const p = this.puffs[i]; if (!p || t < p.t0 || t > p.t0 + life) { s.visible = false; return; }
      const a = (t - p.t0) / life; s.visible = true;
      s.position.copy(p.o).addScaledVector(p.v, (t - p.t0) * (1 - a * 0.4)).add(v3(wind[0], wind[1], wind[2]).multiplyScalar((t - p.t0) * (t - p.t0) * 0.15));
      s.scale.setScalar(size * p.s * (0.4 + a * grow));
      s.material.rotation = p.rot + a * 0.6; s.material.opacity = opacity * Math.min(1, a * 8) * (1 - a) * (1 - a);
    });
  }
}
function textSprite(text, size = 64, color = '#2a2117') {
  const t = canvasTex(1024, 160, (ctx, w, h) => { ctx.font = `600 ${size}px Georgia, 'DejaVu Serif', serif`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(6.4, 1, 1); return s;
}
function skyEnv(scene, elevation, azimuth, turbidity = 6, rayleigh = 2, mie = 0.005) {
  const sky = new Sky(); sky.scale.setScalar(45000);
  const u = sky.material.uniforms; u.turbidity.value = turbidity; u.rayleigh.value = rayleigh; u.mieCoefficient.value = mie; u.mieDirectionalG.value = 0.85;
  const phi = THREE.MathUtils.degToRad(90 - elevation), th = THREE.MathUtils.degToRad(azimuth);
  const sun = new THREE.Vector3().setFromSphericalCoords(1, phi, th); u.sunPosition.value.copy(sun);
  const envScene = new THREE.Scene(); const s2 = sky.clone(); envScene.add(s2);
  scene.environment = pmrem.fromScene(envScene, 0, 1, 50000).texture;
  scene.add(sky); return { sky, sun };
}

// ---------- map of Europe (shared by shots 1, 3, 7, 8) ----------
const land = await (await fetch('./data/europe-land.json')).json();
const LON0 = 15, LAT0 = 50, K = 0.32;
const proj = (lon, lat) => [(lon - LON0) * Math.cos(LAT0 * Math.PI / 180) * K, -(lat - LAT0) * K];
const CITIES = { London: [-0.13, 51.51], Paris: [2.35, 48.86], Berlin: [13.40, 52.52], Warsaw: [21.01, 52.23], Moscow: [37.62, 55.75], Rome: [12.5, 41.9],
  Munich: [11.58, 48.14], Prague: [14.42, 50.08], Vienna: [16.37, 48.21], Danzig: [18.65, 54.35], Gleiwitz: [18.67, 50.29], 'Wieluń': [18.57, 51.22] };
function buildMap() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050403); scene.fog = new THREE.FogExp2(0x050403, 0.018);
  const woodTex = canvasTex(1024, 1024, (ctx, w, h) => {
    const r = rng(11); ctx.fillStyle = '#4a2c17'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 1) { const v = Math.sin(y * 0.05 + Math.sin(y * 0.007) * 6) * 0.5 + 0.5; ctx.fillStyle = `rgba(${30 + v * 30},${15 + v * 14},${6},${0.35})`; ctx.fillRect(0, y, w, 1); }
    for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.15})`; ctx.fillRect(r() * w, r() * h, r() * 60, 1); }
  }, true, [3, 3]);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0 }));
  table.rotation.x = -Math.PI / 2; table.position.y = -0.06; table.receiveShadow = true; scene.add(table);
  const paperTex = canvasTex(1024, 1024, (ctx, w, h) => noiseCanvas(ctx, w, h, 5, '#8d9a9b', 0.08, 30000, 2), true, [2, 2]);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(22, 13), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(1.0, 0, 0.6); sea.receiveShadow = true; scene.add(sea);
  // graticule lines printed on the sea paper
  const gpts = [];
  for (let lon = -10; lon <= 45; lon += 5) for (let lat = 34; lat < 66; lat += 1) { const a = proj(lon, lat), b = proj(lon, lat + 1); gpts.push(a[0], 0.004, a[1], b[0], 0.004, b[1]); }
  for (let lat = 35; lat <= 65; lat += 5) for (let lon = -12; lon < 46; lon += 1) { const a = proj(lon, lat), b = proj(lon + 1, lat); gpts.push(a[0], 0.004, a[1], b[0], 0.004, b[1]); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gpts, 3));
  scene.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x55605f, transparent: true, opacity: 0.5 })));
  const landTex = canvasTex(1024, 1024, (ctx, w, h) => noiseCanvas(ctx, w, h, 9, '#c9b48a', 0.12, 40000, 2), true, [3, 3]);
  const landMat = new THREE.MeshStandardMaterial({ map: landTex, roughness: 0.85, color: 0xffffff });
  const geos = [];
  for (const ring of land.rings) {
    const shape = new THREE.Shape(ring.map(([lo, la]) => { const p = proj(lo, la); return new THREE.Vector2(p[0], -p[1]); }));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); geos.push(g);
  }
  const landMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(geos), landMat);
  landMesh.castShadow = true; landMesh.receiveShadow = true; scene.add(landMesh);
  // warm hanging lamp + cool fill
  const lamp = new THREE.SpotLight(0xffd6a0, 900, 60, 0.6, 0.6, 2); lamp.position.set(2, 14, 4); lamp.target.position.set(2, 0, 0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; scene.add(lamp, lamp.target);
  scene.add(new THREE.HemisphereLight(0x8090a0, 0x201008, 0.25));
  // city pins & labels
  const pins = {}, labels = {};
  for (const [name, [lo, la]] of Object.entries(CITIES)) {
    const [x, z] = proj(lo, la);
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a1a12, emissive: 0x000000, roughness: 0.35, metalness: 0.2 });
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 12), mat); pin.position.set(x, 0.13, z); pin.castShadow = true;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12), new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 1, roughness: 0.3 }));
    stick.position.set(0, -0.065, 0); pin.add(stick); scene.add(pin); pins[name] = pin;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff3a20, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    halo.position.copy(pin.position); halo.scale.setScalar(0.6); scene.add(halo); pin.userData.halo = halo;
    const lab = textSprite(name, 84, '#1d150c'); lab.position.set(x, 0.08, z + 0.26); lab.scale.set(2.2, 0.34, 1); lab.material.opacity = 0; scene.add(lab); labels[name] = lab;
  }
  // animated red lines / arrows (grown by drawRange)
  const routes = [];
  function route(points, color = 0xb01010, radius = 0.025, arrow = true) {
    const curve = new THREE.CatmullRomCurve3(points.map(([lo, la, hgt = 0.08]) => { const p = proj(lo, la); return v3(p[0], hgt, p[1]); }));
    const geo = new THREE.TubeGeometry(curve, 120, radius, 8, false);
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.5 });
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; scene.add(mesh);
    let head = null;
    if (arrow) { head = new THREE.Mesh(new THREE.ConeGeometry(radius * 3.2, radius * 8, 16), mat); head.castShadow = true; scene.add(head); }
    const r = { curve, mesh, head, total: geo.index.count, set(f) {
      f = clamp(f); mesh.visible = f > 0.001; mesh.geometry.setDrawRange(0, Math.floor(this.total * f / 6) * 6);
      if (head) { head.visible = f > 0.02; const p = curve.getPointAt(Math.max(0.001, f)), d = curve.getTangentAt(Math.max(0.001, f));
        head.position.copy(p); head.quaternion.setFromUnitVectors(v3(0, 1, 0), d); } } };
    r.set(0); routes.push(r); return r;
  }
  const R = {
    pact: route([[13.4, 52.52, 0.13], [25, 56, 0.6], [37.62, 55.75, 0.13]], 0x6a0f0f, 0.018, false),
    // approximate line of the secret protocol (Narew–Vistula–San), schematic only
    split: route([[26.5, 55.5, 0.07], [22.0, 53.3, 0.07], [21.0, 52.2, 0.07], [21.8, 50.8, 0.07], [22.6, 49.3, 0.07]], 0x111111, 0.014, false),
    north: route([[19.5, 54.3], [20.5, 53.2], [21.0, 52.5]]),
    west: route([[15.5, 52.0], [17.5, 51.8], [19.8, 52.1]]),
    south: route([[19.5, 49.2], [20.6, 50.0], [21.2, 51.2]]),
    westAllies: route([[-0.13, 51.51, 0.13], [4, 53, 0.9], [13.0, 52.5, 0.13]], 0x1a3a8a, 0.022),
    westFrance: route([[2.35, 48.86, 0.13], [7.5, 50, 0.7], [12.8, 52.2, 0.13]], 0x1a3a8a, 0.022),
  };
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.05, 200);
  const city = (n) => { const [lo, la] = CITIES[n]; const [x, z] = proj(lo, la); return [x, 0, z]; };
  function lightPin(n, f, col = 0xff2a10) { const p = pins[n]; p.visible = f > 0.01; p.material.emissive.setHex(col); p.material.emissiveIntensity = f * 3; p.userData.halo.material.color.setHex(col); p.userData.halo.material.opacity = f * 0.9; labels[n].material.opacity = Math.max(labels[n].material.opacity, f); }
  function reset() { for (const n in pins) { pins[n].visible = false; pins[n].material.emissiveIntensity = 0; pins[n].userData.halo.material.opacity = 0; labels[n].material.opacity = 0; } for (const k in R) R[k].set(0); }
  return { scene, cam, R, city, lightPin, reset, pins, labels };
}
let MAP = null;
const getMap = () => (MAP ||= buildMap());

// ---------- shot builders ----------
function shotMapIntro() { // 0–16 s
  const m = getMap();
  const others = ['London', 'Paris', 'Rome', 'Warsaw', 'Moscow'];
  return { scene: m.scene, camera: m.cam, update(t) {
    m.reset();
    const B = m.city('Berlin');
    camPath(m.cam, t, [{ t: 0, p: [-2, 9, 9], l: [0.5, 0, 0] }, { t: 16, p: [0.8, 4.2, 4.6], l: [B[0] + 0.3, 0, B[2] + 0.3] }]);
    others.forEach((n, i) => { const f = smooth(1 + i * 0.5, 3 + i * 0.5, t); m.labels[n].material.opacity = f; m.pins[n].visible = f > 0.01; });
    m.lightPin('Berlin', smooth(5, 7, t)); m.lightPin('Vienna', smooth(11, 12.5, t), 0xff5a20);
  } };
}
function shotMunich() { // 16–30 s — Munich, September 1938: the agreement on a desk
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030302); scene.fog = new THREE.Fog(0x030302, 4, 14);
  const wood = canvasTex(1024, 1024, (ctx, w, h) => {
    const r = rng(21); ctx.fillStyle = '#3b2210'; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) { const v = Math.sin(x * 0.09 + Math.sin(x * 0.011) * 9) * .5 + .5; ctx.fillStyle = `rgba(${20 + v * 40},${10 + v * 20},4,0.4)`; ctx.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 3000; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * .12})`; ctx.fillRect(r() * w, r() * h, 1, r() * 80); }
  }, true, [2, 2]);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(4, 0.08, 2.4), new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  desk.position.y = -0.04; desk.receiveShadow = true; scene.add(desk);
  const doc = canvasTex(1240, 1754, (ctx, w, h) => {
    noiseCanvas(ctx, w, h, 31, '#e9e0cb', 0.05, 20000, 2);
    ctx.fillStyle = '#1b1712'; ctx.textAlign = 'center'; ctx.font = 'bold 54px "DejaVu Serif", Georgia, serif';
    ctx.fillText('AGREEMENT', w / 2, 200); ctx.font = '36px "DejaVu Serif", Georgia, serif';
    ctx.fillText('concluded at Munich, September 29, 1938,', w / 2, 270); ctx.fillText('between Germany, the United Kingdom, France and Italy.', w / 2, 320);
    ctx.textAlign = 'left'; ctx.font = '31px "DejaVu Serif", Georgia, serif';
    const body = 'Germany, the United Kingdom, France and Italy, taking into consideration the agreement, which has been already reached in principle for the cession to Germany of the Sudeten German territory, have agreed on the following terms and conditions governing the said cession and the measures consequent thereon, and by this agreement they each hold themselves responsible for the steps necessary to secure its fulfilment.';
    let y = 430, line = ''; for (const word of body.split(' ')) { if (ctx.measureText(line + word).width > w - 260) { ctx.fillText(line, 130, y); y += 48; line = ''; } line += word + ' '; } ctx.fillText(line, 130, y);
    y += 90; ['(1) The evacuation will begin on 1st October.', '(2) The United Kingdom, France and Italy agree that the', '     evacuation of the territory shall be completed by the', '     10th October ...'].forEach((s) => { ctx.fillText(s, 130, y); y += 48; });
    ctx.fillText('Munich, September 29, 1938.', 130, h - 330);
    ctx.strokeStyle = 'rgba(20,20,60,0.85)'; ctx.lineWidth = 3; const r = rng(4);
    for (let k = 0; k < 4; k++) { ctx.beginPath(); let x = 160 + (k % 2) * 520, yy = h - 230 + Math.floor(k / 2) * 110; ctx.moveTo(x, yy); for (let j = 0; j < 30; j++) { x += 9 + r() * 6; ctx.lineTo(x, yy + Math.sin(j * 1.3 + k) * 18 * r()); } ctx.stroke(); }
  });
  const paperMat = new THREE.MeshStandardMaterial({ map: doc, roughness: 0.92 });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.877, 1, 1), paperMat); sheet.rotation.x = -Math.PI / 2; sheet.rotation.z = 0.08; sheet.position.set(0, 0.004, 0); sheet.receiveShadow = true; scene.add(sheet);
  const blank = canvasTex(256, 256, (ctx, w, h) => noiseCanvas(ctx, w, h, 8, '#ddd3bb', 0.05, 3000, 2));
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.877), new THREE.MeshStandardMaterial({ map: blank, roughness: 0.95 }));
    s.rotation.x = -Math.PI / 2; s.rotation.z = -0.15 + i * 0.12; s.position.set(0.5 + i * 0.05, 0.001 + i * 0.0008, -0.15 - i * 0.04); s.receiveShadow = true; scene.add(s); }
  // fountain pen
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a650, metalness: 1, roughness: 0.25 });
  const pen = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.11, 32), lacquer); barrel.position.y = 0.055;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.0092, 0.06, 32), lacquer); cap.position.y = 0.14;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0094, 0.0094, 0.004, 32), gold); band.position.y = 0.112;
  const nib = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.025, 32), gold); nib.rotation.x = Math.PI; nib.position.y = -0.012;
  pen.add(barrel, cap, band, nib); pen.traverse((o) => o.castShadow = true); pen.rotation.z = Math.PI / 2 - 0.2; pen.rotation.y = 0.6; pen.position.set(0.3, 0.009, 0.32); scene.add(pen);
  // inkwell + blotter
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 1, thickness: 0.05, ior: 1.5 });
  const well = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.09), glass); well.position.set(-0.55, 0.035, -0.35); well.castShadow = true; scene.add(well);
  const ink = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.075), new THREE.MeshStandardMaterial({ color: 0x05060f, roughness: 0.1 })); ink.position.set(-0.55, 0.02, -0.35); scene.add(ink);
  // desk lamp light
  const lamp = new THREE.SpotLight(0xffcf90, 40, 8, 0.7, 0.7, 2); lamp.position.set(-0.9, 1.3, -0.5); lamp.target.position.set(0, 0, 0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0002; lamp.shadow.radius = 4; scene.add(lamp, lamp.target);
  scene.add(new THREE.HemisphereLight(0x6070a0, 0x100804, 0.08));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d3a22, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }));
  shade.position.set(-0.9, 1.35, -0.5); scene.add(shade);
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.01, 50);
  return { scene, camera: cam, update(t) {
    camPath(cam, t, [{ t: 0, p: [0.6, 0.55, 0.95], l: [0, 0, 0] }, { t: 8, p: [0.05, 0.42, 0.55], l: [0, 0, -0.05] }, { t: 14, p: [-0.05, 0.32, 0.42], l: [0, 0, 0.12] }]);
    pen.position.x = 0.3 - smooth(5, 9, t) * 0.08;
  } };
}

function shotPact() { // 30–44 s — map: Berlin–Moscow pact and schematic division line
  const m = getMap();
  return { scene: m.scene, camera: m.cam, update(t) {
    m.reset();
    const B = m.city('Berlin'), M = m.city('Moscow'), Wa = m.city('Warsaw');
    camPath(m.cam, t, [{ t: 0, p: [B[0] + 1, 6, 6], l: [(B[0] + M[0]) / 2, 0, B[2]] }, { t: 14, p: [Wa[0] - 0.4, 3.2, Wa[2] + 3.2], l: [Wa[0], 0, Wa[2]] }]);
    m.lightPin('Berlin', 1); m.lightPin('Moscow', smooth(0.5, 2, t)); m.R.pact.set(smooth(1.5, 5, t));
    m.R.split.set(smooth(7, 10.5, t)); m.lightPin('Warsaw', smooth(10.5, 12, t), 0xffffff);
  } };
}

function shotGleiwitz() { // 44–58 s — night: the wooden radio tower at Gleiwitz
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x02040a); scene.fog = new THREE.FogExp2(0x03050b, 0.006);
  const r = rng(44);
  // stars
  const sp = []; for (let i = 0; i < 3000; i++) { const th = r() * Math.PI * 2, ph = r() * 1.2; sp.push(Math.sin(ph) * Math.cos(th) * 900, Math.cos(ph) * 900, Math.sin(ph) * Math.sin(th) * 900); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xc0c8ff, size: 1.3, sizeAttenuation: false, fog: false })));
  const groundTex = canvasTex(1024, 1024, (ctx, w, h) => noiseCanvas(ctx, w, h, 45, '#3a3c2a', 0.25, 60000, 3), true, [40, 40]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // tower: ~111 m tall square larch lattice (Gliwice Radio Tower). Proxy geometry from published height & photos.
  const larch = new THREE.MeshStandardMaterial({ color: 0x9a7a56, roughness: 0.85 });
  const beams = []; const Ht = 111, b0 = 6.0, b1 = 1.2;
  const half = (y) => lerp(b0, b1, y / Ht);
  const corner = (y, i) => { const h = half(y), s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i]; return v3(s[0] * h, y, s[1] * h); };
  const beam = (a, b, th) => beams.push({ a, b, th });
  const step = 4.5;
  for (let y = 0; y < Ht; y += step) for (let i = 0; i < 4; i++) {
    const y2 = Math.min(Ht, y + step);
    beam(corner(y, i), corner(y2, i), 0.45);
    beam(corner(y2, i), corner(y2, (i + 1) % 4), 0.22);
    beam(corner(y, i), corner(y2, (i + 1) % 4), 0.16); beam(corner(y, (i + 1) % 4), corner(y2, i), 0.16);
  }
  const box = new THREE.BoxGeometry(1, 1, 1); const inst = new THREE.InstancedMesh(box, larch, beams.length);
  const mtx = new THREE.Matrix4(), qq = new THREE.Quaternion();
  beams.forEach((bm, i) => { const d = bm.b.clone().sub(bm.a), len = d.length(); qq.setFromUnitVectors(v3(0, 1, 0), d.normalize());
    mtx.compose(bm.a.clone().add(bm.b).multiplyScalar(0.5), qq, v3(bm.th, len, bm.th)); inst.setMatrixAt(i, mtx); });
  inst.castShadow = true; inst.receiveShadow = true; scene.add(inst);
  // station building with lit windows
  const wallTex = canvasTex(512, 256, (ctx, w, h) => { noiseCanvas(ctx, w, h, 46, '#6e6458', 0.2, 8000, 2);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i === 2 || i === 3 ? '#ffd890' : '#1a1a20'; ctx.fillRect(30 + i * 80, 90, 40, 70); } });
  const emiss = canvasTex(512, 256, (ctx, w, h) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); for (const i of [2, 3]) { ctx.fillStyle = '#ffc878'; ctx.fillRect(30 + i * 80, 90, 40, 70); } });
  const bmat = new THREE.MeshStandardMaterial({ map: wallTex, emissiveMap: emiss, emissive: 0xffffff, emissiveIntensity: 2, roughness: 0.9 });
  const bld = new THREE.Mesh(new THREE.BoxGeometry(24, 7, 10), [bmat, bmat, new THREE.MeshStandardMaterial({ color: 0x3a2e28 }), bmat, bmat, bmat]);
  bld.position.set(-22, 3.5, 12); bld.castShadow = bld.receiveShadow = true; scene.add(bld);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.5, 4, 4, 1), new THREE.MeshStandardMaterial({ color: 0x4a2a22, roughness: 0.8 }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.7, 1, 0.75); roof.position.set(-22, 9, 12); roof.castShadow = true; scene.add(roof);
  const winLight = new THREE.PointLight(0xffb060, 300, 40, 2); winLight.position.set(-14, 3.5, 18); scene.add(winLight);
  // moon + a lamp-post light on the tower foot
  const moon = new THREE.DirectionalLight(0x8fa0d8, 0.9); moon.position.set(-60, 120, -80); moon.castShadow = true;
  Object.assign(moon.shadow.camera, { left: -70, right: 70, top: 130, bottom: -10, far: 400 }); moon.shadow.mapSize.set(2048, 2048); scene.add(moon);
  scene.add(new THREE.HemisphereLight(0x334477, 0x080808, 0.4));
  const flood = new THREE.SpotLight(0xffd2a0, 90000, 300, 0.5, 0.7, 2); flood.position.set(-10, 1, 26); flood.target.position.set(0, 45, 0); flood.castShadow = true; scene.add(flood, flood.target);
  const redLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff2010, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  redLight.position.set(0, Ht + 1, 0); redLight.scale.setScalar(5); scene.add(redLight);
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.5, 2000);
  return { scene, camera: cam, update(t) {
    camPath(cam, t, [{ t: 0, p: [30, 2.2, 55], l: [-6, 8, 6] }, { t: 7, p: [22, 2.0, 38], l: [0, 40, 0] }, { t: 14, p: [16, 1.8, 30], l: [0, 85, 0] }]);
    redLight.material.opacity = 0.5 + 0.5 * (Math.sin(t * 3) > 0 ? 1 : 0.2);
    winLight.intensity = 300 * (t > 9 && t < 9.15 || t > 10.2 && t < 10.3 ? 4 : 1); // muzzle-like flicker of the staged raid
  } };
}

// battleship proxy: Schleswig-Holstein (Deutschland class, ~127 m; two funnels after the 1930s refit)
function makeBattleship() {
  const g = new THREE.Group(); const grey = new THREE.MeshStandardMaterial({ color: 0x5d6266, roughness: 0.7, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.6, metalness: 0.3 });
  const hullShape = new THREE.Shape(); const L = 63, B = 11;
  hullShape.moveTo(L, 0); hullShape.quadraticCurveTo(L * 0.55, B, 0, B); hullShape.lineTo(-L * 0.75, B); hullShape.quadraticCurveTo(-L, B * 0.9, -L, 0);
  hullShape.quadraticCurveTo(-L, -B * 0.9, -L * 0.75, -B); hullShape.lineTo(0, -B); hullShape.quadraticCurveTo(L * 0.55, -B, L, 0);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: 8, bevelEnabled: false, curveSegments: 16 }), grey);
  hull.rotation.x = -Math.PI / 2; hull.position.y = -3; hull.scale.set(1, 1, 1); g.add(hull);
  const boot = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: 1, bevelEnabled: false, curveSegments: 16 }), dark); boot.rotation.x = -Math.PI / 2; boot.position.y = -3.4; boot.scale.set(1.0, 1.0, 1); g.add(boot);
  const box = (w, h, d, x, y, z, m = grey) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  box(60, 3.5, 16, -4, 6.7, 0); box(14, 4, 10, 18, 10.5, 0); box(8, 3, 7, 18, 14, 0); box(10, 3, 9, -26, 10, 0);
  for (const [x, r] of [[6, 2.4], [-5, 2.0]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, 12, 24), grey); f.scale.z = 0.7; f.position.set(x, 14.5, 0); g.add(f);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.8, 24), dark); cap.scale.z = 0.7; cap.position.set(x, 20.7, 0); g.add(cap); g.userData['funnel' + x] = v3(x, 21, 0); }
  for (const [x, dir] of [[32, 1], [-40, -1]]) { const tur = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 3.2, 24), grey); tur.position.set(x, 6.5, 0); g.add(tur);
    for (const z of [-1.2, 1.2]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 11, 12), dark); bar.rotation.z = -dir * (Math.PI / 2 - 0.08); bar.position.set(x + dir * 7.5, 7.2, z); g.add(bar); }
    g.userData['muzzle' + dir] = v3(x + dir * 13.5, 7.9, 0); }
  for (const x of [22, -30]) { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 30, 8), dark); mast.position.set(x, 20, 0); g.add(mast); }
  for (let i = 0; i < 7; i++) for (const z of [-8.3, 8.3]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 4, 8), dark); c.rotation.x = Math.PI / 2; c.position.set(-20 + i * 6, 3, z + Math.sign(z) * 1.2); g.add(c); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
function makeOcean(scene, size = 3000) {
  const geo = new THREE.PlaneGeometry(size, size, 220, 220); geo.rotateX(-Math.PI / 2);
  const nrm = canvasTex(512, 512, (ctx, w, h) => { const img = ctx.createImageData(w, h); const r = rng(99);
    const waves = Array.from({ length: 24 }, () => ({ kx: Math.round((r() - .5) * 30), ky: Math.round((r() - .5) * 30), a: r() * 0.5 + 0.2, p: r() * 6.28 }));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let dx = 0, dy = 0;
      for (const wv of waves) { const ph = (wv.kx * x / w + wv.ky * y / h) * 6.283 + wv.p; const c = Math.cos(ph) * wv.a; dx += c * wv.kx * 0.02; dy += c * wv.ky * 0.02; }
      const i = (y * w + x) * 4; img.data[i] = 128 + clamp(dx, -1, 1) * 127; img.data[i + 1] = 128 + clamp(dy, -1, 1) * 127; img.data[i + 2] = 255; img.data[i + 3] = 255; }
    ctx.putImageData(img, 0, 0); }, false, [400, 400]);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x0b1a22, roughness: 0.08, metalness: 0, normalMap: nrm, normalScale: new THREE.Vector2(0.12, 0.12), envMapIntensity: 1.0, ior: 1.33, specularIntensity: 1 });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; scene.add(mesh);
  const base = geo.attributes.position.array.slice();
  const W8 = [[0.035, 0.7, 0.3, 1.1], [0.06, -0.2, 1.0, 0.6], [0.11, 0.9, -0.4, 0.3], [0.19, -0.6, -0.8, 0.15]];
  return { mesh, update(t) { const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const x = base[i], z = base[i + 2]; let y = 0, ox = 0, oz = 0;
      for (const [k, dx, dz, a] of W8) { const ph = k * (dx * x + dz * z) - Math.sqrt(9.8 * k) * t; y += a * Math.sin(ph); ox += a * 0.6 * dx * Math.cos(ph); oz += a * 0.6 * dz * Math.cos(ph); }
      p[i] = x - ox; p[i + 1] = y; p[i + 2] = z - oz; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); nrm.offset.set(t * 0.004, t * 0.002); } };
}
function shotWesterplatte() { // 58–76 s — 04:45, 1 September 1939
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x8a8f99, 0.0014);
  const { sun } = skyEnv(scene, 0.6, 75, 9, 2.2, 0.006); scene.environmentIntensity = 0.9;
  const ocean = makeOcean(scene);
  const ship = makeBattleship(); ship.rotation.y = 0.35; ship.position.set(-30, 0, -40); scene.add(ship);
  // Westerplatte shore: low wooded peninsula on the left, harbour buildings far behind
  const shoreTex = canvasTex(512, 512, (ctx, w, h) => noiseCanvas(ctx, w, h, 58, '#1d2418', 0.3, 30000, 4), true, [20, 4]);
  const shore = new THREE.Mesh(new THREE.BoxGeometry(900, 6, 80), new THREE.MeshStandardMaterial({ map: shoreTex, roughness: 1 })); shore.position.set(-200, 0, -420); shore.rotation.y = 0.2; scene.add(shore);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x18221a, roughness: 1 }); const tg = new THREE.ConeGeometry(4, 16, 7); const r = rng(5);
  const trees = new THREE.InstancedMesh(tg, treeMat, 400); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 400; i++) { const x = -560 + r() * 700, z = -420 + (r() - .5) * 60 + (x + 200) * -0.2; const s = 0.7 + r() * 0.8; m4.compose(v3(x, 8 * s + 2, z), new THREE.Quaternion(), v3(s, s, s)); trees.setMatrixAt(i, m4); }
  scene.add(trees);
  const light = new THREE.DirectionalLight(0xffb48a, 1.4); light.position.copy(sun).multiplyScalar(500); light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -120, right: 120, top: 80, bottom: -40, far: 1500 }); light.shadow.mapSize.set(2048, 2048); scene.add(light);
  const flash = new THREE.PointLight(0xffa040, 0, 600, 1.5); scene.add(flash);
  const flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd090, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); scene.add(flashSprite);
  const shoreFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff7a30, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); shoreFlash.scale.setScalar(60); scene.add(shoreFlash);
  const smoke = new Smoke(scene, 220, { life: 12, size: 9, grow: 4, wind: [1.2, 0.2, 0.3], opacity: 0.7, color: 0x6e6a66, seed: 12 });
  const shoreSmoke = new Smoke(scene, 160, { life: 14, size: 26, grow: 3, wind: [0.8, 0.3, 0], opacity: 0.6, color: 0x3c3834, seed: 13 });
  ship.updateMatrixWorld(true); const muzzle = ship.userData['muzzle1'].clone().applyMatrix4(ship.matrixWorld);
  const funnel = ship.userData['funnel6'].clone().applyMatrix4(ship.matrixWorld);
  const shots = [4.0, 4.6, 9.2, 9.8, 14.0];
  shots.forEach((s, i) => { smoke.emit(s, muzzle, 14, 5, [6, 2, -2]); shoreSmoke.emit(s + 1.4, v3(-260 + i * 25, 6, -410), 18, 30, [0, 4, 0]); });
  for (let i = 0; i < 30; i++) smoke.emit(-12 + i * 1, funnel, 1, 1.5, [1.5, 3, 0]);
  const cam = new THREE.PerspectiveCamera(36, W / H, 0.5, 6000);
  const hit = shots.map((s) => s + 1.4);
  return { scene, camera: cam, update(t) {
    ocean.update(t);
    ship.position.y = Math.sin(t * 0.5) * 0.3; ship.rotation.z = Math.sin(t * 0.4) * 0.006;
    camPath(cam, t, [{ t: 0, p: [70, 3.5, 60], l: [-30, 8, -40] }, { t: 18, p: [45, 4.5, 30], l: [-60, 6, -120] }]);
    cam.position.y += Math.sin(t * 0.7) * 0.15;
    let f = 0, j = 0; for (const s of shots) { const d = t - s; if (d >= 0 && d < 0.6) f = Math.max(f, Math.exp(-d * 9)); }
    for (const s of hit) { const d = t - s; if (d >= 0 && d < 1.5) j = Math.max(j, Math.exp(-d * 3)); }
    flash.position.copy(muzzle); flash.intensity = f * 3e5; flashSprite.position.copy(muzzle); flashSprite.scale.setScalar(25 + f * 20); flashSprite.material.opacity = f;
    shoreFlash.position.set(-250, 12, -405); shoreFlash.material.opacity = j * 0.9;
    smoke.update(t); shoreSmoke.update(t);
  } };
}

// dive bomber proxy (Ju 87 silhouette: inverted gull wing, fixed spatted gear)
function makeDiveBomber() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x3d4635, roughness: 0.6, metalness: 0.3 }); const under = new THREE.MeshStandardMaterial({ color: 0x7c8a95, roughness: 0.6, metalness: 0.3 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 8.5, 6, 16), m); fus.rotation.z = Math.PI / 2; g.add(fus);
  const can = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.6, 4, 12), new THREE.MeshPhysicalMaterial({ color: 0x223344, roughness: 0.05, metalness: 0.5 })); can.rotation.z = Math.PI / 2; can.position.set(0.8, 0.7, 0); g.add(can);
  for (const s of [-1, 1]) {
    const inner = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 3.6), m); inner.position.set(1, -0.55, s * 1.9); inner.rotation.x = s * 0.22; g.add(inner);
    const outer = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 4.6), m); outer.position.set(0.9, -0.55, s * 5.9); outer.rotation.x = -s * 0.12; g.add(outer);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.4), m); leg.position.set(1.4, -1.5, s * 2.6); g.add(leg);
    const spat = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 4, 10), m); spat.rotation.z = Math.PI / 2; spat.position.set(1.4, -2.3, s * 2.6); g.add(spat);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 2.4), m); tp.position.set(-4.2, 0.2, s * 1.4); g.add(tp);
  }
  const fin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.12), m); fin.position.set(-4.4, 1.1, 0); g.add(fin);
  const prop = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.25, side: THREE.DoubleSide })); prop.rotation.y = Math.PI / 2; prop.position.x = 5.1; g.add(prop);
  g.traverse((o) => { if (o.isMesh && o.material !== prop.material) o.castShadow = true; }); g.userData.under = under; return g;
}
function makeTown(scene, seed, n = 160, spread = 220, z0 = -150) {
  const r = rng(seed); const wallM = new THREE.MeshStandardMaterial({ color: 0xb8ab94, roughness: 0.9 }); const roofM = new THREE.MeshStandardMaterial({ color: 0x7a3a26, roughness: 0.8 });
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallM, n); const roofs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.01, 0.75, 1, 4, 1).rotateY(Math.PI / 4), roofM, n);
  const m = new THREE.Matrix4(), q1 = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const w = 8 + r() * 8, d = 7 + r() * 5, h = 6 + r() * 6, x = (r() - .5) * spread, z = z0 - r() * 160; q1.setFromAxisAngle(v3(0, 1, 0), Math.round(r()) * Math.PI / 2 + (r() - .5) * 0.1);
    m.compose(v3(x, h / 2, z), q1, v3(w, h, d)); walls.setMatrixAt(i, m); m.compose(v3(x, h + 2.5, z), q1, v3(w * 1.35, 5, d * 1.35)); roofs.setMatrixAt(i, m); }
  walls.castShadow = roofs.castShadow = walls.receiveShadow = roofs.receiveShadow = true; scene.add(walls, roofs);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(8, 34, 8), wallM); tower.position.set(30, 17, z0 - 70); tower.castShadow = true; scene.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(6, 18, 4), roofM); spire.rotation.y = Math.PI / 4; spire.position.set(30, 43, z0 - 70); spire.castShadow = true; scene.add(spire);
}
function fieldGround(scene, color = '#4c5233', rep = 120) {
  const tex = canvasTex(1024, 1024, (ctx, w, h) => noiseCanvas(ctx, w, h, 77, color, 0.22, 90000, 3), true, [rep, rep]);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); return g;
}
function shotWielun() { // 76–90 s — dawn raid on Wieluń
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xb49a86, 0.0022);
  const { sun } = skyEnv(scene, 2.5, 95, 8, 2.5, 0.008); scene.environmentIntensity = 0.8;
  fieldGround(scene, '#55573a'); makeTown(scene, 31);
  const light = new THREE.DirectionalLight(0xffc49a, 2.2); light.position.copy(sun).multiplyScalar(600); light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, far: 2000 }); light.shadow.mapSize.set(2048, 2048); scene.add(light);
  const planes = [0, 1, 2].map(() => { const p = makeDiveBomber(); scene.add(p); return p; });
  const smoke = new Smoke(scene, 240, { life: 16, size: 30, grow: 3.5, wind: [1.5, 0.6, 0], opacity: 0.75, color: 0x2f2b28, seed: 21 });
  const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff6a20, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); scene.add(fire);
  const fireLight = new THREE.PointLight(0xff7a30, 0, 500, 1.5); scene.add(fireLight);
  const blasts = [[6.2, v3(-20, 5, -230)], [7.0, v3(40, 5, -260)], [8.1, v3(5, 5, -210)], [10.5, v3(-60, 5, -280)], [11.3, v3(70, 5, -240)]];
  for (const [s, p] of blasts) smoke.emit(s, p, 40, 25, [0, 9, 0]);
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.5, 8000);
  return { scene, camera: cam, update(t) {
    camPath(cam, t, [{ t: 0, p: [0, 2.0, 40], l: [30, 60, -150] }, { t: 7, p: [0, 2.2, 36], l: [0, 25, -200] }, { t: 14, p: [0, 2.6, 30], l: [-5, 18, -220] }]);
    planes.forEach((p, i) => { const tt = t - 1.0 - i * 1.3; // dive from high right toward the town, then pull out
      const x = 110 - tt * 30 - i * 14, y = Math.max(45, 170 - tt * 32 + Math.max(0, tt - 4.2) ** 2 * 12), z = -40 - tt * 18 - i * 9;
      p.position.set(x, y, z); const pitch = tt < 4.2 ? -1.0 : -1.0 + Math.min(1.1, (tt - 4.2) * 0.6);
      p.rotation.set(0, Math.PI + 0.45, 0); p.rotateZ(pitch); p.visible = tt > -1 && tt < 10; });
    let e = 0; let pos = blasts[0][1]; for (const [s, p] of blasts) { const d = t - s; if (d >= 0 && d < 2.5) { const k = Math.exp(-d * 2.2); if (k > e) { e = k; pos = p; } } }
    fire.position.copy(pos); fire.scale.setScalar(70); fire.material.opacity = e; fireLight.position.copy(pos); fireLight.intensity = e * 4e5;
    smoke.update(t);
  } };
}

function makeTank() { // light tank proxy (Panzer I/II class silhouette)
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x3e4240, roughness: 0.75, metalness: 0.35 }); const tr = new THREE.MeshStandardMaterial({ color: 0x24221f, roughness: 0.9, metalness: 0.4 });
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(4.0, 0.9, 1.9), m, 0, 1.15, 0);
  const glacis = add(new THREE.BoxGeometry(1.0, 0.6, 1.9), m, 2.05, 1.05, 0); glacis.rotation.z = -0.6;
  add(new THREE.BoxGeometry(2.4, 0.6, 1.5), m, -0.3, 1.9, 0);
  add(new THREE.CylinderGeometry(0.62, 0.7, 0.65, 8), m, 0.2, 2.5, -0.15);
  const gun = add(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), tr, 0.95, 2.5, -0.15); gun.rotation.z = Math.PI / 2;
  const wheels = [];
  for (const z of [-1.05, 1.05]) { add(new THREE.BoxGeometry(4.3, 0.95, 0.42), tr, 0, 0.55, z);
    for (let i = 0; i < 5; i++) { const w = add(new THREE.CylinderGeometry(0.36, 0.36, 0.46, 14), m, -1.6 + i * 0.8, 0.42, z); w.rotation.x = Math.PI / 2; wheels.push(w); } }
  // white national cross outline on the hull side was used in 1939; kept as a plain grey panel here to avoid insignia
  g.userData.wheels = wheels; return g;
}
function shotBorder() { // 90–104 s — the border is crossed
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xc7c2b8, 0.004);
  const { sun } = skyEnv(scene, 6, 110, 10, 1.8, 0.01); scene.environmentIntensity = 0.9;
  fieldGround(scene, '#5e5f3c');
  const roadTex = canvasTex(512, 512, (ctx, w, h) => noiseCanvas(ctx, w, h, 88, '#7a6a52', 0.3, 30000, 3), true, [2, 60]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 1200), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; scene.add(road);
  // barrier: striped pole, raised on its post
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.7 })); post.position.set(5.2, 0.7, -25); post.castShadow = true; scene.add(post);
  const stripe = canvasTex(512, 32, (ctx, w, h) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#b4201c' : '#eae4d4'; ctx.fillRect(i * w / 8, 0, w / 8, h); } });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 9, 16), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 }));
  const hinge = new THREE.Group(); hinge.position.set(5.2, 1.3, -25); hinge.add(pole); pole.position.y = 4.5; hinge.rotation.z = 0.35; pole.castShadow = true; scene.add(hinge);
  const r = rng(90); const treeM = new THREE.MeshStandardMaterial({ color: 0x27331f, roughness: 1 }); const trunkM = new THREE.MeshStandardMaterial({ color: 0x3a2c20 });
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(4, 1), treeM, 260); const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, 6), trunkM, 260); const mm = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) { const side = r() > 0.5 ? 1 : -1; const x = side * (25 + r() * 300), z = -100 - r() * 600, s = 0.8 + r() * 0.9;
    mm.compose(v3(x, 7 * s, z), new THREE.Quaternion(), v3(s, s * 1.3, s)); crowns.setMatrixAt(i, mm); mm.compose(v3(x, 3 * s, z), new THREE.Quaternion(), v3(s, s, s)); trunks.setMatrixAt(i, mm); }
  crowns.castShadow = trunks.castShadow = true; scene.add(crowns, trunks);
  const light = new THREE.DirectionalLight(0xffd8b0, 2.6); light.position.copy(sun).multiplyScalar(400); light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 1200 }); light.shadow.mapSize.set(2048, 2048); light.shadow.bias = -0.0005; scene.add(light, light.target);
  const tanks = [0, 1, 2, 3].map(() => { const tk = makeTank(); tk.rotation.y = -Math.PI / 2; scene.add(tk); return tk; });
  const dust = new Smoke(scene, 260, { life: 6, size: 3.5, grow: 3, wind: [0.8, 0.1, 0], opacity: 0.45, color: 0xa89878, seed: 33 });
  const pos = (i, t) => -95 + t * 7.5 - i * 16; // z of each tank (moving toward +z)
  for (let i = 0; i < 4; i++) for (let k = 0; k < 60; k++) { const tk = k * 0.25 - 2; dust.emit(tk, v3(0, 0.5, pos(i, tk) - 2.6), 1, 1.5, [0, 0.4, -0.8]); }
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.2, 5000);
  return { scene, camera: cam, update(t) {
    tanks.forEach((tk, i) => { const z = pos(i, t); tk.position.set(i % 2 ? 0.4 : -0.4, Math.abs(Math.sin(t * 9 + i)) * 0.02, z); tk.userData.wheels.forEach((w) => w.rotation.y = t * 7.5 / 0.36);
      tk.rotation.x = Math.sin(t * 2 + i) * 0.006; });
    light.target.position.set(0, 0, pos(0, t)); light.position.copy(sun).multiplyScalar(400).add(light.target.position);
    camPath(cam, t, [{ t: 0, p: [9, 1.4, 14], l: [0, 1.5, -40] }, { t: 14, p: [7.5, 1.6, 18], l: [0, 1.3, 0] }]);
    dust.update(t);
  } };
}

function shotWar() { // 104–120 s — map: Britain and France declare war
  const m = getMap();
  return { scene: m.scene, camera: m.cam, update(t) {
    m.reset();
    const Wa = m.city('Warsaw'), P = m.city('Paris');
    camPath(m.cam, t, [{ t: 0, p: [Wa[0] - 0.5, 3.4, Wa[2] + 3.4], l: [Wa[0], 0, Wa[2]] }, { t: 7, p: [(P[0] + Wa[0]) / 2, 7.5, 7.5], l: [(P[0] + Wa[0]) / 2, 0, P[2] - 1] }, { t: 16, p: [(P[0] + Wa[0]) / 2, 11, 10], l: [(P[0] + Wa[0]) / 2, 0, -0.5] }]);
    m.R.north.set(1); m.R.west.set(1); m.R.south.set(1); m.R.split.set(1);
    m.lightPin('Berlin', 1); m.lightPin('Warsaw', 1, 0xffffff);
    m.lightPin('London', smooth(4, 5.5, t), 0x3a6aff); m.lightPin('Paris', smooth(5, 6.5, t), 0x3a6aff);
    m.R.westAllies.set(smooth(6, 9.5, t)); m.R.westFrance.set(smooth(6.5, 10, t));
  } };
}

// ---------- edit (frame-accurate shot ledger, 24 fps) ----------
const SHOTS = [
  { id: 'S01_europe', start: 0, end: 16, make: shotMapIntro },
  { id: 'S02_munich', start: 16, end: 30, make: shotMunich },
  { id: 'S03_pact', start: 30, end: 44, make: shotPact },
  { id: 'S04_gleiwitz', start: 44, end: 58, make: shotGleiwitz },
  { id: 'S05_westerplatte', start: 58, end: 76, make: shotWesterplatte },
  { id: 'S06_wielun', start: 76, end: 90, make: shotWielun },
  { id: 'S07_border', start: 90, end: 104, make: shotBorder },
  { id: 'S08_war', start: 104, end: 120, make: shotWar },
];
const gradePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, fade: { value: 1 }, time: { value: 0 }, grain: { value: 0.05 }, sat: { value: 0.75 }, warm: { value: 0.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float fade, time, grain, sat, warm; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time*17.0) * 43758.5453); }
    void main(){ vec2 d=vUv-0.5; vec3 c=texture2D(tDiffuse,vUv).rgb;
      float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,sat); c*=vec3(1.0+warm*0.06,1.0,1.0-warm*0.08);
      c*=1.0-dot(d,d)*0.9; c+= (h(gl_FragCoord.xy)-0.5)*grain; gl_FragColor=vec4(c*fade,1.0); }`,
});
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W, H);
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
composer.addPass(renderPass); composer.addPass(new OutputPass()); composer.addPass(gradePass);
let active = null, activeId = null;
window.SHOTS = SHOTS.map(({ id, start, end }) => ({ id, start, end }));
window.renderFrame = (t) => {
  const s = SHOTS.find((x) => t >= x.start && t < x.end) || SHOTS[SHOTS.length - 1];
  if (activeId !== s.id) { active = s.make(); activeId = s.id; renderer.shadowMap.needsUpdate = true; }
  const lt = t - s.start; active.update(lt);
  const fadeIn = s.start === 0 ? smooth(0, 1.5, lt) : smooth(0, 0.5, lt), fadeOut = s.end === 120 ? 1 - smooth(s.end - s.start - 2, s.end - s.start, lt) : 1 - smooth(s.end - s.start - 0.5, s.end - s.start, lt);
  gradePass.uniforms.fade.value = fadeIn * fadeOut; gradePass.uniforms.time.value = t;
  gradePass.uniforms.warm.value = ['S05_westerplatte', 'S06_wielun', 'S07_border'].includes(s.id) ? 0.5 : 0.2;
  renderPass.scene = active.scene; renderPass.camera = active.camera; active.camera.aspect = W / H; active.camera.updateProjectionMatrix();
  composer.render();
  return { shot: s.id, local: lt, webgl2: renderer.capabilities.isWebGL2, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
};
window.filmReady = true;
