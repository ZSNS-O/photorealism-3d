// Multi-shot edit (v2). Units rs = 1, t = film seconds. Shots 6-8 reuse the infall camera in camera.js.
import { cameraAt, betaAt, T_CROSS } from './camera.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const ease = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const D = Math.PI / 180;
const sub = (a, b) => a.map((x, i) => x - b[i]);
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const sph = (r, elevDeg, az) => { const e = elevDeg * D; return [r * Math.cos(e) * Math.sin(az), r * Math.sin(e), r * Math.cos(e) * Math.cos(az)]; };

// Each shot: [start, end, fn(u, t) -> {pos, target, fov, roll, probe?}]
export const SHOTS = [
  { id: 'reveal', start: 0, end: 6.5, fn: (u) => ({   // rise up through the disk plane from below
      pos: sph(lerp(72, 60, u), lerp(-9, 11, ease(u)), 0.25), target: [0, 0, 0], fov: lerp(21, 25, u), roll: lerp(-0.12, 0.02, ease(u)) }) },
  { id: 'edge-on', start: 6.5, end: 11, fn: (u) => ({  // fast orbit almost in the disk plane
      pos: sph(lerp(30, 26, u), lerp(1.2, 3.0, u), lerp(1.0, 1.75, ease(u))), target: [0, 0.2, 0], fov: 40, roll: lerp(0.16, -0.04, ease(u)) }) },
  { id: 'crane', start: 11, end: 20, fn: (u) => ({     // face-on view craning down: the far side rises over the top
      pos: sph(lerp(24, 17, u), lerp(68, 10, ease(u)), lerp(2.2, 2.75, u)), target: [0, 0, 0], fov: lerp(52, 46, u), roll: 0 }) },
  { id: 'flyby', start: 20, end: 28.5, fn: (u) => {    // skim the disk, through approaching and receding sides
      const az = lerp(3.4, 4.75, u), r = lerp(11, 8.5, u);
      const pos = sph(r, lerp(7.5, 4.0, u), az);
      const tangent = [Math.cos(az), 0, -Math.sin(az)];
      return { pos, target: tangent.map((x) => x * -2.2), fov: 64, roll: 0.18 * Math.sin(u * Math.PI * 1.3) }; } },
  { id: 'watcher', start: 28.5, end: 36, fn: (u, t) => { // a distant observer watches a probe freeze at the horizon
      const az = 5.2 + 0.05 * u;
      const pos = sph(40, 9, az);
      const right = [Math.cos(az), 0, -Math.sin(az)];
      const dir = norm([right[0] * 0.9, 0.42, right[2] * 0.9]);
      const rp = 1 + 11 * Math.exp(-(t - 28.5) / 1.8);
      const g = Math.sqrt(Math.max(0, 1 - 1 / rp));
      const target = dir.map((x) => x * lerp(4, 1.3, ease(u)));
      return { pos, target, fov: lerp(30, 17, ease(u)), roll: 0,
        probe: { pos: dir.map((x) => x * rp), intensity: 60 * Math.pow(g, 4), temp: 8000 * g * g + 1800 } }; } },
];

const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x) => { const i = Math.floor(x), f = x - i, w = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), w) * 2 - 1; };

export function shotAt(t) {
  for (const s of SHOTS) if (t >= s.start && t < s.end) {
    const c = s.fn((t - s.start) / (s.end - s.start), t);
    const r = Math.hypot(...c.pos);
    return { id: s.id, pos: c.pos, fwd: norm(sub(c.target, c.pos)), roll: c.roll, fov: c.fov, r, beta: 0, probe: c.probe || null };
  }
  // 36 s onward: first-person dive, horizon crossing at T_CROSS, then the interior.
  const c = cameraAt(t);
  const shake = 0.012 * smooth(36, 42.8, t) * (t < T_CROSS + 0.6 ? 1 : 0.3);
  const fwd = norm([c.fwd[0] + shake * vnoise(t * 9), c.fwd[1] + shake * vnoise(t * 9 + 50), c.fwd[2] + shake * vnoise(t * 9 + 90)]);
  return { id: t < T_CROSS ? 'dive' : 'interior', pos: c.pos, fwd, roll: c.roll, fov: c.fov, r: c.r, beta: betaAt(c.r), probe: null };
}

// Brief dips to black at the two "change of viewpoint" cuts; hard cuts elsewhere.
export function fadeAt(t, duration) {
  const dip = (tc, w) => smooth(0, w, Math.abs(t - tc));
  return smooth(0, 1.5, t) * dip(28.5, 0.35) * dip(36, 0.25) * (1 - smooth(duration - 4.5, duration - 1.2, t));
}
