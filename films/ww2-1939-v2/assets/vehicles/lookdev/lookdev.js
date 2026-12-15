// Lookdev harness: one consistent neutral HDRI + exposure for every vehicle render.
// Page API (driven by capture.py through Playwright): window.__ready (Promise), window.shot(params) -> true.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const q = new URLSearchParams(location.search);
const W = Number(q.get('w') || 1280), H = Number(q.get('h') || 720);
const ASSET = q.get('asset') || 'ju87';
export const HDRI = '/assets/local/ww2/hdris/polyhaven/blouberg_sunrise_1/blouberg_sunrise_1_2k.hdr';
export const EXPOSURE = 1.0; // identical for every asset

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 required');
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = EXPOSURE;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcdc8bd, 60, 520);
const pmrem = new THREE.PMREMGenerator(renderer);
const hdr = await new RGBELoader().loadAsync(HDRI);
hdr.mapping = THREE.EquirectangularReflectionMapping;
const envRT = pmrem.fromEquirectangular(hdr);
scene.environment = envRT.texture; scene.environmentIntensity = 1.0;
scene.background = envRT.texture; scene.backgroundBlurriness = 0.25; scene.backgroundIntensity = 1.0;
// one fixed key light, same for all assets (sun-like, from the HDRI's brighter side is not required for neutral lookdev)
const key = new THREE.DirectionalLight(0xfff4e6, 2.2); key.position.set(-30, 60, 40);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key, key.target);

// ?twilight=1: pre-dawn civil twilight check (no direct sun, soft blue skylight) for the S05/S06 brief
if (q.get('twilight') === '1') {
  key.intensity = 0; key.castShadow = false; scene.environmentIntensity = 0.22; scene.backgroundIntensity = 0.22;
  const hemi = new THREE.HemisphereLight(0x8aa4d8, 0x2b2f38, 0.9); scene.add(hemi);
  scene.fog.color.set(0x59617a); renderer.toneMappingExposure = 1.0;
}
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 3000);
const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshStandardMaterial({ color: 0x9b978c, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

let asset = null; const info = {}; let FOG0 = [60, 520];
async function load() {
  const t0 = performance.now();
  if (ASSET === 'ju87') { const m = await import('../ju87.js'); asset = await m.makeJu87(THREE, {}); }
  else if (ASSET === 'panzer1') { const m = await import('../panzer1.js'); asset = await m.makePanzer1(THREE, {}); }
  else if (ASSET === 'battleship') { const m = await import('../battleship.js'); asset = await m.makeBattleship(THREE, {}); }
  else if (ASSET === 'raw') { // debug: raw GLB, no processing
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(q.get('glb')); asset = gltf.scene;
    const bx = q.get('box') ? q.get('box').split(',').map(Number) : null;
    const ids = q.get('ids') ? new Set(await (await fetch(q.get('ids'))).json()) : null;
    asset.traverse((o) => { if (o.isMesh) {
      o.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, flatShading: true, vertexColors: true });
      if (q.get('drop')) { const g = o.geometry; const ix = g.index.array; const keep = []; for (let i = 0; i < ix.length; i += 3) if (!ids.has(i / 3)) keep.push(ix[i], ix[i + 1], ix[i + 2]);
        g.setIndex(keep); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.7), 3)); }
      else if (ids) { const g = o.geometry.toNonIndexed(); const p = g.attributes.position; const c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i += 3) { const inside = ids.has(i / 3); for (let k = 0; k < 3; k++) { c[(i + k) * 3] = inside ? 1 : 0.7; c[(i + k) * 3 + 1] = inside ? 0.1 : 0.7; c[(i + k) * 3 + 2] = inside ? 0.1 : 0.7; } }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.geometry = g; }
      else if (bx) { const g = o.geometry.toNonIndexed(); const p = g.attributes.position; const c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i += 3) { let inside = true; for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
          if (x < bx[0] || x > bx[1] || y < bx[2] || y > bx[3] || z < bx[4] || z > bx[5]) inside = false; }
          for (let k = 0; k < 3; k++) { c[(i + k) * 3] = inside ? 1 : 0.7; c[(i + k) * 3 + 1] = inside ? 0.1 : 0.7; c[(i + k) * 3 + 2] = inside ? 0.1 : 0.7; } }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.geometry = g; }
      else { const n = o.geometry.attributes.position.count; o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.7), 3)); } } });
  }
  asset.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(asset);
  const box = new THREE.Box3().setFromObject(asset); box.getSize(info.size = new THREE.Vector3()); info.box = box;
  let tris = 0; asset.traverse((o) => { if (o.isMesh) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  info.tris = tris; info.loadMs = performance.now() - t0;
  // sun shadow frustum sized to the asset
  const R = Math.max(info.size.x, info.size.z, 4) * 0.8; Object.assign(key.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 400 });
  key.shadow.camera.updateProjectionMatrix();
  ground.position.y = box.min.y - 0.001; if (asset.userData.groundY !== undefined) ground.position.y = asset.userData.groundY - 0.001;
  if (asset.userData.seaColor !== undefined) { ground.material.color.set(asset.userData.seaColor); ground.material.roughness = 0.3; ground.scale.setScalar(6); scene.fog.near = 500; scene.fog.far = 6000; ground.material.metalness = 0.0; }
  FOG0 = [scene.fog.near, scene.fog.far];
  return true;
}
window.__ready = load().then(() => true);
window.__info = () => ({ size: info.size.toArray(), tris: info.tris, min: info.box.min.toArray(), max: info.box.max.toArray(), loadMs: info.loadMs, userData: JSON.parse(JSON.stringify(asset.userData, (k, v) => (v && v.isVector3 ? v.toArray() : v && v.isObject3D ? '<' + v.type + ' ' + v.name + '>' : v))) });
// shot({az, el, dist, target:[x,y,z], fov, clip:{...}, hideNames:[...]}); az degrees about +Y from +X axis toward +Z.
window.shot = (p) => {
  const tgt = new THREE.Vector3(...(p.target || [0, info.size.y / 2, 0]));
  const az = THREE.MathUtils.degToRad(p.az ?? 30), el = THREE.MathUtils.degToRad(p.el ?? 12), d = p.dist || 30;
  // repair round 1: p.focal (35 mm-equivalent focal length, 36 x 20.25 mm frame => vertical FOV = 2 atan(10.125/f)) overrides p.fov;
  // p.cam = [x,y,z] places the camera explicitly (then p.target is the look-at point, p.pitch adds degrees of pitch after lookAt)
  camera.fov = p.focal ? THREE.MathUtils.radToDeg(2 * Math.atan(10.125 / p.focal)) : (p.fov || 30); camera.updateProjectionMatrix();
  if (p.cam) camera.position.set(...p.cam); else camera.position.set(tgt.x + d * Math.cos(el) * Math.cos(az), tgt.y + d * Math.sin(el), tgt.z + d * Math.cos(el) * Math.sin(az));
  camera.lookAt(tgt); if (p.pitch) camera.rotateX(THREE.MathUtils.degToRad(p.pitch));
  { const f = p.fog || FOG0; scene.fog.near = f[0]; scene.fog.far = f[1]; }                    // p.fog = [near, far] (planned-distance shots need the fog pushed back)
  if (p.hide) asset.traverse((o) => { if (o.name) o.visible = !p.hide.includes(o.name); });
  key.position.set(-30, 60, 40).add(0 * 1); key.target.position.set(0, 0, 0);
  renderer.clippingPlanes = p.clip ? [new THREE.Plane(new THREE.Vector3(...p.clip.n), p.clip.c)] : [];
  renderer.render(scene, camera); return true;
};
