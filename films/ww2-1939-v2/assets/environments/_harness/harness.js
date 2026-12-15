// Render harness: one consistent neutral Poly Haven CC0 HDRI (etzwihl_2k) and one exposure for every hero.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { SHOTS, ASSETS, RIG } from './shots.js';

const EXPOSURE = 1.0; // identical for every hero
const HDRI = '/assets/local/ww2/hdris/polyhaven/etzwihl/etzwihl_2k.hdr';
let renderer, pmremTarget, hdr; const built = {}; const kit = {};

async function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(1280, 720);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = EXPOSURE;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  hdr = await new RGBELoader().loadAsync(HDRI); hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); pmremTarget = pm.fromEquirectangular(hdr); pm.dispose();
  window.__info = { three: THREE.REVISION, gl: renderer.getContext().getParameter(renderer.getContext().VERSION), hdri: HDRI, exposure: EXPOSURE, twilight_exposure: TW_EXPOSURE, isWebGL2: renderer.capabilities.isWebGL2 };
  return window.__info;
}

// Pre-dawn civil twilight (S05/S06/S07): sun about -2.5 deg below the horizon. Procedural linear-HDR sky (no photo), cool zenith,
// weak pale-orange glow on the eastern horizon, dark ground; no sun disc, no hard shadows. Same exposure for every twilight shot.
const TW_EXPOSURE = 3.0; let twTarget;
function twilightEnv() {
  if (twTarget) return twTarget;
  const w = 512, h = 256, d = new Float32Array(w * h * 4);
  const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const el = (0.5 - (y + 0.5) / h) * Math.PI; // -90..90 deg
    const az = ((x + 0.5) / w) * 2 * Math.PI;  // glow centred on azimuth 1.5pi (three.js equirect, matches dir below)
    const glow = Math.pow(0.5 + 0.5 * Math.cos(az - 1.5 * Math.PI), 3);
    const e = Math.max(0, el) / (Math.PI / 2);
    const zen = [0.018, 0.032, 0.085], mid = [0.06, 0.085, 0.17], hor = [0.15 + 0.22 * glow, 0.16 + 0.13 * glow, 0.22 + 0.06 * glow];
    let c = e < 0.25 ? hor.map((v, i) => lerp(v, mid[i], sm(0, 0.25, e))) : mid.map((v, i) => lerp(v, zen[i], sm(0.25, 1, e)));
    if (el < 0) c = [0.035, 0.042, 0.06].map((v, i) => lerp(hor[i] * 0.25, v, sm(0, 0.35, -el)));
    const o = (y * w + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 1;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer); twTarget = pm.fromEquirectangular(t); pm.dispose();
  return twTarget;
}

async function getAsset(key) {
  if (!built[key]) { const t0 = performance.now(); built[key] = { obj: await ASSETS[key](), build_ms: performance.now() - t0 }; }
  return built[key];
}

async function renderShot(name, opts = {}) {
  const tw = name.endsWith('__tw') || SHOTS[name.endsWith('__tw') ? name.slice(0, -4) : name]?.night; const s = SHOTS[name.endsWith('__tw') ? name.slice(0, -4) : name]; if (!s) throw new Error('no shot ' + name);
  renderer.toneMappingExposure = tw ? TW_EXPOSURE : EXPOSURE;
  const W = s.w || 1280, H = s.h || 720; renderer.setSize(W, H);
  const scene = new THREE.Scene(); const envT = tw ? twilightEnv() : pmremTarget; scene.environment = envT.texture; scene.environmentIntensity = tw ? 1.0 : (s.envIntensity ?? 1.0);
  if (s.envYaw !== undefined) { scene.environmentRotation.y = s.envYaw; scene.backgroundRotation.y = s.envYaw; }
  if (s.fog) scene.fog = new THREE.Fog(s.fog.color, s.fog.near, s.fog.far);
  if (s.exposure) renderer.toneMappingExposure = s.exposure;
  scene.background = envT.texture; scene.backgroundBlurriness = tw ? 0.25 : (s.bgBlur ?? 0.15); scene.backgroundIntensity = 1.0;
  if (s.night) { scene.environmentIntensity = s.nightEnv ?? 0.35; scene.backgroundIntensity = 0.5; }
  // twilight: no hard sun; a very weak, cool, wide-penumbra fill from the east horizon (no long shadows: shadow map kept coarse + very soft)
  const night = !!s.night;
  const sun = new THREE.DirectionalLight(night ? 0xb4c4ff : tw ? 0xa8bcdc : 0xfff0dc, night ? s.moon ?? 1.2 : tw ? 0.35 : RIG.sunIntensity); // identical key light for all heroes
  sun.position.copy(new THREE.Vector3(...(night ? [0.6, 0.55, -0.5] : tw ? [-0.2, 0.85, 0.3] : RIG.sunDir)).multiplyScalar(RIG.sunDist)); sun.castShadow = !tw || night;
  sun.shadow.mapSize.set(s.shadowMap || 2048, s.shadowMap || 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05;
  const sb = s.shadowBox || { r: 60, h: 0 }; Object.assign(sun.shadow.camera, { left: -sb.r, right: sb.r, top: sb.r, bottom: -sb.r, near: 1, far: 800 });
  sun.target.position.set(...(sb.center || [0, 0, 0])); sun.position.add(sun.target.position); sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const parts = [];
  for (const k of [].concat(s.assets)) { const a = await getAsset(k); parts.push(a); scene.add(a.obj); }
  let cam;
  if (s.ortho) { cam = new THREE.OrthographicCamera(-s.ortho.w / 2, s.ortho.w / 2, s.ortho.h / 2, -s.ortho.h / 2, s.near || 0.05, s.far || 100); }
  else cam = new THREE.PerspectiveCamera(s.fov || 40, W / H, s.near || 0.05, s.far || 3000);
  if (s.up) cam.up.set(...s.up);
  cam.position.set(...s.pos); cam.lookAt(...s.target); cam.updateMatrixWorld();
  if (s.prep) await s.prep({ scene, assets: parts.map((p) => p.obj), THREE, renderer, sun, camera: cam, time: opts.time });
  if (s.post) s.post({ scene, assets: parts.map((p) => p.obj), camera: cam });
  const gl = renderer.getContext(); const px = new Uint8Array(4);
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const t0 = performance.now(); renderer.render(scene, cam); sync(); const cold = performance.now() - t0; // includes shader compile + texture upload
  const warm = []; const nwarm = opts.nwarm ?? 2;
  for (let i = 0; i < nwarm; i++) { const t1 = performance.now(); renderer.render(scene, cam); sync(); warm.push(performance.now() - t1); }
  const info = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries };
  const url = renderer.domElement.toDataURL('image/png');
  scene.traverse((o) => { if (o.isLight && o.shadow?.map) o.shadow.map.dispose(); });
  return { name, w: W, h: H, cold_ms: cold, warm_ms: warm, build_ms: parts.map((p) => p.build_ms), info, assetInfo: parts.map((p) => p.obj.userData.info || null), url };
}
window.H = { init, renderShot, shots: () => Object.keys(SHOTS) };
window.__ready = true;
