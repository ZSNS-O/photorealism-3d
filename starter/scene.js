import * as THREE from 'three';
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
const renderer = makeRenderer(width, height, variant === 'overexposed' ? 8 : 1);
document.body.appendChild(renderer.domElement);
const environment = await makeEnvironment(renderer, scene, hdri);
addSun(scene);
const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
const focus = new THREE.Vector3(0, 0.85, 0);
function positionCamera(t) {
  const angle = motion ? 0.18 * Math.sin(t * Math.PI / 10) : 0;
  camera.position.set(6.6 * Math.sin(angle), 2.45, 6.6 * Math.cos(angle));
  camera.lookAt(focus);
  camera.updateMatrixWorld();
}
const composer = composerFor(renderer, scene, camera);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.82 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const sphereGeometry = new THREE.SphereGeometry(0.72, 96, 64);
const objects = [
  [-1.65, new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(.18,.18,.18), roughness: .8 })],
  [0, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .06 })],
  [1.65, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .03, transmission: 1, thickness: 1.44, ior: 1.5, metalness: 0 })]
];
for (const [x, material] of objects) {
  const mesh = new THREE.Mesh(sphereGeometry, material);
  mesh.position.set(x, .73, 0);
  mesh.castShadow = material.transmission !== 1; // No claim of physically correct transparent shadows.
  mesh.receiveShadow = true;
  scene.add(mesh);
}
// An illustrative chart, not a certified ColorChecker or calibrated spectral target.
const colors = [0x242424,0x646464,0xa0a0a0,0xeeeeee,0xc45b4b,0x588f63,0x4777b5,0xd3ad59,0x875ca1,0x53a6a6,0xc78b6b,0x8791a1];
for (let i=0; i<colors.length; i++) {
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(.31,.24),
    new THREE.MeshStandardMaterial({color:colors[i],roughness:.85}));
  tile.position.set((i%6-2.5)*.33,1.9-Math.floor(i/6)*.26,-.95);
  scene.add(tile);
}
// Separate unlit neutral reference patch; final OutputPass still applies its display transform.
const patch = new THREE.Mesh(new THREE.PlaneGeometry(.34,.26),
  new THREE.MeshBasicMaterial({color:0x808080,toneMapped:false}));
patch.position.set(-2.2,1.9,-.85);
scene.add(patch);
window.renderFrame = (t=0) => {
  positionCamera(t);
  composer.render(0);
  renderer.getContext().finish();
  // Project grey material sphere center for diagnostic crop; not absolute color calibration.
  const projected = new THREE.Vector3(-1.65,.73,0).project(camera);
  return { grey_roi: [Math.round((projected.x+1)*width/2)-5,
    Math.round((1-projected.y)*height/2)-5,10,10],
    width,height,variant,motion,lighting:hdri?'photographic-hdri':'synthetic-room',
    webgl2: renderer.getContext() instanceof WebGL2RenderingContext };
};
window.renderFrame(0);
window.studioReady = true;
// Keep environment alive; explicit disposal is needed if embedding repeated scene lifetimes.
window.addEventListener('pagehide', () => { environment.dispose(); composer.dispose(); renderer.dispose(); });
