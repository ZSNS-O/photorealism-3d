// First-person infall camera (S14 dive, S15/S16 interior). Units: Schwarzschild radius rs = 1.
// All timing arguments come from the shot ledger (events.horizon_cross_frame, events.singularity_frame).
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
export const R_START = 12.4;

export function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
export function norm(a) { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }
const add = (a, b) => a.map((x, i) => x + b[i]);
const scale = (a, s) => a.map((x) => x * s);

// d = { t0: dive start, tc: horizon crossing, ts: singularity } in film seconds.
export function radiusAt(t, d) {
  if (t <= d.tc) { const u = clamp01((t - d.t0) / (d.tc - d.t0)); const uu = u + 0.6 * Math.sin(2 * Math.PI * u) / (2 * Math.PI);   // eases the zoom rate (x0.4 at mid-dive) so the disk leaves the frame gradually
    return Math.pow(R_START, 1 - uu); }   // geometric approach: smooth zoom, the shadow grows smoothly into the crossing
  const w = clamp01((t - d.tc) / (d.ts - d.tc));
  return Math.max(0, Math.pow(1 - w, 2 / 3));
}

// Angular radius (rad, measured from the outward direction) of the interior window's edge ring; must match the shader:
// window half-angle W = 3.3 (1 - p^0.75), ring at 0.86 W.
export const windowRing = (p) => 0.86 * 3.3 * (1 - Math.pow(Math.max(p, 1e-3), 0.75));

// halfFov: half of the vertical field of view (rad) of the current shot; used to keep the window ring in frame.
export function egoAt(t, d, halfFov) {
  const r = radiusAt(t, d);
  const u = clamp01((t - d.t0) / (d.tc - d.t0));
  const elev = lerp(8, 10, u) * Math.PI / 180;
  const az = 0.45 + 0.12 * u;
  const pos = [r * Math.cos(elev) * Math.sin(az), r * Math.sin(elev), r * Math.cos(elev) * Math.cos(az)];
  const toC = pos.map((x) => -x / Math.max(r, 1e-6));
  let fwd = norm([toC[0] + 0.03 * Math.cos(az), toC[1], toC[2] - 0.03 * Math.sin(az)]);
  // After the crossing the camera turns to look back out along the infall path. The gaze angle from the outward direction
  // (thetaG, pi = looking at the hole, 0 = looking straight back) follows the window ring: it stays within 0.55 half-FOV of the ring
  // (and never beyond 0.5 of its angle), so the shrinking ring is always in frame. (Round-1 turn law was a fixed 3 s smoothstep that
  // swung the gaze past the ring while the window was still wide; see edit/round2-fix-report.json.)
  let ang = 0;
  if (t >= d.tc) {
    const p = clamp01((t - d.tc) / (d.ts - d.tc));
    const ring = windowRing(p);
    const track = Math.max(0.5 * ring, ring - 0.55 * halfFov);
    const thetaG = lerp(Math.PI, Math.min(track, Math.PI), smooth(d.tc, d.tc + 0.8, t));
    ang = Math.PI - thetaG;
  }
  const side = norm(cross(fwd, [0, 1, 0]));
  fwd = norm(add(scale(fwd, Math.cos(ang)), scale(cross(side, fwd), Math.sin(ang))));
  // Up reference rotated with the view. Turning back out along the infall path carries the gaze through the zenith, where the
  // world-up cross product (right = fwd x Y) flips sign: that flip was the 'whip' at f1198 (diff 31.6) in rounds 0-1, and it is NOT a camera move.
  const up = norm(add(scale([0, 1, 0], Math.cos(ang)), scale(cross(side, [0, 1, 0]), Math.sin(ang))));
  const roll = 0.05 * Math.sin(t * 0.21) + 0.10 * smooth(d.t0, d.tc, t) * Math.sin(t * 0.9);
  return { pos, fwd, up, roll, r };
}

// Infall speed relative to local static observers (free fall from rest at infinity).
export const betaAt = (r) => Math.min(Math.sqrt(1 / Math.max(r, 1e-6)), 0.985);
