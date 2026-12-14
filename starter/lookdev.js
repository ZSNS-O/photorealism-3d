import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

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

export function composerFor(renderer, scene, camera, lens = null) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  let bokeh = null;
  let finish = null;
  if (lens) {
    // Depth of field runs on linear scene colour, before the display transform.
    bokeh = new BokehPass(scene, camera, { focus: lens.focus, aperture: lens.aperture, maxblur: lens.maxblur });
    composer.addPass(bokeh);
  }
  composer.addPass(new OutputPass()); // Exactly one final display transform.
  if (lens) {
    // Sensor and lens finish in display space: vignette, lateral colour fringing and grain.
    finish = new ShaderPass(LensFinishShader);
    finish.uniforms.vignette.value = lens.vignette;
    finish.uniforms.fringe.value = lens.fringe;
    finish.uniforms.grain.value = lens.grain;
    composer.addPass(finish);
  }
  composer.lens = {
    bokeh, finish,
    // Grain is seeded by frame time so repeated renders of the same frame are identical.
    setFrame(t) { if (finish) finish.uniforms.seed.value = (t * 24.0) % 997.0; },
    setFocus(distance) { if (bokeh) bokeh.uniforms.focus.value = distance; }
  };
  return composer;
}

export const LensFinishShader = {
  name: 'LensFinishShader',
  uniforms: {
    tDiffuse: { value: null },
    vignette: { value: 0.18 },
    fringe: { value: 0.0015 },
    grain: { value: 0.018 },
    seed: { value: 0 }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float vignette, fringe, grain, seed;
    varying vec2 vUv;
    float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423) + seed * 0.1031); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main() {
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      // Radial lateral chromatic aberration, zero at the centre.
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * fringe * r2 * 4.0).r,
                    texture2D(tDiffuse, vUv).g,
                    texture2D(tDiffuse, vUv - d * fringe * r2 * 4.0).b);
      // Smooth optical falloff toward the corners.
      c *= 1.0 - vignette * smoothstep(0.08, 0.55, r2);
      // Luma-weighted, zero-mean grain: stronger in midtones, weaker in shadows and highlights.
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float n = hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 17.0) - 1.0;
      c += n * grain * (0.35 + 2.6 * l * (1.0 - l));
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`
};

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
