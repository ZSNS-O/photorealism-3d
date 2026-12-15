// Measurement aids (no effect on pixels): geometry of the interior window's edge ring and probe screen position, computed with the SAME camera basis
// vectors the shader receives. Used by the render manifests (fields ring, probeScreen) for evidence/fix-measurements.json.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
// pos: camera position, f/r/u: unit forward/right/up, tanHalf: tan(vfov/2), aspect: W/H, ring: ring angle (rad) from the outward direction.
// Returns { vis: share of 720 ring samples inside the frame, axisInCap: gaze direction is inside the window cap }.
export function ringVisibility(pos, f, r, u, tanHalf, aspect, ring) {
  const n = nrm(pos), e1 = nrm(crs(n, [0, 1, 0])), e2 = crs(n, e1);
  let ok = 0; const N = 720;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(ring), s = Math.sin(ring);
    const P = [0, 1, 2].map((k) => c * n[k] + s * (Math.cos(a) * e1[k] + Math.sin(a) * e2[k]));
    const z = dot(P, f); if (z <= 1e-3) continue;
    const x = dot(P, r) / (z * tanHalf * aspect), y = dot(P, u) / (z * tanHalf);
    if (Math.abs(x) <= 1 && Math.abs(y) <= 1) ok++;
  }
  return { vis: ok / N, axisInCap: Math.acos(Math.max(-1, Math.min(1, dot(f, n)))) < ring };
}
// Screen position (fraction of the frame, origin top-left) of a world point; null if behind the camera. Same maths as overlay.js project().
export function screenOf(p, pos, f, r, u, tanHalf, aspect) {
  const v = [0, 1, 2].map((k) => p[k] - pos[k]); const z = dot(v, f); if (z <= 0) return null;
  const x = dot(v, r) / (z * tanHalf * aspect), y = dot(v, u) / (z * tanHalf);
  return [+((x + 1) / 2).toFixed(5), +((1 - (y + 1) / 2)).toFixed(5)];
}
