// Shared helpers for the ww2-1939-v2 environment builders (three r170, ES module, metric units: 1 unit = 1 m).
// Textures are CC0 (Poly Haven / ambientCG) and are loaded from `textureBase` (default /assets/local/ww2/textures/).
// Nothing in here touches the network except TextureLoader fetches of those local files.
import * as THREE from 'three';

export const DEFAULT_TEXTURE_BASE = '/assets/local/ww2/textures/';
export const DEFAULT_MODEL_BASE = '/assets/local/ww2/models/';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- CC0 PBR texture sets -------------------------------------------------------------------------
// tile = metres covered by one texture repeat (used to build metric UVs). Files verified in the T2 catalog.
const AC = (id, res = '1K', noAO = false) => ({ noAO, dir: `ambientcg/${id}/extracted/`, color: `${id}_${res}-JPG_Color.jpg`, normal: `${id}_${res}-JPG_NormalGL.jpg`, rough: `${id}_${res}-JPG_Roughness.jpg`, ao: `${id}_${res}-JPG_AmbientOcclusion.jpg` });
const PH = (id) => ({ dir: `polyhaven/${id}/`, color: `${id}_diff_2k.jpg`, normal: `${id}_nor_gl_2k.jpg`, rough: `${id}_rough_2k.jpg`, ao: `${id}_ao_2k.jpg` });
export const TEXTURE_SETS = {
  planks023a: { ...AC('Planks023A'), tile: 1.0, license: 'CC0 ambientCG Planks023A' },
  wood_table_worn: { ...PH('wood_table_worn'), tile: 1.2, license: 'CC0 Poly Haven wood_table_worn' },
  painted_plaster017: { ...AC('PaintedPlaster017', '1K', true), tile: 2.0, license: 'CC0 ambientCG PaintedPlaster017' },
  worn_plaster_wall: { ...PH('worn_plaster_wall'), tile: 2.5, license: 'CC0 Poly Haven worn_plaster_wall' },
  worn_brick_wall: { ...PH('worn_brick_wall'), tile: 2.0, license: 'CC0 Poly Haven worn_brick_wall' },
  bricks105: { ...AC('Bricks105'), tile: 1.2, license: 'CC0 ambientCG Bricks105' },
  roof_tiles_14: { ...PH('roof_tiles_14'), tile: 1.6, license: 'CC0 Poly Haven roof_tiles_14' },
  roofing_tiles013a: { ...AC('RoofingTiles013A'), tile: 1.4, license: 'CC0 ambientCG RoofingTiles013A' },
  paper001: { ...AC('Paper001', '2K', true), tile: 0.6, license: 'CC0 ambientCG Paper001' },
  paper006: { ...AC('Paper006', '2K', true), tile: 0.6, license: 'CC0 ambientCG Paper006' },
  gravel_road: { ...PH('gravel_road'), tile: 2.0, license: 'CC0 Poly Haven gravel_road' },
  brown_mud_dry: { ...PH('brown_mud_dry'), tile: 2.0, license: 'CC0 Poly Haven brown_mud_dry' },
  sparse_grass: { ...PH('sparse_grass'), tile: 2.0, license: 'CC0 Poly Haven sparse_grass' },
  grass004: { ...AC('Grass004'), tile: 1.0, license: 'CC0 ambientCG Grass004' },
  ground081: { ...AC('Ground081'), tile: 2.0, license: 'CC0 ambientCG Ground081' },
  gravel043: { ...AC('Gravel043'), tile: 1.0, license: 'CC0 ambientCG Gravel043' },
  rust009: { ...AC('Rust009'), tile: 1.0, license: 'CC0 ambientCG Rust009' },
  metal064: { ...AC('Metal064', '1K', true), tile: 1.0, license: 'CC0 ambientCG Metal064' },
  painted_metal014: { ...AC('PaintedMetal014', '2K'), tile: 1.0, license: 'CC0 ambientCG PaintedMetal014' }
};

export function createKit({ textureBase = DEFAULT_TEXTURE_BASE, anisotropy = 4 } = {}) {
  const loader = new THREE.TextureLoader();
  const cache = new Map();
  const load = (url, srgb) => {
    const key = url + (srgb ? '#s' : '#l');
    if (!cache.has(key)) {
      cache.set(key, loader.loadAsync(url).then((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = anisotropy;
        return t;
      }));
    }
    return cache.get(key);
  };
  const kit = {
    textureBase, load,
    // Returns MeshStandardMaterial built from a CC0 set. UVs must be in "tiles" (metres / set.tile).
    async pbr(name, { color = 0xffffff, roughness = 1, metalness = 0, normalScale = 1, ao = true, aoIntensity = 1, useRoughMap = true, extra = {} } = {}) {
      const s = TEXTURE_SETS[name];
      if (!s) throw new Error('unknown texture set ' + name);
      const u = (f) => textureBase + s.dir + f;
      const [map, normalMap, roughnessMap, aoMap] = await Promise.all([
        load(u(s.color), true), load(u(s.normal), false), load(u(s.rough), false), ao && !s.noAO ? load(u(s.ao), false) : null]);
      const m = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: useRoughMap ? roughnessMap : null, aoMap, color, roughness, metalness, aoMapIntensity: aoIntensity, ...extra });
      m.normalScale.set(normalScale, normalScale);
      m.userData.textureSet = name; m.userData.tile = s.tile; m.userData.license = s.license;
      return m;
    },
    tile: (name) => TEXTURE_SETS[name].tile
  };
  return kit;
}

// ---- geometry helpers -----------------------------------------------------------------------------
// Scales a geometry's UVs so that metric (world-space) distances map to tiles of `tile` metres.
export function planarUV(geometry, tile, axes = ['x', 'z'], offset = [0, 0]) {
  const p = geometry.attributes.position; const uv = new Float32Array(p.count * 2);
  const g = (i, a) => (a === 'x' ? p.getX(i) : a === 'y' ? p.getY(i) : p.getZ(i));
  for (let i = 0; i < p.count; i++) { uv[i * 2] = g(i, axes[0]) / tile + offset[0]; uv[i * 2 + 1] = g(i, axes[1]) / tile + offset[1]; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

// Accumulates arbitrary oriented boxes into one BufferGeometry with metric, grain-aligned UVs.
export class BoxBatch {
  constructor({ tileLen = 1.0, planks = 4, jitter = 0.18, seed = 7 } = {}) {
    this.jitter = jitter; this.col = [];
    this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.tileLen = tileLen; this.planks = planks; this.n = 0;
    this.rand = mulberry32(seed);
  }
  // Box from a to b (centre line), cross-section w x h; `up` picks the orientation of h.
  beam(a, b, w, h, up = new THREE.Vector3(0, 1, 0), o = {}) {
    const dir = new THREE.Vector3().subVectors(b, a); const L = dir.length(); if (L < 1e-5) return;
    dir.divideScalar(L);
    let u = up.clone().addScaledVector(dir, -up.dot(dir));
    if (u.lengthSq() < 1e-6) u = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    u.addScaledVector(dir, -u.dot(dir)).normalize();
    const s = new THREE.Vector3().crossVectors(dir, u).normalize();
    this._box(a, dir, s, u, L, w, h, o);
  }
  _box(a, d, s, u, L, w, h, o) {
    const hw = w / 2, hh = h / 2;
    const corner = (t, sx, ux) => new THREE.Vector3().copy(a).addScaledVector(d, t * L).addScaledVector(s, sx * hw).addScaledVector(u, ux * hh);
    const faces = [ // corners are [t along, s offset, u offset]; ax = which offset spans the plank width
      { n: s.clone(), c: [[0, 1, -1], [1, 1, -1], [1, 1, 1], [0, 1, 1]], across: h, ax: 2 },
      { n: s.clone().negate(), c: [[0, -1, 1], [1, -1, 1], [1, -1, -1], [0, -1, -1]], across: h, ax: 2 },
      { n: u.clone(), c: [[0, -1, 1], [0, 1, 1], [1, 1, 1], [1, -1, 1]], across: w, ax: 1 },
      { n: u.clone().negate(), c: [[0, 1, -1], [0, -1, -1], [1, -1, -1], [1, 1, -1]], across: w, ax: 1 }];
    const uOff = o.uOff ?? this.rand() * 4;
    const j = 1 + (this.rand() - 0.5) * 2 * this.jitter; const warm = (this.rand() - 0.5) * 0.08; const cr = Math.min(1.3, j * (1 + warm)), cg = j, cb = Math.min(1.3, j * (1 - warm));
    for (const f of faces) {
      const base = this.n; const band = Math.floor(this.rand() * this.planks) / this.planks;
      const vspan = Math.min(f.across / this.tileLen, 0.98 / this.planks);
      const v0 = band + 0.01;
      f.c.forEach((cc) => {
        const p = corner(cc[0], cc[1], cc[2]); this.pos.push(p.x, p.y, p.z); this.nor.push(f.n.x, f.n.y, f.n.z); this.col.push(cr, cg, cb);
        this.uv.push(uOff + cc[0] * L / this.tileLen, v0 + (cc[f.ax] + 1) / 2 * vspan);
      });
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); this.n += 4;
    }
    for (const t of [0, 1]) { // end caps
      const base = this.n; const nrm = d.clone().multiplyScalar(t ? 1 : -1);
      const cs = t ? [[1, -1, -1], [1, -1, 1], [1, 1, 1], [1, 1, -1]] : [[0, -1, -1], [0, 1, -1], [0, 1, 1], [0, -1, 1]];
      cs.forEach((cc) => { const p = corner(cc[0], cc[1], cc[2]); this.pos.push(p.x, p.y, p.z); this.nor.push(nrm.x, nrm.y, nrm.z); this.col.push(cr * 0.8, cg * 0.8, cb * 0.8); this.uv.push((cc[1] + 1) / 2 * w / this.tileLen * 0.5, 0.5 + (cc[2] + 1) / 2 * h / this.tileLen * 0.5); });
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); this.n += 4;
    }
  }
  // axis-aligned/rotated box centred at c with size (x,y,z) and optional quaternion
  block(c, size, q = new THREE.Quaternion(), o = {}) {
    const d = new THREE.Vector3(1, 0, 0).applyQuaternion(q), s = new THREE.Vector3(0, 0, 1).applyQuaternion(q), u = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const a = c.clone().addScaledVector(d, -size.x / 2);
    this._box(a, d, s, u, size.x, size.z, size.y, o);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// Canvas helpers used for procedural texture detail (documents, labels, normal maps).
export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && false) return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

// Convert a height canvas (greyscale) into a tangent-space normal-map CanvasTexture (non-colour data).
export function heightToNormalTexture(heightData, w, h, strength = 2, wrap = true) {
  const out = new Uint8Array(w * h * 4);
  const H = (x, y) => { if (wrap) { x = (x + w) % w; y = (y + h) % h; } else { x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1); } return heightData[y * w + x]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1); const i = (y * w + x) * 4;
    out[i] = (-dx / l * 0.5 + 0.5) * 255; out[i + 1] = (dy / l * 0.5 + 0.5) * 255; out[i + 2] = (1 / l * 0.5 + 0.5) * 255; out[i + 3] = 255;
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.colorSpace = THREE.NoColorSpace;
  return t;
}

// Tileable value noise (periodic) for procedural height fields.
export function periodicNoise(w, h, seed, octaves = 5, persistence = 0.5, base = 4) {
  const rnd = mulberry32(seed); const out = new Float32Array(w * h); let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = base * (1 << o); const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = rnd();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / w * n, fy = y / h * n; const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[(y0 % n) * n + (x0 % n)], b = g[(y0 % n) * n + ((x0 + 1) % n)], c = g[((y0 + 1) % n) * n + (x0 % n)], d = g[((y0 + 1) % n) * n + ((x0 + 1) % n)];
      out[y * w + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
    }
    total += amp; amp *= persistence;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

export function disposeTree(root) {
  root.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((mm) => mm.dispose?.()); });
}

// Triplanar-style box UVs: for each vertex pick the plane most perpendicular to its normal, metric tile size.
export function boxUV(geometry, tile = 1.0, offset = [0, 0]) {
  const p = geometry.attributes.position, n = geometry.attributes.normal; const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
    if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / tile + offset[0]; uv[i * 2 + 1] = v / tile + offset[1];
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geometry;
}

// Procedural cobble (Worley) albedo + normal, tileable; tile ~1.6 m (stones ~ 0.11 m).
export function cobbleTextures(n = 1024, cells = 14, seed = 11) {
  const r = mulberry32(seed); const pts = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + 0.15 + r() * 0.7) / cells, (j + 0.15 + r() * 0.7) / cells, r()]);
  const h = new Float32Array(n * n), alb = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n; const ci = Math.floor(u * cells), cj = Math.floor(v * cells); let f1 = 9, f2 = 9, id = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + cells) % cells, jj = (cj + dj + cells) % cells; const p = pts[jj * cells + ii]; const px = p[0] + (ci + di < 0 ? -1 : ci + di >= cells ? 1 : 0), py = p[1] + (cj + dj < 0 ? -1 : cj + dj >= cells ? 1 : 0);
      const d = Math.hypot((u - px) * 1.0, (v - py) * 1.0) * cells; if (d < f1) { f2 = f1; f1 = d; id = p[2]; } else if (d < f2) f2 = d;
    }
    const e = Math.min(1, (f2 - f1) * 2.6); const dome = Math.sqrt(Math.max(0, 1 - f1 * f1 * 0.9)); const hh = Math.min(e, 1) * (0.6 + 0.4 * dome) * (0.85 + id * 0.15);
    h[y * n + x] = hh; const tone = 0.62 + id * 0.35; const m = 0.5 + 0.5 * Math.min(1, e * 1.6);
    const i4 = (y * n + x) * 4; alb[i4] = 138 * tone * m + 8; alb[i4 + 1] = 128 * tone * m + 8; alb[i4 + 2] = 112 * tone * m + 8; alb[i4 + 3] = 255;
  }
  const map = new THREE.DataTexture(new Uint8Array(alb.buffer), n, n, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 8; map.needsUpdate = true;
  const normal = heightToNormalTexture(h, n, n, 4.5); normal.anisotropy = 8;
  return { map, normal };
}


export function edgeAlphaTexture() { // soft, noisy fade from the road edge (opaque) outward (transparent): road-edge wear
  const w = 256, h = 16; const c = makeCanvas(w, h); const x = c.getContext('2d'); const img = x.createImageData(w, h); const r = mulberry32(21);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const t = j / (h - 1); const n = (r() - 0.5) * 0.55 + (Math.sin(i * 0.21) * 0.12); const a = Math.max(0, Math.min(1, 1 - t * 1.25 + n * (0.4 + t))); const o = (j * w + i) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = a * 255; img.data[o + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

