import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function makeRenderer(width, height, exposure = 1) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export async function makeEnvironment(renderer, scene, url) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  let target;
  let hdr = null;
  if (url) {
    hdr = await new RGBELoader().loadAsync(url);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    target = pmrem.fromEquirectangular(hdr);
  } else {
    // Neutral synthetic light stage, NOT a real photograph or downloaded HDRI.
    const room = new RoomEnvironment();
    target = pmrem.fromScene(room, 0.04);
    room.dispose();
  }
  scene.environment = target.texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();
  // Retain target for entire scene lifetime.
  return { target, hdr, dispose() { target.dispose(); hdr?.dispose(); } };
}

export function addSun(scene, { intensity = 1.2 } = {}) {
  const sun = new THREE.DirectionalLight(0xfff5e6, intensity);
  sun.position.set(-4, 7, 5);
  sun.castShadow = intensity > 0;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.015;
  scene.add(sun, sun.target);
  return sun;
}

export function composerFor(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass()); // Exactly one final display transform.
  return composer;
}

export function pbrMaps({ albedo, roughness, normal, metalness, ao }) {
  if (albedo) albedo.colorSpace = THREE.SRGBColorSpace;
  for (const map of [roughness, normal, metalness, ao]) {
    if (map) map.colorSpace = THREE.NoColorSpace;
  }
  return new THREE.MeshStandardMaterial({
    map: albedo ?? null, roughnessMap: roughness ?? null, normalMap: normal ?? null,
    metalnessMap: metalness ?? null, aoMap: ao ?? null,
    roughness: roughness ? 1 : 0.7, metalness: metalness ? 1 : 0
  });
}
