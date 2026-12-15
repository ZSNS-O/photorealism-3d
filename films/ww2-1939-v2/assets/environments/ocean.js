// Baltic-at-dawn ocean: Gerstner swell (6 deep-water components, g=9.81 dispersion) in the vertex stage, two layers of
// procedural detail normals generated in code (periodic value noise -> height -> normal map, no downloaded water normals),
// and whitecap/crest foam from ambientCG Foam001 (CC0). Standard PBR shading (env reflection + sun specular) via onBeforeCompile.
// Metric, Y up, mean sea level y=0. Polar mesh follows the camera (call ocean.userData.follow(camera)).
// Plausibility: ~5-6 m/s dawn wind over a fetch-limited Baltic => Hs ~0.6-1.2 m, dominant wavelength 25-50 m, period 4.5-6 s;
// 3 Beaufort whitecaps only on the steepest crests. Foam coverage is approximate and NOT calibrated to measurements.
import * as THREE from 'three';
import { createKit, mulberry32, periodicNoise, heightToNormalTexture } from './_common.js';

const G = 9.81;
// R1 presets. open_sea = the original Baltic-dawn state (Hs 1.2 m). calm_harbour = ledger S05 (sheltered harbour, Hs 0.2-0.4 m, little foam:
// whitecaps need steep crests, which a 0.3 m sea does not have; foamAmount 0.3-0.5 keeps only faint wind-lanes/crest lace).
export const OCEAN_PRESETS = { open_sea: { hs: 1.2, foamAmount: 1.0, detail: 1.0 }, calm_harbour: { hs: 0.3, foamAmount: 0.4, detail: 0.4 } };
export const HARBOUR_S05 = OCEAN_PRESETS.calm_harbour;
export function gerstnerSpec({ hs = 0.9, wind = [1, 0.3], seed = 1939 } = {}) {
  const r = mulberry32(seed); const w0 = Math.atan2(wind[1], wind[0]);
  const lambdas = [46, 29, 18, 11, 6.4, 3.3]; const share = [0.36, 0.28, 0.18, 0.1, 0.06, 0.02];
  const waves = lambdas.map((L, i) => {
    const k = 2 * Math.PI / L; const a = Math.max(0.01, hs * 0.5 * Math.sqrt(share[i]) * 1.15); // amplitude from energy share
    const ang = w0 + (r() - 0.5) * (i < 2 ? 0.45 : 1.3); const steep = Math.min(0.85, 0.55 / (k * a * 6 + 1e-6)); // Q limited by sum(Q k a) < 1
    return { L, k, a, w: Math.sqrt(G * k), dir: [Math.cos(ang), Math.sin(ang)], q: Math.min(0.9, steep), phi: r() * 6.283 };
  });
  return waves;
}
// CPU mirror of the vertex shader: used by tests/film code for buoyancy and wake placement.
export function oceanHeight(waves, x, z, t) {
  let y = 0, px = x, pz = z; // single-pass approximation (first order); adequate for floating-body sampling
  for (const w of waves) { const ph = w.k * (w.dir[0] * x + w.dir[1] * z) - w.w * t + w.phi; y += w.a * Math.sin(ph); px += w.q * w.a * w.dir[0] * Math.cos(ph); pz += w.q * w.a * w.dir[1] * Math.cos(ph); }
  return y;
}

function polarDisc({ radius = 4000, inner = 90, nA = 256, step0 = 0.9 }) {
  const rings = [0]; let r = 0; while (r < inner) { r += step0 * (1 + r / 70); rings.push(r); } // fine near the camera
  while (r < radius) { r *= 1.07; rings.push(r); }
  const pos = [], idx = []; const nr = rings.length;
  pos.push(0, 0, 0);
  for (let i = 1; i < nr; i++) for (let j = 0; j < nA; j++) { const a = j / nA * Math.PI * 2; pos.push(Math.cos(a) * rings[i], 0, Math.sin(a) * rings[i]); }
  for (let j = 0; j < nA; j++) idx.push(0, 1 + (j + 1) % nA, 1 + j);
  for (let i = 1; i < nr - 1; i++) for (let j = 0; j < nA; j++) { const a = 1 + (i - 1) * nA + j, b = 1 + (i - 1) * nA + (j + 1) % nA, c = 1 + i * nA + j, d = 1 + i * nA + (j + 1) % nA; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 0 : v / 5)).filter((_, i) => i % 3 !== 1), 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius = radius * 1.1;
  return g;
}

export async function buildOcean({ kit = createKit(), seed = 1939, preset = null, hs: hsIn, wind = [1, 0.3], radius = 4000, foamAmount: foamIn, deepColor = 0x0b1a1c, shallowColor = 0x1d3b38 } = {}) {
  const P = OCEAN_PRESETS[preset || 'open_sea']; if (!P) throw new Error('unknown ocean preset ' + preset);
  const hs = hsIn ?? P.hs, foamAmount = foamIn ?? P.foamAmount, detailAmt = P.detail;
  const waves = gerstnerSpec({ hs, wind, seed });
  // ---- procedural detail normals generated in code ----
  const mk = (n, s, oct, base, strength) => { const h = periodicNoise(n, n, s, oct, 0.55, base); return heightToNormalTexture(h, n, n, strength); };
  const detailA = mk(256, seed + 1, 6, 6, 5.0); // ripples (tile ~5 m)
  const detailB = mk(256, seed + 2, 5, 3, 4.0); // chop (tile ~23 m)
  // ---- foam: ambientCG Foam001 (CC0) ----
  const base = kit.textureBase + 'ambientcg/Foam001/extracted/';
  const [foamCol, foamOp, foamNor] = await Promise.all([kit.load(base + 'Foam001_1K-JPG_Color.jpg', true), kit.load(base + 'Foam001_1K-JPG_Opacity.jpg', false), kit.load(base + 'Foam001_1K-JPG_NormalGL.jpg', false)]);

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.075, metalness: 0.0, normalMap: detailA, envMapIntensity: 1.0, side: THREE.FrontSide });
  mat.userData = { license: 'procedural normals + CC0 ambientCG Foam001' };
  const U = {
    uTime: { value: 0 }, uWaves: { value: waves.map((w) => new THREE.Vector4(w.dir[0], w.dir[1], w.k, w.a)) }, uWaveP: { value: waves.map((w) => new THREE.Vector3(w.q, w.w, w.phi)) },
    uDetailA: { value: detailA }, uDetailB: { value: detailB }, uFoamCol: { value: foamCol }, uFoamOp: { value: foamOp }, uFoamNor: { value: foamNor },
    uDeep: { value: new THREE.Color(deepColor) }, uShallow: { value: new THREE.Color(shallowColor) }, uFoamAmt: { value: foamAmount }, uWind: { value: new THREE.Vector2(wind[0], wind[1]).normalize() }, uFoamDim: { value: 1.0 }, uDetail: { value: detailAmt }
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform vec4 uWaves[6]; uniform vec3 uWaveP[6];
      varying vec3 vOW; varying float vJac; varying float vH;`)
      .replace('#include <beginnormal_vertex>', `
      vec3 objectNormal; {
        vec3 P0 = (modelMatrix * vec4(position, 1.0)).xyz; float nx = 0.0, nz = 0.0, ny = 1.0;
        for (int i = 0; i < 6; i++) { vec4 w = uWaves[i]; vec3 p = uWaveP[i]; float ph = w.z * dot(w.xy, P0.xz) - p.y * uTime + p.z; float c = cos(ph), s = sin(ph);
          nx -= w.x * w.z * w.w * c; nz -= w.y * w.z * w.w * c; ny -= p.x * w.z * w.w * s; }
        vJac = ny; objectNormal = normalize(vec3(nx, ny, nz)); }
      #ifdef USE_TANGENT
      vec3 objectTangent = vec3(tangent.xyz);
      #endif`)
      .replace('#include <begin_vertex>', `
      vec3 transformed = vec3(position);
      { vec3 P0 = (modelMatrix * vec4(position, 1.0)).xyz; vec3 d = vec3(0.0);
        for (int i = 0; i < 6; i++) { vec4 w = uWaves[i]; vec3 p = uWaveP[i]; float ph = w.z * dot(w.xy, P0.xz) - p.y * uTime + p.z; float c = cos(ph), s = sin(ph);
          d.x += p.x * w.w * w.x * c; d.z += p.x * w.w * w.y * c; d.y += w.w * s; }
        transformed += d; vH = d.y; vOW = P0 + vec3(d.x, 0.0, d.z); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform sampler2D uDetailA, uDetailB, uFoamCol, uFoamOp, uFoamNor; uniform vec3 uDeep, uShallow; uniform float uFoamAmt; uniform vec2 uWind; uniform float uFoamDim; uniform float uDetail;
      varying vec3 vOW; varying float vJac; varying float vH; float gFoam;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float hgt = clamp(vH * 0.9 + 0.5, 0.0, 1.0); vec3 water = mix(uDeep, uShallow, smoothstep(0.15, 0.95, hgt));
        // foam: Jacobian pinch (crest convergence) drives coverage, Foam001 gives the lace; two drifting samples avoid visible repeats
        vec2 fuv = vOW.xz * 0.19 + uWind * uTime * 0.05; vec2 fuv2 = vOW.xz * 0.073 - uWind * uTime * 0.03 + 0.37;
        float lace = texture2D(uFoamOp, fuv).r * 0.65 + texture2D(uFoamOp, fuv2).r * 0.55;
        float cover = smoothstep(0.935, 0.86, vJac) * uFoamAmt; float crest = smoothstep(0.35, 0.8, vH) * 0.3 * uFoamAmt;
        gFoam = clamp((cover + crest) * (0.35 + lace), 0.0, 1.0); vec3 fcol = texture2D(uFoamCol, fuv).rgb * 0.85 + 0.1;
        diffuseColor.rgb = mix(water, fcol * vec3(0.9, 0.93, 0.92) * uFoamDim, gFoam);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.55, gFoam);`)
      .replace('#include <normal_fragment_maps>', `
      #ifdef USE_NORMALMAP_TANGENTSPACE
      {
        vec2 uA = vOW.xz / 5.0 + vec2(0.9, 0.4) * uTime * 0.045; vec2 uB = vOW.xz / 23.0 - vec2(0.3, 0.8) * uTime * 0.02;
        vec3 nA = texture2D(uDetailA, uA).xyz * 2.0 - 1.0; vec3 nB = texture2D(uDetailB, uB).xyz * 2.0 - 1.0;
        vec3 nF = texture2D(uFoamNor, vOW.xz * 0.19).xyz * 2.0 - 1.0;
        float dist = length(vViewPosition); float fade = 1.0 / (1.0 + dist / 220.0); // detail normals fade with distance (no shimmering at the horizon)
        vec3 mapN = vec3((nA.xy * 0.55 + nB.xy * 0.75) * fade * uDetail + nF.xy * 0.5 * gFoam, 1.0); mapN = normalize(mapN);
        normal = normalize(tbn * mapN);
      }
      #endif`);
  };
  const geo = polarDisc({ radius, inner: 90, nA: 288, step0: 0.9 });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'ocean_gerstner'; mesh.frustumCulled = false; mesh.receiveShadow = false; mesh.castShadow = false;
  const root = new THREE.Group(); root.name = 'ocean'; root.add(mesh);
  root.userData.waves = waves;
  root.userData.update = (t) => { U.uTime.value = t; };
  root.userData.follow = (camera) => { const p = camera.getWorldPosition(new THREE.Vector3()); mesh.position.set(Math.round(p.x), 0, Math.round(p.z)); };
  // R1: foam albedo follows the sky: pass the sky luminance relative to the neutral daylight rig (1.0). Twilight (sun about -2.5 deg, exposure 3.0) is roughly 0.2-0.35.
  root.userData.setSkyLuminance = (l) => { U.uFoamDim.value = Math.min(1, Math.max(0.12, l)); };
  root.userData.heightAt = (x, z, t) => oceanHeight(waves, x, z, t);
  root.userData.uniforms = U;
  root.userData.info = { waves: waves.map((w) => ({ lambda_m: +w.L.toFixed(1), amp_m: +w.a.toFixed(3), period_s: +(2 * Math.PI / w.w).toFixed(2), dir_deg: +(Math.atan2(w.dir[1], w.dir[0]) * 180 / Math.PI).toFixed(0), Q: +w.q.toFixed(2) })), hs_target_m: hs, preset: preset || 'open_sea', foam_amount: foamAmount, triangles: geo.index.count / 3, radius_m: radius };
  return root;
}
export default buildOcean;
