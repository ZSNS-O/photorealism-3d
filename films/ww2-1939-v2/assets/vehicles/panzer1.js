// Panzerkampfwagen I (Sd.Kfz. 101) builder, ES module, Three.js r170.
// Source mesh: Thingiverse thing:4223154 "Panzer 1 Ausf. A" by Philip Oesterle-Pekrun (PhilipOesterle-Pekrun), CC BY 4.0
// (licence per archive.org mirror metadata; original page unverified), modified: variant re-identified, rescaled, split into
// hull / track / wheel meshes, creased normals, triplanar RAL 7021-like paint with dust.
//
// Variant decision (see evidence.md): the mesh has FIVE road wheels per side and a RAISED rear idler (bottom 0.355 m above the track
// bottom), i.e. the Ausf. B running gear, not the 4-wheel Ausf. A of the Thingiverse title and of the SdKfz101 museum photo.
// Real Ausf. B: 4.42 x 2.06 x 1.72 m (de.wikipedia infobox, en.wikipedia: chassis +40 cm over the Ausf. A 4.02 m).
// Group is metric, nose along +X, +Y up, ground at y = 0.  userData.wheels = 10 road-wheel meshes (axle = local Z), see spin().
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as C from './common.js';

const GLB = '/models/thingiverse-4223154/glb/panzer_i_ausf_a_4223154.glb';
const PAINT = '/textures/ambientcg/PaintedMetal014/extracted/PaintedMetal014_2K-JPG_';
const METAL = '/textures/ambientcg/Metal064/extracted/Metal064_1K-JPG_';
const DUST = '/textures/polyhaven/brown_mud_dry/brown_mud_dry_diff_2k.jpg';

export const PZ1 = {
  variant: 'Ausf. B', source: { size: [1.8124, 1.5321, 4.02], tris: 49264 },
  real: { L: 4.42, W: 2.06, H: 1.72 },                     // Ausf. B, de.wikipedia infobox (verified in-session, secondary source)
  // measured by tools/panzer1_measure.py on the GLB (raw frame, +Z nose, metres as stored)
  roadZ: [-1.183, -0.622, -0.062, 0.498, 1.079], roadY: 0.264, roadR: 0.2435, sideX: 0.745,
  idler: { z: -1.6445, y: 0.5505, r: 0.1955 }, sprocket: { z: 1.584, y: 0.46, r: 0.30 },
};
const S = [PZ1.real.W / PZ1.source.size[0], PZ1.real.H / PZ1.source.size[1], PZ1.real.L / PZ1.source.size[2]];   // raw (x,y,z) scale

const ALBEDO = /* glsl */`
  vec3 paint = cPaint * (0.90 + 0.20*vnoise(p*3.0));
  float edgeF = 1.0 - abs(n.y);
  float chip = smoothstep(0.88, 0.97, gRoughTex) * (0.2 + 0.8*edgeF);
  paint = mix(paint, vec3(0.13, 0.12, 0.115), chip*0.55);                                 // chipped paint, bare steel / primer
  vec3 dr = triC(tDust, p, w, 1.15).rgb; float dl = mix(0.22, dot(dr, vec3(0.30, 0.59, 0.11)), 0.35); vec3 dustCol = vec3(dl) * vec3(2.0, 1.8, 1.55) * uDustTint;   // desaturated sandy dust from the CC0 dry-mud colour map
  float low = smoothstep(0.95, 0.20, p.y);
  float d = clamp(uDust * (0.20 + 0.80*max(gUp, 0.0) + 0.60*low) * (0.45 + 1.0*fbm3(p*4.0 + 2.0)), 0.0, 0.92);
  gRoughAdd = d*0.22 - 0.06*chip; gMetal = chip*0.35;
  return mix(paint, dustCol, d);`;
const ALBEDO_TRACK = /* glsl */`
  // repair round 1 (review T4a: orange rust band along the hull side): dull grey-black steel as in the SdKfz101 reference photo.
  // The CC0 Metal064 colour map (rusty plate) is used for its luminance only, its hue is discarded.
  float lum = dot(triC(tDust, p, w, 1.0).rgb, vec3(0.30, 0.59, 0.11));
  vec3 steel = vec3(0.058, 0.060, 0.063);
  vec3 col = mix(steel, vec3(lum) * vec3(0.30, 0.31, 0.32), 0.25 + 0.25*vnoise(p*7.0));
  float d = clamp(uDust * 0.45 * (0.55 + 0.7*fbm3(p*5.0)) * (0.35 + 0.65*smoothstep(0.7, 0.0, p.y)), 0.0, 0.5);
  col = mix(col, vec3(0.115, 0.110, 0.103), d);                                            // a little neutral grey-brown dust, no orange
  gMetal = 0.55*(1.0 - d); gRoughAdd = d*0.3; return col;`;
const dist2seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
// outer envelope of the track loop in the (z, y) plane (raw frame), from the 0.64/0.85 m slabs of tools/panzer1_measure.py
const TRACK_PATH = [[1.32, 0.0], [-1.43, 0.0], [-1.80, 0.37], [-1.84, 0.55], [-1.70, 0.746], [1.60, 0.746], [1.80, 0.70], [1.854, 0.46], [1.80, 0.30]];
const trackDist = (z, y) => { let m = 9; for (let i = 0; i < TRACK_PATH.length; i++) { const a = TRACK_PATH[i], b = TRACK_PATH[(i + 1) % TRACK_PATH.length]; m = Math.min(m, dist2seg(z, y, a[0], a[1], b[0], b[1])); } return m; };

export async function makePanzer1(THREE, opts = {}) {
  const base = opts.assetBase ?? C.DEFAULT_ASSET_BASE;
  const gltf = await new GLTFLoader().loadAsync(base + GLB);
  let src = null; gltf.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
  const P = src.geometry.attributes.position; const I = src.geometry.index.array; const nTri = I.length / 3;
  if (nTri !== PZ1.source.tris) throw new Error(`unexpected Panzer I GLB (${nTri} tris)`);

  // wheel descriptors (raw frame)
  const wheelDefs = [];
  for (const s of [1, -1]) {
    PZ1.roadZ.forEach((z, i) => wheelDefs.push({ name: `road_wheel_${s > 0 ? 'R' : 'L'}${i + 1}`, kind: 'road', s, z, y: PZ1.roadY, r: PZ1.roadR }));
    wheelDefs.push({ name: `idler_${s > 0 ? 'R' : 'L'}`, kind: 'idler', s, z: PZ1.idler.z, y: PZ1.idler.y, r: PZ1.idler.r });
    wheelDefs.push({ name: `sprocket_${s > 0 ? 'R' : 'L'}`, kind: 'sprocket', s, z: PZ1.sprocket.z, y: PZ1.sprocket.y, r: PZ1.sprocket.r });
  }
  const buckets = new Map(wheelDefs.map((d) => [d.name, []])); const hull = [], track = [];
  for (let t = 0; t < nTri; t++) {
    const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2]; const vs = [a, b, c];
    const cx = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, cy = (P.getY(a) + P.getY(b) + P.getY(c)) / 3, cz = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
    let part = null; const ax = Math.abs(cx);
    if (ax >= 0.62 && ax <= 0.84) {
      for (const d of wheelDefs) {
        if (Math.sign(cx) !== d.s) continue;
        if (Math.hypot(cz - d.z, cy - d.y) <= d.r && vs.every((v) => Math.hypot(P.getZ(v) - d.z, P.getY(v) - d.y) <= d.r + 0.012)) { part = d.name; break; }
      }
    }
    if (part) buckets.get(part).push(a, b, c);
    else if (ax >= 0.60 && trackDist(cz, cy) < 0.055) track.push(a, b, c);
    else hull.push(a, b, c);
  }

  const mk = (indices) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setIndex(indices); return g; };
  const finish = (indices, centre) => {
    let g = C.BufferGeometryUtils.mergeVertices(mk(indices), 1e-4);
    if (centre) g.translate(-centre[0], -centre[1], -centre[2]);
    g.scale(S[0], S[1], S[2]); g.rotateY(Math.PI / 2);                  // nose +Z -> +X  ((x,y,z) -> (z,y,-x))
    g = C.BufferGeometryUtils.toCreasedNormals(g, THREE.MathUtils.degToRad(opts.crease ?? 40));
    return C.BufferGeometryUtils.mergeVertices(g, 1e-4);
  };

  // materials: hull paint, wheel paint (dustier), track steel
  const [rough, normal, dust, mRough, mNormal, mColor] = await Promise.all([
    C.loadTexture(THREE, base + PAINT + 'Roughness.jpg'), C.loadTexture(THREE, base + PAINT + 'NormalGL.jpg'), C.loadTexture(THREE, base + DUST, { srgb: true }),
    C.loadTexture(THREE, base + METAL + 'Roughness.jpg'), C.loadTexture(THREE, base + METAL + 'NormalGL.jpg'), C.loadTexture(THREE, base + METAL + 'Color.jpg', { srgb: true })]);
  const decl = 'uniform sampler2D tDust; uniform vec3 cPaint; uniform float uDust; uniform vec3 uDustTint;';
  const ral7021 = new THREE.Color(0x3a3e41);          // RAL 7021 Schwarzgrau (47,50,52) lifted slightly for display, linear via THREE.Color
  const hullMat = C.triplanarMaterial(THREE, { key: 'pz-hull', rough, normal, scale: 0.8, roughRange: [0.58, 0.78], normalStrength: 0.10, albedoGLSL: ALBEDO, uniformsGLSL: decl,
    uniforms: { tDust: { value: dust }, cPaint: { value: ral7021 }, uDust: { value: opts.dust ?? 0.34 }, uDustTint: { value: new THREE.Color(0.95, 0.9, 0.82) } } });
  const wheelMat = C.triplanarMaterial(THREE, { key: 'pz-wheel', rough, normal, scale: 0.8, roughRange: [0.60, 0.80], normalStrength: 0.10, albedoGLSL: ALBEDO, uniformsGLSL: decl,
    uniforms: { tDust: { value: dust }, cPaint: { value: new THREE.Color(0x373b3e) }, uDust: { value: (opts.dust ?? 0.34) * 1.0 }, uDustTint: { value: new THREE.Color(0.95, 0.9, 0.82) } } });
  const trackMat = C.triplanarMaterial(THREE, { key: 'pz-track', rough: mRough, normal: mNormal, scale: 0.7, roughRange: [0.45, 0.85], normalStrength: 0.45, metalness: 0.5, albedoGLSL: ALBEDO_TRACK, uniformsGLSL: decl,
    uniforms: { tDust: { value: mColor }, cPaint: { value: new THREE.Color(0x2a2623) }, uDust: { value: (opts.dust ?? 0.34) * 1.8 }, uDustTint: { value: new THREE.Color(1, 1, 1) } } });

  const g = new THREE.Group(); g.name = 'panzer1';
  const hullMesh = new THREE.Mesh(finish(hull), hullMat); hullMesh.name = 'hull_turret'; g.add(hullMesh);
  const trackMesh = new THREE.Mesh(finish(track), trackMat); trackMesh.name = 'tracks'; g.add(trackMesh);
  const wheels = [], idlers = [], sprockets = [];
  for (const d of wheelDefs) {
    const idx = buckets.get(d.name); if (!idx.length) continue; const c = [d.s * PZ1.sideX, d.y, d.z];
    const m = new THREE.Mesh(finish(idx, c), wheelMat); m.name = d.name; m.position.set(c[2] * S[2], c[1] * S[1], -c[0] * S[0]);
    m.userData.radius = d.r * S[1]; m.userData.kind = d.kind; g.add(m);
    (d.kind === 'road' ? wheels : d.kind === 'idler' ? idlers : sprockets).push(m);
  }
  const all = [...wheels, ...idlers, ...sprockets];
  // rolling: ground distance (m, +X forward) -> wheel rotation about the local Z axle (rotation.z = -distance / radius)
  const spin = (distance) => { for (const w of all) w.rotation.z = -distance / w.userData.radius; };
  const sizeBox = new THREE.Box3().setFromObject(g);
  g.userData = {
    variant: PZ1.variant, noseAxis: '+X', up: '+Y', unit: 'm', groundY: 0, axleAxis: 'Z',
    wheels, idlers, sprockets, wheelGroup: all, spin,
    tracksAnimated: false, tris: { hull: hull.length / 3, track: track.length / 3, wheels: all.reduce((s, w) => s + w.geometry.index.count / 3, 0) },
    dims: sizeBox.getSize(new THREE.Vector3()).toArray(), real: PZ1.real,
    license: 'CC BY 4.0 (archive.org metadata), thing:4223154 by Philip Oesterle-Pekrun, modified',
  };
  return g;
}
