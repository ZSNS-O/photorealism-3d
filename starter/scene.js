import * as THREE from 'three';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { makeRenderer, makeEnvironment, addSun, composerFor } from './lookdev.js';

const query = new URLSearchParams(location.search);
const width = Number(query.get('width') || 960);
const height = Number(query.get('height') || 540);
if (!Number.isInteger(width) || !Number.isInteger(height) || width < 64 || height < 64 || width > 4096 || height > 4096) {
  throw new Error('Unsupported render dimensions');
}
const variant = query.get('variant') || 'corrected';
const motion = query.get('motion') === '1';
const hdri = query.get('hdri');
// Optional camera finish: depth of field, vignette, lateral fringing and grain.
// Off by default so calibration and static flicker gates measure the clean render.
const lens = query.get('lens') === '1';
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x55575a);
const requestedExposure = Number(query.get('exposure') || (hdri ? 0.55 : 0.7));
if (!Number.isFinite(requestedExposure) || requestedExposure <= 0) throw new Error('Invalid exposure');
const exposureMultiplier = variant === 'overexposed' ? 8 : 1;
const renderer = makeRenderer(width, height, requestedExposure * exposureMultiplier);
document.body.appendChild(renderer.domElement);
const environment = await makeEnvironment(renderer, scene, hdri);
// This benchmark uses a verified overcast field HDRI, not the rejected rooftop.
// Do not introduce a hard directional source that is absent from the photograph.
const sun = addSun(scene, { intensity: hdri ? 0 : 1.2 });
const projectionHeight = 1.8;
const fieldCameraDistance = 3.8;
const rigScale = hdri ? 0.7 : 1;
// Keep the projection center at the baseline camera position, not at the subject.
const rig = new THREE.Group();
rig.scale.setScalar(rigScale);
scene.add(rig);
if (environment.hdr) {
  const sky = new GroundedSkybox(environment.hdr, projectionHeight, 100);
  sky.position.set(0, projectionHeight - 0.01, fieldCameraDistance);
  scene.add(sky);
  scene.background = null;
}
const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 250);
const focus = new THREE.Vector3(0, 0.85 * rigScale, 0);
// Field framing aims a little above the subjects so the treeline and sky read as a place,
// not a test chart on a lawn. Focus distance still targets the subjects.
const aim = hdri ? new THREE.Vector3(0, 1.08, 0) : focus;
function positionCamera(t) {
  // A grounded panorama has a single capture position. Limit translation to ~27 cm.
  const angle = motion ? (hdri ? 0.07 : 0.18) * Math.sin(t * Math.PI / 10) : 0;
  const distance = hdri ? fieldCameraDistance : 6.6;
  camera.position.set(distance * Math.sin(angle), hdri ? projectionHeight : 2.45, distance * Math.cos(angle));
  camera.lookAt(aim);
  camera.updateMatrixWorld();
}
const composer = composerFor(renderer, scene, camera, lens ? {
  focus: 3.8, aperture: 0.0025, maxblur: 0.006, vignette: 0.2, fringe: 0.0015, grain: 0.016
} : null);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200),
  hdri ? new THREE.ShadowMaterial({ opacity: 0.25, depthWrite: false }) :
  new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.82 }));
ground.rotation.x = -Math.PI / 2;
if (hdri) ground.position.y = 0.002;
ground.receiveShadow = true;
scene.add(ground);
// Image-based lighting cannot cast contact shadows. For this overcast calibration
// scene only, use restrained local AO decals, not invented directional shadows.
const contactCanvas = document.createElement('canvas');
contactCanvas.width = contactCanvas.height = 128;
const ctx = contactCanvas.getContext('2d');
const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
gradient.addColorStop(0,'rgba(0,0,0,0.68)');
gradient.addColorStop(0.22,'rgba(0,0,0,0.54)');
gradient.addColorStop(0.55,'rgba(0,0,0,0.23)');
gradient.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0,0,128,128);
const contactTexture = new THREE.CanvasTexture(contactCanvas);
contactTexture.colorSpace = THREE.SRGBColorSpace;
function addContact(x,z,radius,aspect=1,opacity=1) {
  if (!hdri) return;
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(radius*2,radius*2*aspect),
    new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  decal.rotation.x = -Math.PI/2;
  decal.position.set(x,0.008,z);
  rig.add(decal);
}
const sphereGeometry = new THREE.SphereGeometry(0.72, 96, 64);
const objects = [
  [-1.65, new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(.18,.18,.18), roughness: .8 })],
  [0, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .06 })],
  [1.65, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .005, transmission: 1, thickness: .85, ior: 1.5, metalness: 0, attenuationDistance: Infinity, attenuationColor: 0xffffff })]
];
for (const [x, material] of objects) {
  const mesh = new THREE.Mesh(sphereGeometry, material);
  // In the field the spheres settle ~1.4 cm (world) into the grass instead of resting on its tips.
  mesh.position.set(x, hdri ? .70 : .72, 0);
  mesh.castShadow = material.transmission !== 1; // No claim of physically correct transparent shadows.
  mesh.receiveShadow = true;
  rig.add(mesh);
  addContact(x,0,.75);
  // Tight occlusion core where the ball meets the ground; the wide decal alone reads as a halo.
  addContact(x,0,.3,1,.85);
}
// An illustrative chart, not a certified ColorChecker or calibrated spectral target.
const colors = [0x242424,0x646464,0xa0a0a0,0xeeeeee,0xc45b4b,0x588f63,0x4777b5,0xd3ad59,0x875ca1,0x53a6a6,0xc78b6b,0x8791a1];
// The swatches and reference patch are mounted on a rigid board on two feet.
const boardMaterial = new THREE.MeshStandardMaterial({color:0x343638, roughness:.82});
const standMaterial = new THREE.MeshStandardMaterial({color:0x5a5145, roughness:.78});
function solidBox(w,h,d,x,y,z,material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  rig.add(mesh);
  return mesh;
}
solidBox(2.62,.65,.065,-.03,1.77,-.99,boardMaterial);
for (const x of [-1.03,.97]) {
  solidBox(.065,1.52,.07,x,.76,-1.05,standMaterial);
  solidBox(.14,.08,.56,x,.04,-1.05,standMaterial);
  addContact(x,-1.05,.27,1.6);
}
for (let i=0; i<colors.length; i++) {
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(.31,.24),
    new THREE.MeshStandardMaterial({color:colors[i],roughness:.85}));
  tile.position.set(.20+(i%6-2.5)*.33,1.9-Math.floor(i/6)*.26,-.952);
  rig.add(tile);
}
// Separate unlit neutral reference patch; final OutputPass still applies its display transform.
const patch = new THREE.Mesh(new THREE.PlaneGeometry(.34,.26),
  new THREE.MeshBasicMaterial({color:0x808080,toneMapped:false}));
patch.position.set(-1.04,1.77,-.952);
rig.add(patch);
// Real grass blades around each contact so the subjects sit in the lawn, not on a photo of it.
// Blades use the projected panorama's own ground colour through the same display transform,
// so they match the photograph rather than an invented green.
function seededRandom(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function panoramaGroundColour(texture) {
  const { data, width: w, height: h } = texture.image;
  const read = (i) => texture.type === THREE.HalfFloatType ? THREE.DataUtils.fromHalfFloat(data[i]) : data[i];
  const band = (y0, y1) => {
    const c = [0, 0, 0]; let n = 0;
    for (let y = y0; y < y1; y += 2) for (let x = 0; x < w; x += 4) {
      const i = (y * w + x) * 4; c[0] += read(i); c[1] += read(i + 1); c[2] += read(i + 2); n++;
    }
    return c.map(v => v / n);
  };
  // Sample ground seen 20-55 degrees below the horizon (what the camera actually frames),
  // not the nadir, which holds the darker area under the panorama tripod.
  // Row order differs between loaders; choose the band that is ground (greener), not sky.
  const a = band(Math.floor(h * .61), Math.ceil(h * .81)), b = band(Math.floor(h * .19), Math.ceil(h * .39));
  const green = (c) => c[1] / (c[0] + c[2] + 1e-6);
  return new THREE.Color().setRGB(...(green(a) >= green(b) ? a : b), THREE.LinearSRGBColorSpace);
}
let grassBlades = 0;
let grassColour = null;
if (environment.hdr) {
  const groundColour = panoramaGroundColour(environment.hdr);
  grassColour = groundColour.toArray().map(v => +v.toFixed(4));
  const blade = new THREE.BufferGeometry();
  // A tapered, slightly curved blade: darker at the root, lighter at the tip.
  blade.setAttribute('position', new THREE.Float32BufferAttribute([
    -.5,0,0, .5,0,0, -.32,.45,.05, .32,.45,.05, 0,1,.18], 3));
  blade.setAttribute('color', new THREE.Float32BufferAttribute([
    .72,.72,.72, .72,.72,.72, .95,.95,.95, .95,.95,.95, 1.15,1.15,1.15], 3));
  blade.setIndex([0,1,2, 1,3,2, 2,3,4]);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const random = seededRandom(1729);
  const patches = [[-1.65,0,.3,2200], [0,0,.3,2200], [1.65,0,.3,2200], [-1.03,-1.05,.14,420], [.97,-1.05,.14,420]];
  const count = patches.reduce((n,p) => n + p[3], 0);
  const blades = new THREE.InstancedMesh(blade, material, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  let k = 0;
  for (const [x, z, reach, n] of patches) {
    const base = rig.localToWorld(new THREE.Vector3(x, 0, z));
    for (let i = 0; i < n; i++) {
      // Denser near the contact and thinning outward, so there is no visible patch edge.
      const r = reach * Math.pow(random(), 0.75), a = random() * Math.PI * 2;
      const h = .022 + .035 * random(), w = .007 + .005 * random();
      e.set((random() - .5) * .7, random() * Math.PI * 2, (random() - .5) * .7, 'YXZ');
      m.compose(new THREE.Vector3(base.x + Math.cos(a) * r, 0, base.z + Math.sin(a) * r),
        q.setFromEuler(e), new THREE.Vector3(w, h, w));
      blades.setMatrixAt(k, m);
      // Natural variation, and occlusion darkening close to the contact.
      const shade = (.85 + .35 * random()) * (.72 + .28 * Math.min(1, r / reach * 1.6));
      c.copy(groundColour).multiplyScalar(shade);
      c.offsetHSL((random() - .5) * .03, 0, 0);
      blades.setColorAt(k++, c);
    }
  }
  blades.instanceMatrix.needsUpdate = true;
  blades.instanceColor.needsUpdate = true;
  scene.add(blades);
  grassBlades = count;
}
// Calibration changes exposure only, preserving the lighting ratios and the scene.
window.setCalibrationExposure = (value) => {
  if (!Number.isFinite(value) || value <= 0) throw new Error('Invalid calibration exposure');
  renderer.toneMappingExposure = value * exposureMultiplier;
};
window.renderFrame = (t=0) => {
  positionCamera(t);
  composer.lens.setFrame(t);
  composer.lens.setFocus(camera.position.distanceTo(rig.localToWorld(new THREE.Vector3(0,.72,0))));
  composer.render(0);
  renderer.getContext().finish();
  // Resolution-scaled central sphere region, well inside the projected silhouette.
  // Exposure remains scene-dependent, not a certified reflectance measurement.
  const center = rig.localToWorld(new THREE.Vector3(-1.65,.72,0));
  const projected = center.clone().project(camera);
  const right = new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  const edge = center.clone().addScaledVector(right,.72*rigScale).project(camera);
  const radius = Math.abs(edge.x-projected.x)*width/2;
  const half = Math.max(2,Math.floor(radius*.42));
  return { grey_roi: [Math.round((projected.x+1)*width/2)-half,
    Math.round((1-projected.y)*height/2)-half,2*half,2*half],
    width,height,variant,motion,exposure:renderer.toneMappingExposure,
    sun_intensity:sun.intensity, environment_intensity:scene.environmentIntensity,
    projection_height:hdri?projectionHeight:null, camera_distance:hdri?fieldCameraDistance:6.6, rig_scale:rigScale,
    projection_center:hdri?[0,projectionHeight-0.01,fieldCameraDistance]:null, contact_shadows:hdri?'approximate soft decals with occlusion core':'directional shadow map',
    grass_blades:grassBlades, grass_colour_linear:grassColour, lens:lens?'dof+vignette+fringe+grain':'none', lighting:hdri?'photographic-hdri':'synthetic-room',
    webgl2: renderer.getContext() instanceof WebGL2RenderingContext };
};
window.renderFrame(0);
window.studioReady = true;
// Keep environment alive; explicit disposal is needed if embedding repeated scene lifetimes.
window.addEventListener('pagehide', () => { environment.dispose(); contactTexture.dispose(); composer.dispose(); renderer.dispose(); });
