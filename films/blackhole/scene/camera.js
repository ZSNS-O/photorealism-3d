// Deterministic camera timeline in units of the Schwarzschild radius (rs = 1).
// Time t is film seconds (0..60). Horizon crossing at T_CROSS.
export const DURATION = 60;
export const T_CROSS = 43.0;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Radius: long, slow approach that accelerates like a real infall.
export function radiusAt(t) {
  if (t <= T_CROSS) {
    // r(t) = r0 * (1 - t/T')^(2/3) shape (free-fall from rest at infinity), remapped
    const u = t / T_CROSS;              // 0..1
    const r0 = 46, r1 = 1.0;
    const k = Math.pow(1 - u, 2 / 3);   // 1..0
    return r1 + (r0 - r1) * k;
  }
  // Inside: radius keeps falling toward 0 by the end of the film.
  const u = Math.min(1, (t - T_CROSS) / (DURATION - 2 - T_CROSS));
  return Math.max(0.0, 1.0 * Math.pow(1 - u, 2 / 3));
}

export function cameraAt(t) {
  const r = radiusAt(t);
  // Polar angle above the disk plane (degrees) and azimuth sweep.
  const elev = lerp(14, 4, smooth(0, 30, t)) + 6 * smooth(30, 42, t);
  const az = -0.35 + 0.9 * smooth(0, 40, t);
  const e = elev * Math.PI / 180;
  const pos = [r * Math.cos(e) * Math.sin(az), r * Math.sin(e), r * Math.cos(e) * Math.cos(az)];
  // Look direction: toward the hole, slightly offset early for composition,
  // then after the crossing slowly turn around to look back out (up the infall path).
  const toC = pos.map((x) => -x / Math.max(r, 1e-6));
  const offset = lerp(0.07, 0.0, smooth(4, 26, t));
  let fwd = [toC[0] + offset * Math.cos(az), toC[1] - 0.02 * (1 - smooth(0, 20, t)), toC[2] - offset * Math.sin(az)];
  const turn = smooth(T_CROSS + 0.5, T_CROSS + 5.5, t); // 0 = look in, 1 = look back out
  const ang = turn * Math.PI * 0.92;
  // rotate fwd about the world-up-ish axis perpendicular to radial direction
  const up0 = [0, 1, 0];
  let side = cross(fwd, up0); side = norm(side);
  const f = norm(fwd);
  fwd = norm(add(scale(f, Math.cos(ang)), scale(cross(side, f), Math.sin(ang))));
  const roll = 0.06 * Math.sin(t * 0.21) + 0.12 * smooth(36, 46, t) * Math.sin(t * 0.9);
  const fov = lerp(30, 70, smooth(0, 44, t)) + lerp(0, 10, smooth(T_CROSS, T_CROSS + 8, t));
  return { pos, fwd, roll, fov, r };
}

// Infall speed relative to local static observers (free fall from rest at infinity).
export const betaAt = (r) => Math.min(Math.sqrt(1 / Math.max(r, 1e-6)), 0.985);

function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a) { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }
function add(a, b) { return a.map((x, i) => x + b[i]); }
function scale(a, s) { return a.map((x) => x * s); }
export { cross, norm };
