// BH-EDIT-01 animatic timeline. Shot boundaries, chapters, lens FOV and key events are READ FROM the shot ledger
// (../edit/shot-ledger.json); this file only supplies the per-shot camera/graphics functions keyed by shot id.
// Units rs = 1 for black-hole scenes. Returns everything a frame needs: scene mode, camera, shader params, overlay state.
import { egoAt, betaAt } from './camera.js';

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
// visibility of a graphic: fade in at `a` seconds into the shot, optional fade out ending at `b`.
const vis = (tl, a, b = null, f = 0.22) => smooth(a, a + f, tl) * (b === null ? 1 : 1 - smooth(b - f, b, tl));

const res = await fetch(new URL('../edit/shot-ledger.json', import.meta.url));
if (!res.ok) throw new Error('shot ledger not found: ' + res.status);
export const LEDGER = await res.json();
export const FPS = LEDGER.fps;
export const TOTAL = LEDGER.total_frames;
const SH = LEDGER.shots.map((s) => ({ ...s, t0: s.start / FPS, t1: s.end_exclusive / FPS, dur: (s.end_exclusive - s.start) / FPS }));
const byId = Object.fromEntries(SH.map((s) => [s.id, s]));
const EV = LEDGER.events;
export const T_CROSS = EV.horizon_cross_frame / FPS;
export const T_SING = EV.singularity_frame / FPS;
const T_DIVE = byId['S14-dive'].t0;
const EGO = { t0: T_DIVE, tc: T_CROSS, ts: T_SING };

export const SPIN = +(new URLSearchParams(location.search).get('spin') || 3);   // disk time-compression factor (14 before BH-BUILD-01); URL override is a measurement aid only
const S11_DIST = 34, S11_PROBE = 2.2;
const EXPO = { 'S07-scale': 2.6, 'S09-edge-on': 2.2, 'S10-flyby': 0.5, 'S11-small-bh': 2.0, 'S12-giant-bh': 0.35, 'S13-watcher': 1.6 };   // per-shot exposure multipliers (L2-D6/D8), filled below
const SKY = { 'S07-scale': 12, 'S11-small-bh': 2.5 };   // Milky Way band gain (L2-D6: readable lensed rim in the 'to scale' shot)
const SHUTTER = { 'S10-flyby': 3, 'S12-giant-bh': 3, 'S14-dive': 3, 'S15-interior': 3 };
const base = { shutter: 1, exposure: 1, mode: 0, disk: 1, star: null, flash: 0, shell: 0, probe: null, beta: 0, roll: 0, inside: 0, overlay: {} };
const TAG_ILL = 'ILLUSTRATION', TAG_COMP = 'COMPUTED LIGHT PATHS';

// Probe that falls radially along `dir`, freezing (as seen from far away) at the horizon.
// Key light for the probe body: S12/S13 are lit by the disk (point on its bright, approaching side, left of the view); S11 has no disk, so an illustrative distant star lights it.
const diskLight = (camPos, probePos) => { const f = norm(sub([0, 0, 0], camPos)); const right = norm([f[2], 0, -f[0]]).map((x) => -x); const pd = right.map((x) => -x * 4.5); return norm(sub(pd, probePos)); };
const S11_LIGHT = norm([-0.55, 0.5, 0.67]);
function freezingProbe(dir, tl, camPos) {
  const rp = 1 + 11 * Math.exp(-tl / 0.75);   // retimed (was 1.8 s): reaches ~1.07 rs by the end of S13 so the redshift and dimming are visible inside the shot
  const g = Math.sqrt(Math.max(0, 1 - 1 / rp));
  const pos = dir.map((x) => x * rp);
  // D2 reddening curve unchanged (temp); the glow keeps the g^4 dimming; the shaded body dims as g (reflected disk light, not a bolometric emitter) so its terminator stays readable near the horizon
  return { probe: { pos, intensity: 60 * Math.pow(g, 4), temp: 8000 * g * g + 1800, stretch: 1, size: 1.7, body: 0.9 * g, glow: 0.035, light: diskLight(camPos, pos), lightCol: [1.0, 0.66, 0.36] }, g, rp };
}
const FN = {};
// ---- Beat 1: hook ----
FN['S01-hook'] = (u, s) => ({ pos: sph(lerp(170, 150, u), 7, 0.3), target: [0, 0, 0], roll: 0.02,
  overlay: { tag: TAG_COMP, title: { text: 'Falling Into a Black Hole', a: vis(s.tl, 0.25, s.dur) } } });
// ---- Beat 2: origin ----
FN['S02-star'] = (u, s) => ({ mode: 1, pos: sph(lerp(3.7, 3.0, u), 12, lerp(0, 0.35, u)), target: [0.25, 0, 0],
  star: { R: 1, T: 3000, I: 1.25 },
  overlay: { tag: TAG_ILL, chapter: { n: '01', text: 'Origin', a: vis(s.tl, 0.15, s.dur - 0.1) },
             card: { text: 'A red supergiant', a: vis(s.tl, 0.9, s.dur - 0.1) } } });
FN['S03-collapse'] = (u, s) => ({ mode: 1, pos: sph(lerp(3.1, 4.4, ease(u)), 12, 0.35), target: [0.25 * (1 - u), 0, 0], shake: 0.004 * u,
  star: { R: lerp(1, 0.02, Math.pow(u, 2.2)), T: lerp(3000, 30000, Math.pow(u, 1.5)), I: lerp(1.25, 3.0, u * u) },
  overlay: { tag: TAG_ILL, card: { text: 'The fuel runs out and the core collapses', a: vis(s.tl, 0.1, s.dur - 0.1) } } });
FN['S04-supernova'] = (u, s) => ({ mode: 1, pos: sph(lerp(4.6, 5.6, u), 12, 0.4), target: [0, 0, 0], shake: 0.01 * (1 - u),
  bloom: 0.06, star: { R: 0.02, T: 30000, I: 5 }, flash: Math.exp(-u * 2.2) * 1.4, shell: lerp(0.15, 3.2, Math.pow(u, 0.6)),
  overlay: { tag: TAG_ILL, card: s.tl < 1.15 ? { text: 'Supernova', a: vis(s.tl, 0.1, 1.15), big: true } : { text: 'Some massive stars leave a black hole behind', a: vis(s.tl, 1.3, null) } } });
// ---- Beat 3: where and how big ----
FN['S05-galaxy'] = (u, s) => { const h = lerp(44, 14, ease(u));
  return { mode: 2, pos: [h * 0.15, h, h * 0.6], target: [0, 0, 0], roll: 0.25 * u,
    overlay: { tag: TAG_ILL, chapter: { n: '02', text: 'Where and how big', a: vis(s.tl, 0.15, s.dur - 0.2) },
      marks: [{ p: [8.2, 0, 0], text: 'You are here', sub: 'about 26,000 light-years away', a: vis(s.tl, 0.9, 3.0), dx: 1 },
              { p: [0, 0, 0], text: 'Sagittarius A*', sub: 'about 4 million times the Sun’s mass', ring: true, a: vis(s.tl, 2.3, null), dx: -1 }] } }; };
FN['S06-core'] = (u, s) => ({ pos: sph(lerp(120, 72, ease(u)), lerp(48, 30, ease(u)), lerp(0.2, 0.55, u)), target: [0, 0, 0], roll: 0,
  overlay: { tag: TAG_COMP } });   // D5: card removed (repeated the caption; the S05 marker carries the mass)
FN['S07-scale'] = (u, s) => ({ disk: 0, pos: sph(lerp(38, 34, u), 84, 0.2), target: [0, 0, 0], roll: 0,
  overlay: { tag: TAG_COMP,
    rings: [{ r: 4.9, label: 'Mercury’s orbit', sub: '(to scale)', ang: 0.62, a: vis(s.tl, 0.0, null, 0.17), dash: true },   // L2-D6: ring draw-in starts on the first frame
            { r: 1.0, label: 'Event horizon', sub: '(to scale)', ang: 3.8, a: vis(s.tl, 0.25, null, 0.17) }],
    card: { text: 'The horizon is about a fifth of the Sun-to-Mercury distance', a: vis(s.tl, 1.4, null), w: 22 } } });
// ---- Beat 4: anatomy ----
FN['S08-anatomy'] = (u, s) => { const pos = sph(lerp(28, 25, ease(u)), lerp(6.5, 9.5, ease(u)), 0.25);
  return { pos, target: [0, 0, 0], roll: lerp(-0.1, 0.0, ease(u)),
    overlay: { tag: TAG_COMP, chapter: { n: '03', text: 'Anatomy', a: vis(s.tl, 0.15, s.dur - 0.2) },
      marks: [{ s: [0.5, 0.5], text: 'Dark shadow', sub: 'the horizon hides inside it', a: vis(s.tl, 0.9, null), dx: -1, dy: 1.2 },
              { s: [0.5, 0.31], text: 'Far side of the disk', sub: 'bent up over the top', a: vis(s.tl, 1.7, null), dx: 1, dy: -0.4 },
              { s: [0.5, 0.69], text: 'Underside', sub: 'bent into view below', a: vis(s.tl, 2.6, null), dx: 1, dy: 0.5 }] } }; };
FN['S09-edge-on'] = (u, s) => ({ pos: sph(lerp(30, 26, u), lerp(1.2, 3.0, u), lerp(1.0, 1.6, ease(u))), target: [0, 0.2, 0], roll: lerp(0.16, -0.04, ease(u)),
  overlay: { tag: TAG_COMP, card: { text: 'Relativistic Doppler beaming|approaching gas looks brighter, receding gas dimmer', a: vis(s.tl, 0.25, s.dur - 0.1) } } });
FN['S10-flyby'] = (u, s) => { const az = lerp(3.5, 4.6, u), r = lerp(11, 8.8, u);
  const tangent = [Math.cos(az), 0, -Math.sin(az)];
  return { pos: sph(r, lerp(7.5, 4.5, u), az), target: tangent.map((x) => x * -2.2), roll: 0.18 * Math.sin(u * Math.PI * 1.3),
    overlay: { tag: TAG_COMP } }; };   // D5: card removed (repeated the caption)
// ---- Beat 5: size decides your fate ----
FN['S11-small-bh'] = (u, s) => { const pos = sph(S11_DIST, 10, 0.8);   // L2-D7a: camera moved out (15 -> 34 rs) so the 'small' hole really is small on screen; probe glow enlarged (illustrative stand-in) to stay readable
  const fwd = norm(sub([0, 0, 0], pos));
  const right = norm([fwd[2], 0, -fwd[0]]).map((x) => -x);
  const dir = norm([right[0] * 0.95, 0.3, right[2] * 0.95]);
  const rp = lerp(7.5, 1.25, Math.pow(u, 1.7));
  const stretch = Math.min(1 + 160 / Math.pow(rp, 3), 40);
  return { disk: 0, pos, target: dir.map((x) => x * 1.6),
    probe: { pos: dir.map((x) => x * rp), intensity: 30, temp: 6500, stretch, size: S11_PROBE, body: 0.45, glow: 0.0, light: S11_LIGHT, lightCol: [0.92, 0.96, 1.0] },
    overlay: { tag: 'ILLUSTRATIVE · TIDES SCALE AS 1/r³', chapter: { n: '04', text: 'Size decides your fate', a: vis(s.tl, 0.1, 1.5) },
      marks: [{ p: dir.map((x) => x * rp), text: u > 0.55 ? 'Spaghettification' : 'You (a probe)', a: vis(s.tl, 0.5, null), dx: 1, small: true }] } }; };
FN['S12-giant-bh'] = (u, s) => { const dirP = norm([0.9, 0.12, 0.42]);
  const pos = sph(9, 16, 0.9);
  const rp = lerp(3.4, 1.2, ease(u));
  // L2-D7b: the camera no longer follows the probe (the target drift used to cancel its screen motion): it now visibly travels across the shadow rim
  return { pos, target: dirP.map((x) => x * 1.8),
    probe: { pos: dirP.map((x) => x * rp), intensity: 40, temp: 6500, stretch: 1.0, size: 1.0, body: 2.2, glow: 0.05, light: diskLight(pos, dirP.map((x) => x * rp)), lightCol: [1.0, 0.66, 0.36] },
    overlay: { tag: 'ILLUSTRATIVE · PROBE STANDS IN FOR A PERSON',
      marks: [{ p: dirP.map((x) => x * rp), text: 'You (a probe)', a: vis(s.tl, 0.8, null), dx: 1, small: true }] } }; };
// ---- Beat 6: two points of view ----
FN['S13-watcher'] = (u, s) => { const tl = s.tl;
  const az = 5.2 + 0.05 * u; const pos = sph(40, 9, az);
  const right = [Math.cos(az), 0, -Math.sin(az)];
  const dir = norm([right[0] * 0.9, 0.42, right[2] * 0.9]);
  const fp = freezingProbe(dir, tl, pos);
  let seen = 0; for (let k = 0; k < 200; k++) seen += freezingProbe(dir, tl * (k + 0.5) / 200, pos).g * tl / 200;
  return { pos, target: dir.map((x) => x * lerp(4, 1.3, ease(u))), probe: fp.probe,
    overlay: { tag: 'ILLUSTRATIVE · PROBE STANDS IN FOR A PERSON', chapter: { n: '05', text: 'Two points of view', a: vis(tl, 0.1, 1.6) },
      card: { text: 'As you near the horizon', a: vis(tl, 0.9, null) },
      clocks: { a: vis(tl, 0.6, null), you: tl, seen } } }; };
// ---- Beat 7/8: crossing, inside, end ----
function ego(t, s) {
  const fv = Array.isArray(s.camera.fov_deg) ? lerp(s.camera.fov_deg[0], s.camera.fov_deg[1], ease((t - s.t0) / s.dur)) : s.camera.fov_deg;
  const c = egoAt(t, EGO, fv * D / 2);
  const amp = 0.012 * smooth(T_DIVE, T_CROSS, t) * (t < T_CROSS + 0.6 ? 1 : 0.3);
  const f = norm(c.fwd.map((x, i) => x + shakeV(t, amp)[i]));
  return { pos: c.pos, fwd: f, up: c.up, roll: c.roll, r: c.r, beta: betaAt(c.r) };
}
const MIX_A = 0.30;   // s: interior view fades in from MIX_A before to MIX_A after the crossing frame
const insideP = (t) => (t >= T_CROSS - MIX_A ? Math.max(1e-3, clamp01((t - T_CROSS) / (T_SING - T_CROSS))) : 0);
const mixP = (t) => smooth(T_CROSS - MIX_A, T_CROSS + MIX_A, t);   // 0 exterior ray trace .. 1 interior window view
const bannerA = (t) => smooth(T_CROSS, T_CROSS + 0.35, t) * (1 - smooth(T_CROSS + 1.2, T_CROSS + 1.8, t));
const left = (t) => Math.max(0, 26.3 * (1 - insideP(t)));
FN['S14-dive'] = (u, s, t) => { const c = ego(t, s);
  const hudA = 1 - smooth(T_CROSS - 0.1, T_CROSS + 0.5, t);   // HUD fades over 0.6 s around the crossing instead of vanishing (accepted overlap with the banner); its readouts are blanked after the crossing
  const o = { tag: TAG_COMP, chapter: { n: '06', text: 'The fall', a: vis(s.tl, 0.1, 0.95) } };   // L2-D9: chapter card gone before the HUD is fully up (fewer text layers)
  o.hud = { a: vis(s.tl, 0.75, null) * hudA, dist: c.r, speed: Math.sqrt(1 / Math.max(c.r, 1)), bar: clamp01((R_BAR - c.r) / (R_BAR - 1)), inside: t > T_CROSS + 1e-6 };
  o.banner = { text: 'Event horizon crossed', a: bannerA(t) };
  return { ...c, inside: insideP(t), mix: mixP(t), overlay: o }; };
const R_BAR = 12.4;
FN['S15-interior'] = (u, s, t) => { const c = ego(t, s);
  return { ...c, inside: insideP(t), mix: 1, overlay: { tag: 'ILLUSTRATION · VIEW INSIDE THE HORIZON',
    banner: { text: 'Event horizon crossed', a: bannerA(t) },
    countdown: { a: vis(s.tl, 0.4, null), left: left(t) } } }; };
FN['S16-singularity'] = (u, s, t) => { const c = ego(t, s);
  return { ...c, inside: insideP(t), mix: 1, overlay: { tag: 'ILLUSTRATION · VIEW INSIDE THE HORIZON',
    countdown: { a: 1, left: left(t) } } }; };
FN['S17-end'] = (u, s, t) => ({ pos: [0.001, 0.0004, 0.001], fwd: [-0.7, -0.3, -0.65], roll: 0, r: 0.0015, beta: 0, inside: 1, mix: 1,
  overlay: { end: { a: vis(s.tl, 0, null, 2 / 24), disc: vis(s.tl, 0, null, 2 / 24) } } });   // D4: title and disclosure panel appear together at the cut (2-frame ramp) and hold to the last frame

for (const s of SH) if (!FN[s.id]) throw new Error('ledger shot without scene function: ' + s.id);
for (const k of Object.keys(FN)) if (!byId[k]) throw new Error('scene function without ledger shot: ' + k);

export const SHOT_RANGE = (frame) => { const s = SH[shotIndexAt(frame)]; return [s.start, s.end_exclusive]; };
export function shotIndexAt(frame) { for (let i = 0; i < SH.length; i++) if (frame >= SH[i].start && frame < SH[i].end_exclusive) return i; throw new Error('frame outside ledger: ' + frame); }

export function frameAt(frame) {
  const s = SH[shotIndexAt(frame)];
  const t = frame / FPS;
  const u = (t - s.t0) / s.dur;
  const sc = { ...s, tl: t - s.t0 };
  const c = { ...base, exposure: EXPO[s.id] ?? 1, skyGain: SKY[s.id] ?? 1, shutter: SHUTTER[s.id] ?? 1, ...FN[s.id](u, sc, t) };
  const fov = Array.isArray(s.camera.fov_deg) ? lerp(s.camera.fov_deg[0], s.camera.fov_deg[1], ease(u)) : s.camera.fov_deg;
  let fwd = c.fwd || norm(sub(c.target, c.pos));
  if (c.shake) fwd = norm(fwd.map((x, i) => x + shakeV(t, c.shake)[i]));
  const fade = smooth(0, 0.5, t);   // single fade-in from black; every other transition is a hard cut
  return { ...c, id: s.id, chapter: s.chapter, fov, fwd, r: c.r ?? Math.hypot(...c.pos), fade, frame };
}
