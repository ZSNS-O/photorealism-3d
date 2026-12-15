// GLSL ES 3.00 shaders. Units: Schwarzschild radius rs = 1.
// Light paths use the exact Schwarzschild orbit equation written in Cartesian form
// (u'' + u = 1.5 rs u^2  <=>  a = -1.5 h^2 x / r^5), integrated with RK4.
export const vert = /* glsl */`
out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const traceFrag = /* glsl */`
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uRes;
uniform vec3 uPos;      // camera position
uniform vec3 uFwd, uRight, uUp;
uniform float uTanHalf;  // tan(fov/2)
uniform float uBeta;     // infall speed vs. static observers
uniform float uTime;     // film seconds
uniform float uInside;   // 0..1 progress from horizon to singularity (interior view)
uniform float uWin;      // interior window half-angle W (rad), law in camera.js
uniform float uRing;     // angle of the window's edge ring from the outward direction (rad), law in camera.js
uniform float uMix;      // 0 = exterior ray trace only, 1 = interior view only; blended over the crossing
uniform float uExposure;
uniform float uSpin;      // disk time compression factor (was a constant 14)
uniform float uSkyGain;   // per-shot gain on the faint Milky Way band only (stars unchanged); 1 = nominal
uniform vec2 uJitter;
uniform vec3 uProbe; uniform float uProbeI, uProbeT;  // small glowing probe
uniform float uProbeStretch;     // tidal stretch factor (1 = sphere)
uniform float uProbeSize;        // probe size multiplier (1 = nominal)
uniform float uProbeBody;        // radiance of the shaded probe body (0 = body off); D2 curve is applied in doc.js
uniform float uProbeGlow;        // weight of the small glow halo around the probe (the round-1 sprite)
uniform vec3 uProbeL;            // unit vector from the probe towards its key light (the disk, or a distant star in S11)
uniform vec3 uProbeLCol;         // key-light colour/strength
uniform int uMode;               // 0 black hole, 1 star / collapse / supernova, 2 galaxy
uniform float uDisk;             // accretion disk brightness multiplier (0 = no disk)
uniform float uStarR, uStarT, uStarI, uFlash, uShell;
uniform float uNoSky;            // measurement aid only: 1 = no background sky in the star scene (isolates the star halo)

const float DISK_IN = 3.0;   // ISCO = 3 rs
const float DISK_OUT = 16.0;

float hash13(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 hash33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vnoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }

float fbmLo(vec3 p){ return 0.57*vnoise(p) + 0.29*vnoise(p*2.01 + 4.3) + 0.14*vnoise(p*4.03 + 9.1); }   // 3 low octaves: smooth in angle (halo test: adjacent 1-degree bins within 2 %)

// Approximate blackbody colour (linear sRGB, normalised) for temperature in K.
vec3 blackbody(float T){
  T = clamp(T, 1000.0, 40000.0) / 100.0;
  vec3 c;
  c.r = T <= 66.0 ? 1.0 : clamp(1.292936 * pow(T-60.0, -0.1332047), 0.0, 1.0);
  c.g = T <= 66.0 ? clamp(0.3900816*log(T)-0.6318414, 0.0, 1.0) : clamp(1.1298909*pow(T-60.0,-0.0755148),0.0,1.0);
  c.b = T >= 66.0 ? 1.0 : (T <= 19.0 ? 0.0 : clamp(0.5432068*log(T-10.0)-1.1962541,0.0,1.0));
  return pow(c, vec3(2.2));
}

// Background sky: point stars on three scales plus a dusty galactic band.
vec3 stars(vec3 d, float scale, float density, float bright){
  vec3 p = d*scale; vec3 c = floor(p); vec3 acc = vec3(0);
  for(int z=-1; z<=1; z++) for(int y=-1; y<=1; y++) for(int x=-1; x<=1; x++){
    vec3 cell = c + vec3(x,y,z);
    vec3 h = hash33(cell);
    if (h.x > density) continue;
    vec3 sp = normalize(cell + hash33(cell+7.1)) ;
    float dd = length(normalize(d) - sp) * scale;
    float m = pow(hash13(cell+3.7), 18.0);
    float temp = mix(3200.0, 12000.0, pow(h.y, 1.6));
    acc += blackbody(temp) * bright * (0.15 + 6.0*m) * exp(-dd*dd*2200.0);
  }
  return acc;
}
vec3 sky(vec3 d){
  d = normalize(d);
  // Galactic plane tilted relative to the disk.
  vec3 gN = normalize(vec3(0.35, 0.82, -0.45));
  float b = dot(d, gN);
  float band = exp(-b*b*28.0);
  float dust = fbm(d*7.0 + 2.0);
  float clouds = fbm(d*3.0 - 5.0);
  vec3 mw = mix(vec3(0.55,0.5,0.62), vec3(1.0,0.82,0.62), smoothstep(0.3,0.8,clouds));
  vec3 col = mw * band * (0.35 + 0.9*clouds) * smoothstep(0.30, 0.62, dust) * 0.020 * uSkyGain;
  col += stars(d, 160.0, 0.18, 0.9);
  col += stars(d, 420.0, 0.10, 0.35) * (1.0 + 3.0*band);
  return col;
}

// Accretion disk emission at a crossing point, observed along photon direction k.
vec4 diskSample(vec3 p, vec3 k){
  if (uDisk <= 0.0) return vec4(0);
  float r = length(p.xz);
  if (r < DISK_IN || r > DISK_OUT) return vec4(0);
  float phi = atan(p.z, p.x);
  float omega = sqrt(0.5 / (r*r*r));           // Keplerian, M = rs/2
  float rot = phi + omega * uTime * uSpin;       // time-scaled orbital motion (illustrative time compression; BH-BUILD-01 lowered it from 14 to cut 24 fps strobing, L2-D10)
  float lr = log(r);
  float sp = rot - 1.6*lr;                       // trailing log-spiral shear
  float n1 = fbm(vec3(lr*7.0, cos(sp)*3.2, sin(sp)*3.2));
  float n2 = fbm(vec3(lr*26.0 + 2.5*n1, cos(sp*2.0+n1)*6.0, sin(sp*2.0+n1)*6.0));
  float n3 = vnoise(vec3(lr*60.0, cos(sp*3.0)*14.0, sin(sp*3.0)*14.0));
  float streak = pow(0.25 + 1.5*n1*n2*(0.85+0.3*n3), 1.6);   // L2-D10: the finest streak band (n3) is weakened: it aliased at 24 fps / 1080p
  // Novikov-Thorne-like temperature profile (inner hotter), peak ~ 5000 K here: warm orange-yellow like the NASA SVS 14585 disk (BH-BUILD-01; was ~9000 K, near-white).
  float x = DISK_IN / r;
  float T = 5600.0 * pow(x, 0.75) * pow(max(1.0 - sqrt(x), 0.0), 0.25);
  // Redshift: 1+z = u^t (1 - Omega L_z), u^t = 1/sqrt(1 - 1.5/r)
  float Lz = cross(p, k).y;  // photon angular momentum about disk axis (E = 1)
  float g = sqrt(1.0 - 1.5/r) / (1.0 - omega * Lz);
  float edge = smoothstep(DISK_IN, DISK_IN+0.6, r) * (1.0 - smoothstep(DISK_OUT*0.6, DISK_OUT, r));
  vec3 col = blackbody(T * g) * pow(g, 3.0) * streak * edge * 1.7 * pow(x, 1.2);
  float alpha = clamp(edge * (0.55 + 0.55*n1), 0.0, 1.0);
  return vec4(col * uDisk, alpha * min(uDisk, 1.0));
}


// ---- Probe: a small spacecraft-like body (bus + tilted dish + boom), shaded by a key light with a terminator, tidally stretched along the radial axis ----
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdCaps(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
// q: unit body coordinates (x along the radial axis, y/z transverse). part: 0 bus, 1 dish, 2 boom
float probeSDF(vec3 q, out float part){
  float bus = sdBox(q, vec3(0.34, 0.22, 0.22)) - 0.05;
  vec3 dn = normalize(vec3(-0.45, 0.89, 0.0));
  vec3 d = q - dn*0.34; float h = dot(d, dn); vec3 pp = d - h*dn; float rr = length(pp);
  h -= 0.16*(rr*rr)/0.64;                                   // shallow bowl
  vec2 dd = vec2(rr - 0.60, abs(h) - 0.028);                // thin rounded disc (exact 2D box distance in (radius, height); a stretched ellipsoid pseudo-distance underestimates in-plane and bleeds a halo)
  float dish = (min(max(dd.x, dd.y), 0.0) + length(max(dd, 0.0)) - 0.012) * 0.9;
  float boom = sdCaps(q, vec3(-0.25, -0.05, 0.0), vec3(-1.0, -0.28, 0.12), 0.03);
  float m = min(bus, min(dish, boom));
  part = (m == bus) ? 0.0 : ((m == dish) ? 1.0 : 2.0);
  return m;
}

vec3 accel(vec3 x, float h2){ float r2 = dot(x,x); return -1.5*h2*x / (r2*r2*sqrt(r2)); }

vec3 trace(vec3 ro, vec3 rd, out float shadow){
  vec3 x = ro, v = rd;
  float h2 = dot(cross(x,v), cross(x,v));
  vec3 col = vec3(0); float trans = 1.0; shadow = 0.0;
  for (int i=0; i<420; i++){
    float r = length(x);
    if (r < 1.0) { shadow = 1.0; return col; }
    if (r > 80.0 && dot(x,v) > 0.0) break;
    float dt = clamp(0.06*r*r/(1.0+r), 0.012, 2.5) ;
    // RK4
    vec3 k1v = accel(x,h2),               k1x = v;
    vec3 k2v = accel(x+0.5*dt*k1x,h2),    k2x = v+0.5*dt*k1v;
    vec3 k3v = accel(x+0.5*dt*k2x,h2),    k3x = v+0.5*dt*k2v;
    vec3 k4v = accel(x+dt*k3x,h2),        k4x = v+dt*k3v;
    vec3 nx = x + dt/6.0*(k1x+2.0*k2x+2.0*k3x+k4x);
    vec3 nv = v + dt/6.0*(k1v+2.0*k2v+2.0*k3v+k4v);
    float bFrac = 2.0, bA = 0.0; vec3 bC = vec3(0.0);   // shaded-body hit of this segment, composited in depth order against the disk crossing below
    if (uProbeI > 0.0) {
      // (1) small glow halo: closest approach of this ray segment to the probe; emission integrated analytically
      vec3 seg = nx - x; float sl = dot(seg, seg);
      float sp = dot(uProbe - x, seg) / max(sl, 1e-8);
      if (uProbeGlow > 0.0 && sp >= 0.0 && sp < 1.0) {
        vec3 dp = x + sp*seg - uProbe;
        vec3 ax = normalize(uProbe);
        float dr = dot(dp, ax); vec3 dtn = dp - dr*ax;
        float st = max(uProbeStretch, 1.0);
        float q = (dr*dr/(0.012*st*st) + dot(dtn,dtn)*st/0.012) / (uProbeSize*uProbeSize);
        col += trans * blackbody(uProbeT) * uProbeI * exp(-q) * 0.19 * pow(st, 0.35) * uProbeSize * uProbeGlow;
      }
      // (2) shaded body: sphere-traced inside the bounding sphere along this (bent) ray segment, opaque with a pixel-footprint edge
      if (uProbeBody > 0.0) {
        float Rb = 0.17*uProbeSize; float stb = max(uProbeStretch, 1.0);
        float Lr = pow(stb, 0.70), Lt = pow(stb, 0.28);
        float Rbnd = Rb*max(Lr, 1.0)*1.12;
        float sl1 = sqrt(sl); vec3 sd = seg / max(sl1, 1e-6); vec3 oc = x - uProbe;
        float bq = dot(oc, sd); float disc = bq*bq - (dot(oc, oc) - Rbnd*Rbnd);
        if (disc > 0.0 && sl1 > 1e-6) {
          float sq = sqrt(disc); float t0 = max(0.0, -bq - sq), t1 = min(sl1, -bq + sq);
          if (t1 > t0) {
            vec3 ea = normalize(uProbe); vec3 e1 = cross(ea, vec3(0.0, 1.0, 0.0)); e1 = (dot(e1, e1) < 1e-4) ? vec3(1.0, 0.0, 0.0) : normalize(e1); vec3 e2 = cross(ea, e1); { float cr = cos(0.7), sr = sin(0.7); vec3 t1 = cr*e1 + sr*e2; e2 = -sr*e1 + cr*e2; e1 = t1; }   // fixed body roll about the radial axis
            float pxw = length(x - uPos) * uTanHalf * 2.0 / uRes.y;   // world size of one pixel at the probe
            float t = t0, dmin = 1e9, tmin = t0; float part = 0.0; bool hit = false;
            float dqn = length(vec3(dot(sd, ea)/(Lr*Rb), dot(sd, e1)*Lt/Rb, dot(sd, e2)*Lt/Rb));
            float heps = max(0.0015*Rb, 0.5*pxw);   // hit tolerance: never finer than a third of a pixel (grazing rays on the stretched body would otherwise crawl and stipple)
            for (int j = 0; j < 120; j++) {
              vec3 pw = x + sd*t - uProbe;
              vec3 q = vec3(dot(pw, ea)/(Lr*Rb), dot(pw, e1)*Lt/Rb, dot(pw, e2)*Lt/Rb);
              float pt; float sq0 = probeSDF(q, pt); float dl = sq0 * Rb / Lt;
              if (dl < dmin) { dmin = dl; tmin = t; part = pt; }
              if (dl < heps) { hit = true; tmin = t; part = pt; dmin = 0.0; break; }
              t += max(sq0 * 0.9 / dqn, 0.25*heps);   // exact step along this ray: the ray is straight in body space too, so the unit-body SDF bounds it by 1/|dq|
              if (t > t1) break;
            }
            float alpha = hit ? 1.0 : clamp(1.0 - (dmin - heps)/max(pxw, 1e-5), 0.0, 1.0);
            if (alpha > 0.0) {
              vec3 pw = x + sd*tmin - uProbe;
              vec3 q = vec3(dot(pw, ea)/(Lr*Rb), dot(pw, e1)*Lt/Rb, dot(pw, e2)*Lt/Rb);
              float e = 0.01, pt;
              vec3 g = vec3(probeSDF(q + vec3(e,0,0), pt) - probeSDF(q - vec3(e,0,0), pt), probeSDF(q + vec3(0,e,0), pt) - probeSDF(q - vec3(0,e,0), pt), probeSDF(q + vec3(0,0,e), pt) - probeSDF(q - vec3(0,0,e), pt));
              vec3 n = normalize(ea*g.x/(Lr*Rb) + e1*g.y*Lt/Rb + e2*g.z*Lt/Rb);
              float ndl = dot(n, uProbeL);
              float lit = smoothstep(-0.06, 0.22, ndl) * max(ndl, 0.0) * 0.95;           // soft terminator
              vec3 vv = -sd; float spec = pow(max(dot(n, normalize(uProbeL + vv)), 0.0), 28.0) * smoothstep(0.0, 0.2, ndl);
              vec3 alb = part < 0.5 ? vec3(0.78, 0.60, 0.34) : (part < 1.5 ? vec3(0.80, 0.80, 0.78) : vec3(0.45, 0.45, 0.47));   // gold foil bus, pale dish, dark boom
              float rim = pow(1.0 - max(dot(n, vv), 0.0), 3.0) * 0.06;                      // faint sky/hole-glow rim so the night side keeps a silhouette
              vec3 tint = blackbody(uProbeT) / max(blackbody(6500.0), vec3(0.05));
              vec3 shade = (alb * uProbeLCol * lit + uProbeLCol * (spec*0.55 + rim) + alb * 0.02) * clamp(tint, 0.0, 3.0) * uProbeBody;
              bFrac = tmin / max(sl1, 1e-6); bA = alpha; bC = shade;
            }
          }
        }
      }
    }
    bool bodyDone = false;
    if (x.y*nx.y < 0.0) {
      float s = x.y/(x.y-nx.y);
      if (bA > 0.0 && bFrac < s) { col += trans * bA * bC; trans *= 1.0 - bA; bodyDone = true; if (trans < 0.02) return col; }   // body is nearer than the disk crossing
      vec3 hp = mix(x, nx, s);
      vec4 e = diskSample(hp, -normalize(v));
      col += trans * e.rgb * e.a;
      trans *= 1.0 - e.a;
      if (trans < 0.02) { return col; }
    }
    if (!bodyDone && bA > 0.0) { col += trans * bA * bC; trans *= 1.0 - bA; if (trans < 0.02) return col; }
    x = nx; v = nv;
  }
  return col + trans * sky(v);
}

// ---- Scene: giant star, core collapse, supernova (no lensing) ----
vec2 worley(vec3 p){   // cellular noise: F1, F2 distances
  vec3 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(float(x), float(y), float(z)); vec3 r = g + hash33(i + g) - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(vec2(d1, d2));
}
// Supernova remnant: filamentary shell, built on the projected disc so the threads stay crisp (the exploding sphere is seen face-on):
// radial fingers (angle-fast / radius-slow ridged noise), tangled threads (isotropic ridged noise at two scales), hot blue-white inside, patchy green-teal, orange-red outside.
vec3 remnant(vec3 pcn, float b){
  float S = max(uShell, 0.05); float x = b / S;
  if (x > 1.45) return vec3(0.0);
  vec3 dirN = pcn;
  float lobe = 0.25 + 1.3*smoothstep(0.25, 0.75, fbm(dirN*1.7 + vec3(4.0, x*0.8, 1.0)));                         // asymmetric lobes
  float wob = x + 0.07*(fbm(dirN*3.0 + vec3(2.0, 7.0, x)) - 0.5);                        // irregular shell radius
  float ring = exp(-pow((wob - 0.93)/0.13, 2.0));
  float fill = smoothstep(0.08, 0.8, wob) * (1.0 - smoothstep(0.93, 1.06, wob)) * 0.35;
  float edge = ring*1.0 + fill;
  float fa = 1.0 - abs(2.0*fbm(vec3(dirN*7.5) + vec3(x*0.9, 3.0, 8.0)) - 1.0); fa = pow(fa, 5.0);    // radial fingers
  vec3 P = dirN * x;
  float fb = 1.0 - abs(2.0*fbm(P*9.0 + vec3(1.0, 5.0, 2.0)) - 1.0); fb = pow(fb, 6.0);              // tangled threads
  float fc = 1.0 - abs(2.0*vnoise(P*24.0 + vec3(9.0, 1.0, 4.0)) - 1.0); fc = pow(fc, 8.0);          // fine threads
  float fd = 1.0 - abs(2.0*vnoise(P*52.0 + vec3(3.0, 6.0, 1.0)) - 1.0); fd = pow(fd, 10.0);
  float dens = edge * lobe * (1.2*fa + 1.6*fb + 1.4*fc*(0.35 + fb) + 1.1*fd*(0.4 + fa));
  float oiii = smoothstep(0.55, 0.8, fbm(dirN*4.0 + vec3(x*1.5, 11.0, 2.0)));
  vec3 hot = vec3(0.30, 0.52, 1.0), mid = vec3(0.50, 0.95, 0.80), cool = vec3(1.0, 0.34, 0.09);
  vec3 c = mix(hot, cool, smoothstep(0.35, 1.0, wob)); c = mix(c, mid, oiii*0.5*(1.0 - 0.4*smoothstep(0.5, 1.1, wob)));
  return c * dens * 0.62;
}
vec3 starScene(vec3 ro, vec3 rd){
  vec3 col = sky(rd) * 0.6 * (1.0 - uNoSky);
  float tc = -dot(ro, rd);
  vec3 pc = ro + rd*tc; float b = length(pc);
  vec3 pcn = pc / max(b, 1e-4);                         // unit vector in the plane normal to the ray: periodic in the polar angle, so no atan2 branch cut (round-1 halo seam)
  float R = uStarR * (1.0 + 0.030*(fbmLo(pcn*1.3 + 1.3) - 0.5));   // slightly irregular limb
  if (tc > 0.0 && b < R) {
    float th = sqrt(R*R - b*b);
    vec3 n = normalize(ro + rd*(tc - th));
    float mu = clamp(dot(n, -rd), 0.0, 1.0);
    float ca = cos(uTime*0.02), sa = sin(uTime*0.02);
    vec3 nn = vec3(ca*n.x + sa*n.z, n.y, -sa*n.x + ca*n.z);   // slow rotation: granules drift
    vec3 wp = nn + 0.30*(vec3(fbm(nn*2.7), fbm(nn*2.7 + 5.2), fbm(nn*2.7 + 9.7)) - 0.5);   // domain warp: organic, irregular cells
    vec2 wb = worley(wp*1.7);          // a few giant convection cells across the visible hemisphere
    vec2 wf = worley(wp*7.0 + 7.7);    // granules
    vec2 wg = worley(wp*22.0 + 3.1);   // fine granulation
    float cellb = 1.0 - smoothstep(0.0, 0.95, wb.x);
    float laneb = smoothstep(0.0, 0.35, wb.y - wb.x), lanef = smoothstep(0.0, 0.30, wf.y - wf.x), laneg = smoothstep(0.0, 0.30, wg.y - wg.x);
    float B = (0.46 + 0.42*cellb) * (0.80 + 0.20*laneb) * (0.82 + 0.18*lanef) * (0.88 + 0.12*laneg) * (0.90 + 0.20*fbm(nn*40.0));
    vec3 n0 = normalize(vec3(-0.50, 0.42, 0.76));       // one hot convective plume (Betelgeuse reference: a single bright patch)
    float hs = exp(-pow(acos(clamp(dot(nn, n0), -1.0, 1.0))/0.34, 2.0));
    B *= 1.0 + 1.7*hs;
    float ld = 0.20 + 0.80*pow(mu, 0.9);               // limb darkening
    float Tl = uStarT * (0.88 + 0.16*cellb) * (0.80 + 0.20*mu) + 650.0*hs*smoothstep(8000.0, 3000.0, uStarT);
    col = blackbody(Tl) * mix(vec3(0.95, 0.57, 0.31), vec3(1.0), smoothstep(3500.0, 9000.0, uStarT)) * B * ld * uStarI;   // cool supergiant: extra red/orange (molecular absorption); fades out as the collapse heats the star
  } else if (tc > 0.0) {
    float h = (b - R) / max(R, 0.05);
    // smooth, low-frequency extended atmosphere (<= 3 octaves, periodic coordinates), matched to the limb brightness
    float streamers = 0.85 + 0.30*(fbmLo(pcn*1.1 + vec3(h*1.2 - uTime*0.15)) - 0.45);
    col += blackbody(uStarT*0.9) * uStarI * (0.115*exp(-h*5.5) + 0.03*exp(-h*1.3)) * streamers;
  }
  if (uFlash > 0.0 || uShell > 0.0) {
    float kn = 0.30 + 1.1*uFlash;
    col += remnant(pcn, b) * kn;
    col += vec3(0.62, 0.74, 1.0) * uFlash * 2.6 * exp(-b*b/(0.03 + 0.05*uShell));                    // hot blue-white core
    col += vec3(0.28, 0.42, 1.0) * (0.012 + 0.05*uFlash) * exp(-b*b/(0.10*uShell*uShell + 0.02)) * (0.7 + 0.6*fbm(pcn*3.0 + 5.0));   // diffuse synchrotron-like blue haze inside the shell
  }
  return col;
}

// ---- Scene: barred spiral galaxy seen from above (illustrative) ----
vec3 galaxyScene(vec3 ro, vec3 rd){
  vec3 col = sky(rd) * 0.5;
  if (ro.y*rd.y >= 0.0) return col;
  vec3 p = ro + rd*(-ro.y/rd.y);
  float r = length(p.xz);
  float th = atan(p.z, p.x) + uTime*0.01;
  float spiral = th - log(r + 0.4) / tan(0.25);
  float arm = pow(0.5 + 0.5*cos(2.0*spiral), 4.0);
  float clump = fbm(vec3(p.xz*0.9, 2.0));
  float dens = exp(-r/4.2) * (0.18 + 1.4*arm*(0.5 + clump));
  float dust = smoothstep(0.5, 0.75, fbm(vec3(p.xz*1.7, 5.0))) * smoothstep(0.2, 0.7, arm) * smoothstep(0.6, 3.0, r);
  float bulge = exp(-r*r/1.6) * 2.6 + exp(-r*r/0.08) * 6.0;
  vec3 c = blackbody(mix(11000.0, 5200.0, exp(-r/3.0))) * dens * (1.0 - 0.75*dust);
  c += blackbody(4300.0) * bulge;
  // pink star-forming knots along the arms
  float knots = smoothstep(0.66, 0.8, fbm(vec3(p.xz*3.2, 1.0))) * arm * 1.2;
  c += vec3(1.0, 0.35, 0.55) * knots * exp(-r/6.0);
  // resolved stars
  vec2 cell = floor(p.xz*30.0); vec3 hh = hash33(vec3(cell, 3.0));
  vec2 sp = (cell + hh.xy)/30.0;
  float sd = length(p.xz - sp)*30.0;
  c += blackbody(mix(3500.0, 12000.0, hh.z)) * exp(-sd*sd*30.0) * step(0.7, hh.z) * 2.0 * exp(-r/8.0);
  float a = clamp(dens*2.0 + bulge, 0.0, 1.0);
  return col*(1.0 - a) + c * 0.62;
}

// Lorentz aberration: observer frame direction -> static frame direction.
vec3 aberrate(vec3 d, vec3 n, float beta, out float dop){
  float c1 = dot(d,n);
  vec3 perp = d - c1*n;
  float c0 = (c1 - beta)/(1.0 - beta*c1);
  float s0 = sqrt(max(0.0, 1.0 - c0*c0));
  float pl = length(perp);
  vec3 o = c0*n + (pl > 1e-6 ? perp/pl : vec3(0)) * s0;
  float gam = inversesqrt(1.0 - beta*beta);
  dop = 1.0/(gam*(1.0 - beta*c1));     // frequency factor for light seen along d
  return normalize(o);
}

vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }

void main(){
  vec2 ndc = ((gl_FragCoord.xy + uJitter) / uRes) * 2.0 - 1.0;
  ndc.x *= uRes.x/uRes.y;
  vec3 d = normalize(uFwd + uTanHalf*(ndc.x*uRight + ndc.y*uUp));
  vec3 col;
  float r = length(uPos);
  vec3 nIn = -uPos / max(r, 1e-5);
  if (uMode == 1) {
    col = starScene(uPos, d);
  } else if (uMode == 2) {
    col = galaxyScene(uPos, d);
  } else {
    vec3 colO = vec3(0), colI = vec3(0);
    if (uMix < 1.0) {
      float dop;
      // Rays leave the camera along d; the infall boost is along nIn.
      vec3 ds = aberrate(d, nIn, uBeta, dop);
      vec3 ro = uPos * max(1.0, 1.035/r);
      float shadow;
      colO = trace(ro, ds, shadow);
      // Doppler + gravitational blueshift shift brightness modestly (kept bounded for display).
      float g = clamp(dop / sqrt(max(1.0 - 1.0/max(r,1.04), 0.05)), 0.3, 3.0);
      colO *= pow(g, 1.5);
      colO = mix(colO, colO*vec3(1.0,0.92,0.85), clamp(1.0-g,0.0,1.0)) ;
    }
    if (uMix > 0.0) {
      // Inside the horizon (illustrative): the outside universe is squeezed into a
      // shrinking, reddening window behind the infalling observer. The window starts wider than the
      // whole sphere (W > pi) so the outside is visible from the first interior frame.
      vec3 nOut = -nIn;
      float W = uWin;
      float a = acos(clamp(dot(d, nOut), -1.0, 1.0));
      // angular size of one pixel at this ray (rectilinear), used to keep the ring sharp but resolution-stable
      float pixA = 2.0*uTanHalf/uRes.y / (1.0 + uTanHalf*uTanHalf*dot(ndc, ndc));
      vec3 nTan1 = normalize(cross(nOut, vec3(0.0,1.0,0.0))); vec3 nTan2 = cross(nOut, nTan1);
      vec3 perp = normalize(d - dot(d,nOut)*nOut + 1e-6);
      float phi = atan(dot(perp, nTan2), dot(perp, nTan1));
      if (a < W) {
        float q = a / max(W, 1e-3);
        float a2 = q * 2.6;
        vec3 sd = normalize(cos(a2)*nOut + sin(a2)*perp);
        vec3 s = sky(sd) * 2.0;
        float red = uInside;
        s *= mix(vec3(1.0), vec3(1.25, 0.55, 0.3), red) * (1.0 - 0.75*red);
        colI = s;
      }
      // Remnant of the disk: a thin, sharp ring (energy-conserving: widening to the pixel footprint keeps the integrated brightness),
      // hotter and whiter on its inner edge, with azimuthal streaks (frozen pattern, slow drift) and a Doppler-like bright side.
      {
        float sig0 = 0.0035 + 0.006*uRing;
        float sig = sqrt(sig0*sig0 + 0.45*pixA*pixA);
        float dd = a - uRing;
        float core = exp(-dd*dd/(sig*sig)) * (sig0/sig);
        float inner = dd < 0.0 ? exp(dd/(6.0*sig0 + 0.02*uRing)) * 0.35 : 0.0;
        float streak = 0.55 + 0.9*fbm(vec3(cos(phi)*2.2, sin(phi)*2.2, uRing*5.0 + uTime*0.05));
        float dop = 0.65 + 0.35*cos(phi - 0.6);
        vec3 hot = blackbody(7200.0 - 3200.0*uInside);
        colI += hot * (core*2.4 + inner) * streak * dop * smoothstep(0.0, 0.05, uRing) ;
        // final collapse: the shrinking window concentrates into a hot point (keeps the end of the fall readable as the ring becomes tiny)
        float coll = smoothstep(0.10, 0.0, uRing);
        colI += hot * coll * 4.5 * exp(-(a*a)/pow(0.7*uRing + 0.004, 2.0));
        // second, fainter image of the disk just outside (higher-order lensed image)
        float dd2 = a - uRing*1.07;
        colI += hot * exp(-dd2*dd2/(sig*sig*2.2)) * (sig0/sig) * 0.35 * streak * dop;
      }
      colI += vec3(1.0,0.55,0.3) * exp(-pow((a - W)*40.0, 2.0)) * (1.0 - uInside) * 0.05;   // faint edge of the window (was a wide orange band)
    }
    col = mix(colO, colI, uMix);
  }
  fragColor = vec4(col * uExposure, 1.0);
}`;

// Bright-pass + downsample
export const downFrag = /* glsl */`
precision highp float; in vec2 vUv; out vec4 fragColor;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uThresh;
void main(){
  vec3 c = vec3(0);
  c += texture(uTex, vUv + uTexel*vec2(-1,-1)).rgb; c += texture(uTex, vUv + uTexel*vec2(1,-1)).rgb;
  c += texture(uTex, vUv + uTexel*vec2(-1, 1)).rgb; c += texture(uTex, vUv + uTexel*vec2(1, 1)).rgb;
  c *= 0.25;
  float l = max(max(c.r,c.g),c.b);
  c *= max(l - uThresh, 0.0) / max(l, 1e-4);
  fragColor = vec4(c, 1.0);
}`;

export const blurFrag = /* glsl */`
precision highp float; in vec2 vUv; out vec4 fragColor;
uniform sampler2D uTex; uniform vec2 uDir;
void main(){
  float w[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
  vec3 c = texture(uTex, vUv).rgb * w[0];
  for(int i=1;i<5;i++){ c += texture(uTex, vUv + uDir*float(i)).rgb*w[i]; c += texture(uTex, vUv - uDir*float(i)).rgb*w[i]; }
  fragColor = vec4(c, 1.0);
}`;

export const compFrag = /* glsl */`
precision highp float; in vec2 vUv; out vec4 fragColor;
uniform sampler2D uScene, uB1, uB2, uB3; uniform float uBloom, uFade, uGrain, uTime;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 c = texture(uScene, vUv).rgb;
  vec3 b = texture(uB1, vUv).rgb*0.5 + texture(uB2, vUv).rgb*0.8 + texture(uB3, vUv).rgb*1.2;
  c += b * uBloom;
  vec2 q = vUv - 0.5; c *= 1.0 - 0.35*dot(q,q)*2.0;
  c = aces(c);
  c = pow(c, vec3(1.0/2.2));
  c += (h(gl_FragCoord.xy + fract(uTime)*91.0) - 0.5) * uGrain;
  fragColor = vec4(c * uFade, 1.0);
}`;

// Shutter accumulation: adds one trace sub-sample, weighted 1/K, into the HDR accumulation target.
export const addFrag = /* glsl */`
precision highp float; in vec2 vUv; out vec4 fragColor;
uniform sampler2D uTex; uniform float uW;
void main(){ fragColor = vec4(texture(uTex, vUv).rgb * uW, 1.0); }`;
