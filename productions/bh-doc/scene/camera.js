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

export function egoAt(t, d) {
  const r = radiusAt(t, d);
  const u = clamp01((t - d.t0) / (d.tc - d.t0));
  const elev = lerp(8, 10, u) * Math.PI / 180;
  const az = 0.45 + 0.12 * u;
  const pos = [r * Math.cos(elev) * Math.sin(az), r * Math.sin(elev), r * Math.cos(elev) * Math.cos(az)];
  const toC = pos.map((x) => -x / Math.max(r, 1e-6));
  let fwd = norm([toC[0] + 0.03 * Math.cos(az), toC[1], toC[2] - 0.03 * Math.sin(az)]);
  // after the crossing the camera turns to look back out along the infall path (illustrative interior)
  const turn = smooth(d.tc + 0.3, d.tc + 3.3, t);
  const ang = turn * Math.PI * 0.94;
  const side = norm(cross(fwd, [0, 1, 0]));
  fwd = norm(add(scale(fwd, Math.cos(ang)), scale(cross(side, fwd), Math.sin(ang))));
  const roll = 0.05 * Math.sin(t * 0.21) + 0.10 * smooth(d.t0, d.tc, t) * Math.sin(t * 0.9);
  return { pos, fwd, roll, r };
}

// Infall speed relative to local static observers (free fall from rest at infinity).
export const betaAt = (r) => Math.min(Math.sqrt(1 / Math.max(r, 1e-6)), 0.985);
