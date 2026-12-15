// Shared helpers for the ww2-1939-v2 vehicle builders (Three.js r170, WebGL2).
// - texture loading with correct colour spaces (colour = sRGB, data = linear)
// - triplanar PBR material (object-space projection, no UVs needed) with whiteout-blended normal map
// - small deterministic RNG / canvas helpers
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
export { BufferGeometryUtils };

export const DEFAULT_ASSET_BASE = '/assets/local/ww2';

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function loadTexture(THREE, url, { srgb = false, anisotropy = 8 } = {}) {
  return new Promise((res, rej) => {
    new THREE.TextureLoader().load(url, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
      res(t);
    }, undefined, () => rej(new Error('texture load failed: ' + url)));
  });
}

// GLSL shared by every triplanar material: value noise / fbm and triplanar sampling helpers.
const GLSL_COMMON = /* glsl */`
float h31(vec3 p){ p = fract(p*0.3183099 + vec3(.1,.2,.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i+vec3(0,0,0)),h31(i+vec3(1,0,0)),f.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x), f.y), f.z); }
float fbm3(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a*vnoise(p); p = p*2.03 + 7.1; a *= 0.5; } return s; }
float triR(sampler2D t, vec3 p, vec3 w, float s){ return texture2D(t, p.zy*s).r*w.x + texture2D(t, p.xz*s).r*w.y + texture2D(t, p.xy*s).r*w.z; }
vec4 triC(sampler2D t, vec3 p, vec3 w, float s){ return texture2D(t, p.zy*s)*w.x + texture2D(t, p.xz*s)*w.y + texture2D(t, p.xy*s)*w.z; }
// whiteout-blended triplanar tangent-space normal map (GL convention), returns object-space normal
vec3 triNormal(sampler2D t, vec3 p, vec3 n, vec3 w, float s, float k){
  vec3 tx = texture2D(t, p.zy*s).xyz*2.0-1.0, ty = texture2D(t, p.xz*s).xyz*2.0-1.0, tz = texture2D(t, p.xy*s).xyz*2.0-1.0;
  tx.xy *= k; ty.xy *= k; tz.xy *= k;
  tx = vec3(tx.xy + n.zy, abs(tx.z)*n.x); ty = vec3(ty.xy + n.xz, abs(ty.z)*n.y); tz = vec3(tz.xy + n.xy, abs(tz.z)*n.z);
  return normalize(tx.zyx*w.x + ty.xzy*w.y + tz.xyz*w.z);
}
`;

/**
 * Triplanar MeshStandardMaterial.
 * o.albedoGLSL : body of `vec3 triAlbedo(vec3 p, vec3 n, vec3 w)` (object space p, n; w = triplanar weights).
 *                May set globals gWear, gRoughAdd, gMetal, gUp (up-facing factor in world space, read only).
 * o.uniformsGLSL: extra `uniform ...;` declarations used by albedoGLSL; o.uniforms their values.
 * o.rough / o.normal: textures (data); o.scale metres per texture tile; o.roughRange [min,max]; o.normalStrength.
 */
export function triplanarMaterial(THREE, o) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: o.metalness ?? 0, envMapIntensity: o.envMapIntensity ?? 1 });
  const U = {
    tRough: { value: o.rough }, tNormal: { value: o.normal }, uTexS: { value: 1 / (o.scale ?? 1) },
    uRough: { value: new THREE.Vector2(...(o.roughRange ?? [0.4, 0.8])) }, uNormK: { value: o.normalStrength ?? 0.5 }, ...(o.uniforms ?? {}),
  };
  mat.userData.uniforms = U;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjNrm; varying vec3 vAx0; varying vec3 vAx1; varying vec3 vAx2;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position; vObjNrm = normal; vAx0 = normalMatrix[0]; vAx1 = normalMatrix[1]; vAx2 = normalMatrix[2];');
    const head = `varying vec3 vObjPos; varying vec3 vObjNrm; varying vec3 vAx0; varying vec3 vAx1; varying vec3 vAx2;
uniform sampler2D tRough; uniform sampler2D tNormal; uniform float uTexS; uniform vec2 uRough; uniform float uNormK;
float gWear = 0.0; float gRoughAdd = 0.0; float gMetal = 0.0; float gUp = 0.0; float gRoughTex = 0.5;
${GLSL_COMMON}
${o.uniformsGLSL ?? ''}
vec3 triAlbedo(vec3 p, vec3 n, vec3 w){ ${o.albedoGLSL} }`;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + head)
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 pObj = vObjPos; vec3 nObj = normalize(vObjNrm);
  vec3 tw = pow(abs(nObj), vec3(4.0)); tw /= (tw.x + tw.y + tw.z);
  gRoughTex = triR(tRough, pObj, tw, uTexS);
  gUp = dot(normalize(vAx0*nObj.x + vAx1*nObj.y + vAx2*nObj.z), normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz));
  diffuseColor.rgb = triAlbedo(pObj, nObj, tw);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(uRough.x, uRough.y, gRoughTex) + gRoughAdd, 0.03, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(metalness + gMetal, 0.0, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 nn = triNormal(tNormal, pObj, nObj, tw, uTexS, uNormK);
    normal = normalize(vAx0*nn.x + vAx1*nn.y + vAx2*nn.z) * faceDirection; }`);
  };
  mat.customProgramCacheKey = () => 'tri:' + (o.key ?? '') + o.albedoGLSL.length;
  return mat;
}

export function setShadows(root, cast = true, receive = true) { root.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } }); }

export function countTriangles(root) {
  let t = 0; root.traverse((m) => { if (m.isMesh) { const g = m.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return Math.round(t);
}

export async function sha256Hex(buf) {
  const d = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
