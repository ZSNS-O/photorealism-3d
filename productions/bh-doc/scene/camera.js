// First-person infall camera (S14 dive, S15/S16 interior). Units: Schwarzschild radius rs = 1.
// All timing arguments come from the shot ledger (events.horizon_cross_frame, events.singularity_frame).
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
export const R_START = 12.4;
const FPS_CAM = 24;   // ledger fps; only used to express the post-crossing laws in frames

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

// ---- Interior window (BH-BUILD-01 round 1, defects N2/N3) ----
// The outside universe is squeezed into a window of half-angle W around the outward direction; its edge carries a thin, sharp
// "disk remnant" ring at RING_FRAC * W. WIN0 > pi so the whole sky is inside the window at the crossing (continuity with the dive).
// Single source of truth: scene.js passes W to the shader as a uniform, camera.js uses the same ring angle for the gaze.
export const WIN0 = 3.3, RING_FRAC = 0.86;
const sgm = (x) => 1 / (1 + Math.exp(-x));
// Ring angle law (rad) vs frames n since the crossing and progress p = n / (singularity - crossing frames).
// Slow while the ring still wraps the shadow (n < ~12), brisk through the hemisphere (the ring is a great circle, i.e. a straight line, at
// 90 deg: spending few frames there removes the 'curvature inversion' of N3), then a long gentle collapse to a point at the singularity.
export const RING_NC = 22, RING_W = 6.0, RING_TAU = 45, RING_LO = 0.9;
export function ringAngle(n, p) {
  n = Math.max(n, 0);
  const hi = RING_FRAC * WIN0 - 0.04 * n, lo = RING_LO * Math.exp(-(n - RING_NC) / RING_TAU);
  return (lo + (hi - lo) * sgm((RING_NC - n) / RING_W)) * (1 - Math.pow(clamp01(p), 3));
}
export const windowHalf = (n, p) => ringAngle(n, p) / RING_FRAC;
// Gaze (angle from the outward direction; pi = looking at the hole, 0 = looking straight back along the infall path) follows the ring as in
// rounds 2-3 (it stays 0.55 half-FOV inside it, so the ring is always in frame); what changes in round 1 of BH-BUILD-01 is the ring law:
// it now passes the 90-degree great-circle (a straight line in a rectilinear view, where the curvature flips) in a few frames instead of ~25,
// and is small enough to be a centred full circle from about f1185 (see evidence/fix-measurements.json, n3_ring_visibility_f1170_1317).
export const gazeAngle = (n, ring, halfFov) => {
  const track = Math.max(0.5 * ring, ring - 0.55 * halfFov);
  return Math.PI + (Math.min(track, Math.PI) - Math.PI) * smooth(0, 0.8 * FPS_CAM, n);
};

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
    const n = (t - d.tc) * FPS_CAM;
    const p = clamp01((t - d.tc) / (d.ts - d.tc));
    ang = Math.PI - gazeAngle(n, ringAngle(n, p), halfFov);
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
