// Junkers Ju 87 B dive bomber builder (ES module, Three.js r170).
// Source mesh: Thingiverse thing:5595097 "JU-87 Stutka--- WWII German Dive Bomber" by Jack Dueri (JackTheTinkerer), CC BY 4.0
// (licence per archive.org mirror metadata; original page unverified), modified: crew figure removed, vertices merged,
// creased normals regenerated, nose axis rotated to +X, painted with generated triplanar PBR (CC0 ambientCG PaintedMetal014).
// Returned Group: metric (1 unit = 1 m), nose along +X, Y up, wheels at y = 0 (model is in level-flight attitude, tail wheel raised),
// wings span along Z. See evidence.md for measurements.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as C from './common.js';

const GLB = '/models/thingiverse-5595097/glb/ju87_stuka_5595097.glb';
const PAINT = '/textures/ambientcg/PaintedMetal014/extracted/PaintedMetal014_2K-JPG_';
const CREW_URL = new URL('./data/ju87-crew-tris.json', import.meta.url);
const ARM_URL = new URL('./data/ju87-crew-arm-tris.json', import.meta.url);   // repair round 1: residual right arm of the figure
export const JU87 = { crease: 38, propAxis: { y: 2.0, rawZ: 5.05 }, propRadius: 1.55, expectedTris: 114490 };

// splinter camouflage mask (white = RLM 70, black = RLM 71): elongated sharp-edged polygons, seeded, tileable
function camoMask(THREE, size = 2048, seed = 1939) {
  const r = C.rng(seed); const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.fillStyle = '#fff';
  const drawPoly = (ox, oy, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy))); g.closePath(); g.fill(); };
  const probe = document.createElement('canvas'); probe.width = probe.height = 48; const pg = probe.getContext('2d', { willReadFrequently: true });
  const coverage = () => { pg.drawImage(c, 0, 0, 48, 48); const d = pg.getImageData(0, 0, 48, 48).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k]; return s / (48 * 48 * 255); };
  for (let i = 0; i < 400; i++) {
    if (i % 4 === 0 && coverage() > 0.47) break;     // ~47 % RLM 70 / 53 % RLM 71, like the splinter schemes in the reference photos
    const cx = r() * size, cy = r() * size, L = size * (0.05 + r() * 0.17), Wd = L * (0.22 + r() * 0.35), a = (r() < 0.5 ? 0.62 : -0.5) + (r() - 0.5) * 0.7;
    const n = 3 + Math.floor(r() * 3); const pts = [];
    for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2 + (r() - 0.5) * 0.9; const rl = 0.55 + r() * 0.6; const x = Math.cos(t) * L * rl, y = Math.sin(t) * Wd * rl;
      pts.push([cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]); }
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) drawPoly(ox, oy, pts.map(([x, y]) => [x, y]));
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}

const ALBEDO = /* glsl */`
  // object space after export: +X nose, +Y up, Z = span. All colours linear.
  float wob = fbm3(p*0.8 + 3.1) - 0.5;
  float gear = smoothstep(1.35, 0.95, p.y) * smoothstep(0.9, 1.2, abs(p.z));        // legs and spats carry the upper camouflage
  float sc = n.y + (p.y - 2.2)*0.75 + wob*0.22 + gear*3.0;                             // upper/lower demarcation, wavy on the fuselage sides
  float upper = smoothstep(-0.03, 0.03, sc);
  float m = smoothstep(0.46, 0.54, triC(tCamo, p, w, 0.085).r);
  vec3 camo = mix(cRLM71, cRLM70, m);
  vec3 col = mix(cRLM65, camo, upper);
  // paint wear: chipped leading edges where the CC0 roughness map is high; slight fading on upper surfaces
  float edge = smoothstep(0.30, 0.85, n.x);
  float chip = smoothstep(0.80, 0.93, gRoughTex) * edge;
  col = mix(col, vec3(0.20, 0.205, 0.21), chip*0.85); gMetal = chip*0.55; gRoughAdd = -0.18*chip;
  col *= 0.95 + 0.10*vnoise(p*2.2);                                                       // panel-scale dirt variation (repair round 1: reduced, review saw cloudy mottling on the RLM 65 underside)
  float oil = (1.0 - upper) * smoothstep(0.6, 1.4, p.x) * smoothstep(4.7, 3.2, p.x) * smoothstep(0.35, 0.8, fbm3(p*1.8 + 9.0));
  col = mix(col, col*0.62, oil*0.30);                                                    // belly oil/exhaust grime behind the engine (repair round 1: softened from 0.45/0.55)
  // spinner (dark RLM 70 with a pale ring at its base) and nose
  float spin = step(5.2, p.x) * step(length(vec2(p.y - 2.0, p.z)), 0.34);
  col = mix(col, cRLM70, spin); col = mix(col, vec3(0.55, 0.56, 0.55), spin * step(5.2, p.x) * step(p.x, 5.27));
  // tyres (rubber) below the spats
  float tyre = step(p.y, 0.40) * step(1.2, abs(p.z)) * step(abs(p.z), 1.62) * step(1.9, p.x) * step(p.x, 3.15);
  col = mix(col, vec3(0.012), tyre); gRoughAdd += tyre*0.5; gMetal *= (1.0 - tyre);
  return col;`;

function discMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uR0: { value: 0.30 }, uR1: { value: JU87.propRadius }, uA: { value: 0.05 }, uCol: { value: new THREE.Color(0x1d2320) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.yz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uR0, uR1, uA; uniform vec3 uCol;
      void main(){ float r = length(vP); float a = smoothstep(uR0, uR0+0.15, r) * (1.0 - smoothstep(uR1-0.06, uR1, r));
        a *= mix(0.55, 1.0, smoothstep(uR0, uR1, r)) * uA; if (a < 0.002) discard; gl_FragColor = vec4(uCol, a); }`,
  });
}

// glazing shell: lofted half-ellipse sections over the canopy (x = nose axis), offset ~1.5 cm outside the source canopy
function canopyGlass(THREE) {
  const X = [-0.62, -0.50, -0.20, 0.20, 0.40, 1.20, 1.80, 2.00, 2.20, 2.38], TOP = [2.58, 2.80, 3.06, 3.13, 3.28, 3.23, 3.21, 3.18, 2.93, 2.60];
  const HW = [0.20, 0.30, 0.355, 0.36, 0.365, 0.365, 0.35, 0.33, 0.30, 0.24]; const Y0 = 2.52; const SEG = 28; const pos = []; const idx = [];
  const sample = (arr, x) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; const t = THREE.MathUtils.clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1); return arr[i] * (1 - t) + arr[i + 1] * t; };
  const N = 40; for (let i = 0; i <= N; i++) { const x = X[0] + (X[X.length - 1] - X[0]) * i / N; const top = sample(TOP, x) + 0.015, hw = sample(HW, x) + 0.012;
    for (let j = 0; j <= SEG; j++) { const t = Math.PI * j / SEG; pos.push(x, Y0 + (top - Y0) * Math.pow(Math.sin(t), 0.55), hw * Math.cos(t)); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export async function makeJu87(THREE, opts = {}) {
  const base = opts.assetBase ?? C.DEFAULT_ASSET_BASE;
  const gltf = await new GLTFLoader().loadAsync(base + GLB);
  let src = null; gltf.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
  const sg = src.geometry; const P = sg.attributes.position; const I = sg.index.array; const nTri = I.length / 3;
  if (nTri !== JU87.expectedTris) throw new Error(`unexpected Ju 87 GLB (${nTri} tris)`);

  // 1) remove the pilot figure (triangle run list produced by tools/ju87_crew_identify.py, bound to the GLB triangle order)
  const crew = new Uint8Array(nTri); let crewCount = 0;
  if (opts.removeCrew !== false) {
    const cd = await (await fetch(CREW_URL)).json();
    if (cd.triangles_total !== nTri) throw new Error('crew list does not match GLB');
    for (const [s, l] of cd.runs) { crew.fill(1, s, s + l); crewCount += l; }
    // repair round 1: the pilot's right shoulder ball, upper arm, elbow and forearm were left behind (review T4a: '16 cm sphere on a stalk')
    const ad = await (await fetch(ARM_URL)).json();
    if (ad.triangles_total !== nTri) throw new Error('crew arm list does not match GLB');
    for (const [s, l] of ad.runs) { for (let k = s; k < s + l; k++) if (!crew[k]) { crew[k] = 1; crewCount++; } }
  }
  // 2) split remaining triangles: propeller blades vs airframe (raw frame: +Z nose, axis y = 2.0, blades in 4.88 < z < 5.26, r > 0.32)
  const ay = JU87.propAxis.y; const body = [], blade = [];
  for (let t = 0; t < nTri; t++) {
    if (crew[t]) continue; const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2]; let isB = true;
    for (const v of [a, b, c]) { const z = P.getZ(v), r = Math.hypot(P.getX(v), P.getY(v) - ay); if (!(z > 4.88 && z < 5.26 && r > 0.32)) { isB = false; break; } }
    (isB ? blade : body).push(a, b, c);
  }
  const mk = (indices) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setIndex(indices); return g; };
  const finish = (g, translate) => {
    g = C.BufferGeometryUtils.mergeVertices(g, 1e-4);                 // weld coincident vertices
    g.rotateY(Math.PI / 2);                                           // nose +Z -> +X
    if (translate) g.translate(...translate);
    g = C.BufferGeometryUtils.toCreasedNormals(g, THREE.MathUtils.degToRad(JU87.crease));   // smooth normals with crease threshold
    return C.BufferGeometryUtils.mergeVertices(g, 1e-4);
  };
  const bodyGeo = finish(mk(body)); const hubX = JU87.propAxis.rawZ;   // after rotateY(+90deg): rawZ -> +X
  const bladeGeo = finish(mk(blade), [-hubX, -ay, 0]);                // local frame centred on the propeller axis

  // 3) materials
  const [rough, normal] = await Promise.all([C.loadTexture(THREE, base + PAINT + 'Roughness.jpg'), C.loadTexture(THREE, base + PAINT + 'NormalGL.jpg')]);
  const paint = C.triplanarMaterial(THREE, {
    key: 'ju87', rough, normal, scale: 0.9, roughRange: [0.60, 0.74], normalStrength: 0.08, metalness: 0, albedoGLSL: ALBEDO,
    uniformsGLSL: 'uniform sampler2D tCamo; uniform vec3 cRLM70; uniform vec3 cRLM71; uniform vec3 cRLM65;',
    uniforms: { tCamo: { value: camoMask(THREE) }, cRLM70: { value: new THREE.Color(0x252b25) }, cRLM71: { value: new THREE.Color(0x3a4434) }, cRLM65: { value: new THREE.Color(0x8a9aa3) } },
  });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1c211c, roughness: 0.5, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x3c484e, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.14, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  if (opts.glassTransmission) { glassMat.transmission = 1; glassMat.thickness = 0.01; glassMat.opacity = 1; glassMat.transparent = false; }

  const g = new THREE.Group(); g.name = 'ju87';
  const airframe = new THREE.Mesh(bodyGeo, paint); airframe.name = 'airframe'; g.add(airframe);
  const prop = new THREE.Group(); prop.name = 'propeller'; prop.position.set(hubX, ay, 0); g.add(prop);
  const blades = new THREE.Mesh(bladeGeo, bladeMat); blades.name = 'propeller_blades'; prop.add(blades);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(JU87.propRadius, 64).rotateY(Math.PI / 2), discMat(THREE)); disc.name = 'propeller_disc'; disc.position.copy(prop.position); g.add(disc);
  const glass = new THREE.Mesh(canopyGlass(THREE), glassMat); glass.name = 'canopy_glass'; glass.renderOrder = 2; g.add(glass);
  disc.renderOrder = 3;
  const mode = (m) => { blades.visible = m !== 'disc'; disc.visible = m !== 'blades'; };
  mode(opts.propellerMode ?? 'both');
  g.userData = {
    noseAxis: '+X', up: '+Y', unit: 'm', groundY: 0, attitude: 'level flight, gear down; wheels at y=0, tail wheel at y=1.67',
    propeller: prop, propellerDisc: disc, propellerBlades: blades, canopyGlass: glass, setPropellerMode: mode,
    crewTrianglesRemoved: crewCount, sourceTriangles: nTri, spatsInSourceMesh: true,
    license: 'CC BY 4.0 (archive.org metadata), thing:5595097 by Jack Dueri (JackTheTinkerer), modified',
  };
  return g;
}
function discMat(THREE) { return discMaterial(THREE); }
