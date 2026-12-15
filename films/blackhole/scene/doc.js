// v3 documentary edit: 13 shots in 5 chapters. Units rs = 1 for black-hole scenes.
// Returns everything a frame needs: scene mode, camera, shader params and overlay state.
import { cameraAt, betaAt, T_CROSS } from './camera.js';

export const DURATION = 60;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const ease = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const D = Math.PI / 180;
const sub = (a, b) => a.map((x, i) => x - b[i]);
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const sph = (r, elevDeg, az) => { const e = elevDeg * D; return [r * Math.cos(e) * Math.sin(az), r * Math.sin(e), r * Math.cos(e) * Math.cos(az)]; };
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x) => { const i = Math.floor(x), f = x - i, w = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), w) * 2 - 1; };
const shakeV = (t, amp) => [amp * vnoise(t * 11), amp * vnoise(t * 11 + 40), amp * vnoise(t * 11 + 80)];

const base = { mode: 0, disk: 1, star: null, flash: 0, shell: 0, probe: null, beta: 0, roll: 0, overlay: {} };

// Probe that falls radially along `dir`, freezing (as seen from far away) at the horizon.
function freezingProbe(dir, tl) {
  const rp = 1 + 11 * Math.exp(-tl / 1.8);
  const g = Math.sqrt(Math.max(0, 1 - 1 / rp));
  return { probe: { pos: dir.map((x) => x * rp), intensity: 60 * Math.pow(g, 4), temp: 8000 * g * g + 1800, stretch: 1 }, g, rp };
}

export const SHOTS = [
  { id: 'title', start: 0, end: 3.5, chapter: null, fn: (u) => ({
      pos: sph(lerp(170, 150, u), 7, 0.3), target: [0, 0, 0], fov: 13, roll: 0.02,
      overlay: { title: { text: 'What happens if you fall into a black hole?', a: smooth(0.1, 0.35, u) * (1 - smooth(0.85, 1, u)) } } }) },
  { id: 'star', start: 3.5, end: 7.0, fn: (u) => ({
      mode: 1, pos: sph(lerp(3.7, 3.0, u), 12, lerp(0, 0.35, u)), target: [0.25, 0, 0], fov: 50,
      star: { R: 1, T: 3000, I: 1.25 },
      overlay: { chapter: { n: '01', text: 'Birth of a black hole', a: smooth(0.05, 0.2, u) * (1 - smooth(0.85, 1, u)) },
                 card: { text: 'A red supergiant, 20× the mass of the Sun', a: smooth(0.3, 0.45, u) * (1 - smooth(0.9, 1, u)) } } }) },
  { id: 'collapse', start: 7.0, end: 8.6, fn: (u, t) => ({
      mode: 1, pos: sph(lerp(3.1, 4.4, ease(u)), 12, 0.35), target: [0.25 * (1 - u), 0, 0], fov: 50, shake: 0.004 * u,
      star: { R: lerp(1, 0.02, Math.pow(u, 2.2)), T: lerp(3000, 30000, Math.pow(u, 1.5)), I: lerp(1.25, 6, u * u) },
      overlay: { card: { text: 'Its fuel runs out. The core collapses in under a second.', a: smooth(0.05, 0.2, u) } } }) },
  { id: 'supernova', start: 8.6, end: 10.2, fn: (u) => ({
      mode: 1, pos: sph(lerp(4.6, 5.6, u), 12, 0.4), target: [0, 0, 0], fov: 55, shake: 0.01 * (1 - u),
      star: { R: 0.02, T: 30000, I: 5 }, flash: Math.exp(-u * 2.2) * 1.4, shell: lerp(0.15, 3.2, Math.pow(u, 0.6)),
      overlay: { card: { text: 'Supernova', a: smooth(0.1, 0.25, u) * (1 - smooth(0.85, 1, u)), big: true } } }) },
  { id: 'galaxy', start: 10.2, end: 15.3, fn: (u) => {
      const h = lerp(44, 10, ease(u));
      return { mode: 2, pos: [h * 0.15, h, h * 0.6], target: [0, 0, 0], fov: 46, roll: 0.25 * u,
        overlay: { chapter: { n: '02', text: 'The monster at our galaxy’s heart', a: smooth(0.03, 0.15, u) * (1 - smooth(0.85, 1, u)) },
          marks: [{ p: [0, 0, 0], text: 'Sagittarius A*', sub: '4 million × the Sun’s mass', ring: true, a: smooth(0.25, 0.4, u) },
                  { p: [8.2, 0, 0], text: 'You are here', sub: '26,000 light-years away', a: smooth(0.12, 0.25, u) * (1 - smooth(0.55, 0.7, u)) }] } };
    } },
  { id: 'anatomy', start: 15.3, end: 19.3, fn: (u) => {
      const pos = sph(lerp(46, 38, u), lerp(-6, 9, ease(u)), 0.25);
      const fwd = norm(sub([0, 0, 0], pos));
      const side = norm([fwd[2], 0, -fwd[0]]);
      const up = [0, 1, 0];
      return { pos, target: [0, 0, 0], fov: lerp(30, 34, u), roll: lerp(-0.1, 0.0, ease(u)),
        overlay: { chapter: { n: '03', text: 'Anatomy', a: smooth(0.03, 0.15, u) * (1 - smooth(0.85, 1, u)) },
          marks: [
            { p: up.map((x) => x * 0.0), text: 'Event horizon', sub: 'the point of no return', a: smooth(0.35, 0.5, u), dx: -1 },
            { p: side.map((x) => x * 2.65), text: 'Photon ring', sub: 'light orbiting the hole', a: smooth(0.5, 0.65, u), dx: 1 },
            { p: side.map((x) => x * -11), text: 'Accretion disk', sub: 'gas heated to millions of degrees', a: smooth(0.62, 0.77, u), dx: -1, dy: 1 }] } };
    } },
  { id: 'edge-on', start: 19.3, end: 21.3, fn: (u) => ({
      pos: sph(lerp(30, 26, u), lerp(1.2, 3.0, u), lerp(1.0, 1.6, ease(u))), target: [0, 0.2, 0], fov: 40, roll: lerp(0.16, -0.04, ease(u)) }) },
  { id: 'flyby', start: 21.3, end: 25.0, fn: (u) => {
      const az = lerp(3.5, 4.6, u), r = lerp(11, 8.8, u);
      const tangent = [Math.cos(az), 0, -Math.sin(az)];
      return { pos: sph(r, lerp(7.5, 4.5, u), az), target: tangent.map((x) => x * -2.2), fov: 64, roll: 0.18 * Math.sin(u * Math.PI * 1.3),
        overlay: { card: { text: 'Gas spins at up to half the speed of light', a: smooth(0.1, 0.25, u) * (1 - smooth(0.9, 1, u)) } } };
    } },
  { id: 'spaghetti', start: 25.0, end: 31.0, fn: (u) => {
      const pos = sph(15, 10, 0.8);
      const fwd = norm(sub([0, 0, 0], pos));
      const right = norm([fwd[2], 0, -fwd[0]]).map((x) => -x);
      const dir = norm([right[0] * 0.95, 0.3, right[2] * 0.95]);
      const rp = lerp(7.5, 1.25, Math.pow(u, 1.7));
      const stretch = Math.min(1 + 160 / Math.pow(rp, 3), 40);
      return { disk: 0, pos, target: dir.map((x) => x * 1.6), fov: lerp(34, 30, u),
        probe: { pos: dir.map((x) => x * rp), intensity: 30, temp: 6500, stretch },
        overlay: { chapter: { n: '04', text: 'The fall', a: smooth(0.02, 0.1, u) * (1 - smooth(0.4, 0.5, u)) },
          card: { text: 'A small black hole, 10× the Sun: tides stretch you apart', a: smooth(0.12, 0.22, u) },
          marks: [{ p: dir.map((x) => x * rp), text: u > 0.55 ? 'Spaghettification' : 'You', a: smooth(0.15, 0.3, u), dx: 1, small: true }] } };
    } },
  { id: 'watcher', start: 31.0, end: 37.5, fn: (u, t) => {
      const tl = t - 31.0;
      const az = 5.2 + 0.05 * u;
      const pos = sph(40, 9, az);
      const right = [Math.cos(az), 0, -Math.sin(az)];
      const dir = norm([right[0] * 0.9, 0.42, right[2] * 0.9]);
      const fp = freezingProbe(dir, tl);
      // distant observer's view of your clock: d(t_seen)/dt ≈ g (illustrative)
      let seen = 0; for (let k = 0; k < 200; k++) seen += freezingProbe(dir, tl * (k + 0.5) / 200).g * tl / 200;
      return { pos, target: dir.map((x) => x * lerp(4, 1.3, ease(u))), fov: lerp(30, 17, ease(u)), probe: fp.probe,
        overlay: { card: { text: 'A giant black hole: tides are gentle at the horizon', a: smooth(0.02, 0.1, u) * (1 - smooth(0.45, 0.55, u)) },
          clocks: { a: smooth(0.12, 0.22, u), you: tl, seen } } };
    } },
];

export function frameAt(t) {
  for (const s of SHOTS) if (t >= s.start && t < s.end) {
    const c = { ...base, ...s.fn((t - s.start) / (s.end - s.start), t) };
    let fwd = norm(sub(c.target, c.pos));
    if (c.shake) fwd = norm(fwd.map((x, i) => x + shakeV(t, c.shake)[i]));
    return { ...c, id: s.id, fwd, r: Math.hypot(...c.pos), fade: 1 };
  }
  // 37.5 s onward: first-person dive, horizon crossing at T_CROSS, interior, end card.
  const c = cameraAt(t);
  const amp = 0.012 * smooth(37.5, 42.8, t) * (t < T_CROSS + 0.6 ? 1 : 0.3);
  const fwd = norm(c.fwd.map((x, i) => x + shakeV(t, amp)[i]));
  const beta = betaAt(c.r);
  const overlay = {};
  if (t < T_CROSS) {
    overlay.hud = { a: smooth(37.7, 38.2, t), dist: c.r, speed: Math.sqrt(1 / c.r), bar: clamp01((14.5 - c.r) / 13.5) };
    overlay.card = { text: 'This one is so big, you cross the horizon in one piece', a: smooth(37.6, 38.0, t) * (1 - smooth(41.2, 41.6, t)) };
  }
  overlay.banner = { text: 'Event horizon crossed', a: smooth(T_CROSS - 0.1, T_CROSS + 0.1, t) * (1 - smooth(T_CROSS + 1.8, T_CROSS + 2.3, t)) };
  if (t >= T_CROSS + 1.2) {
    overlay.chapter = { n: '05', text: 'Inside', a: smooth(T_CROSS + 2.3, T_CROSS + 2.6, t) * (1 - smooth(T_CROSS + 5.5, T_CROSS + 6, t)) };
    overlay.countdown = { a: smooth(T_CROSS + 2.5, T_CROSS + 3, t) * (1 - smooth(55, 55.6, t)), left: Math.max(0, 26 * (1 - (t - T_CROSS) / (56 - T_CROSS))) };
  }
  overlay.end = { a: smooth(56.3, 57, t), credit: smooth(57.6, 58.2, t) };
  const fade = 1 - smooth(55.3, 56.3, t);
  return { ...base, id: t < T_CROSS ? 'dive' : (t < 56 ? 'interior' : 'end'), pos: c.pos, fwd, roll: c.roll, fov: c.fov, r: c.r, beta, overlay, fade };
}

// Global fades: fade in from black; short dips on two chapter changes.
export function fadeAt(t) {
  const dip = (tc, w) => smooth(0, w, Math.abs(t - tc));
  return smooth(0, 1.2, t) * dip(10.2, 0.3) * dip(25.0, 0.25) * dip(37.5, 0.2);
}

export const CUTS = SHOTS.map((s) => s.start).filter((x) => x > 0).concat([37.5]);
