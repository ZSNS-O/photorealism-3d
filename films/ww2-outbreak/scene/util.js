// Small deterministic helpers shared by the scenes.
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const lerp = (a, b, k) => a + (b - a) * k;
// Fade window: 0 before a, ramps to 1 over f, holds, ramps down to 0 ending at b.
export const win = (t, a, b, f = 0.6) => clamp(Math.min((t - a) / f, (b - t) / f));

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

// Value noise on a canvas, for paper, wood and fabric textures.
export function noiseCanvas(w, h, seed, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const img = g.createImageData(w, h); const r = rng(seed);
  const N = 64, grid = Array.from({ length: N * N }, r);
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const at = (i, j) => grid[((j % N + N) % N) * N + ((i % N + N) % N)];
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v); };
  const fbm = (x, y) => { let a = 0, s = 0.5, f = 1; for (let o = 0; o < 5; o++) { a += s * vn(x * f, y * f); s *= 0.5; f *= 2; } return a; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [R, G, B, A = 255] = paint(x / w, y / h, fbm, r); const i = (y * w + x) * 4;
    img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = A;
  }
  g.putImageData(img, 0, 0); return c;
}

export function tex(canvas, srgb = true, repeat = 1) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  return t;
}

// A text label drawn to a canvas, used as a sprite or plane texture.
export function labelCanvas(lines, { w = 512, h = 128, bg = null, fg = '#f1e8d4', font = 'DejaVu Serif, Georgia, serif', size = 54, sub = 30, border = null, subColor = '#d9b36c' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  g.shadowColor = bg ? 'transparent' : 'rgba(0,0,0,0.9)'; g.shadowBlur = bg ? 0 : 10;
  if (lines.length === 1) { g.font = `${size}px ${font}`; g.fillText(lines[0], w / 2, h / 2); }
  else { let fs = size; do { g.font = `${fs}px ${font}`; fs -= 2; } while (g.measureText(lines[0]).width > w * 0.88 && fs > 20); g.fillText(lines[0], w / 2, h * 0.38); g.font = `${sub}px DejaVu Sans, Arial, sans-serif`; g.fillStyle = subColor; g.fillText(lines[1], w / 2, h * 0.74); }
  return c;
}

// Orient a unit box (along +Y) between two points.
const _up = new THREE.Vector3(0, 1, 0);
export function beamMatrix(a, b, thick) {
  const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(_up, d.clone().normalize());
  return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(thick, len, thick));
}
