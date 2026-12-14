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
function positionCamera(t) {
  // A grounded panorama has a single capture position. Limit translation to ~27 cm.
  const angle = motion ? (hdri ? 0.07 : 0.18) * Math.sin(t * Math.PI / 10) : 0;
  const distance = hdri ? fieldCameraDistance : 6.6;
  camera.position.set(distance * Math.sin(angle), hdri ? projectionHeight : 2.45, distance * Math.cos(angle));
  camera.lookAt(focus);
  camera.updateMatrixWorld();
}
const composer = composerFor(renderer, scene, camera);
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
function addContact(x,z,radius,aspect=1) {
  if (!hdri) return;
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(radius*2,radius*2*aspect),
    new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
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
  mesh.position.set(x, .72, 0);
  mesh.castShadow = material.transmission !== 1; // No claim of physically correct transparent shadows.
  mesh.receiveShadow = true;
  rig.add(mesh);
  addContact(x,0,.75);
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
// Calibration changes exposure only, preserving the lighting ratios and the scene.
window.setCalibrationExposure = (value) => {
  if (!Number.isFinite(value) || value <= 0) throw new Error('Invalid calibration exposure');
  renderer.toneMappingExposure = value * exposureMultiplier;
};
window.renderFrame = (t=0) => {
  positionCamera(t);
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
    projection_center:hdri?[0,projectionHeight-0.01,fieldCameraDistance]:null, contact_shadows:hdri?'stronger approximate soft decals':'directional shadow map', lighting:hdri?'photographic-hdri':'synthetic-room',
    webgl2: renderer.getContext() instanceof WebGL2RenderingContext };
};
window.renderFrame(0);
window.studioReady = true;
// Keep environment alive; explicit disposal is needed if embedding repeated scene lifetimes.
window.addEventListener('pagehide', () => { environment.dispose(); contactTexture.dispose(); composer.dispose(); renderer.dispose(); });
