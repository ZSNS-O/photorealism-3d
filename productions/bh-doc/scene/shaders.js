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
uniform float uProbeSize;        // probe glow size multiplier (1 = nominal)
uniform int uMode;               // 0 black hole, 1 star / collapse / supernova, 2 galaxy
uniform float uDisk;             // accretion disk brightness multiplier (0 = no disk)
uniform float uStarR, uStarT, uStarI, uFlash, uShell;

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
    if (uProbeI > 0.0) {
      // closest approach of this ray segment to the probe; emission integrated analytically
      vec3 seg = nx - x; float sl = dot(seg, seg);
      float sp = dot(uProbe - x, seg) / max(sl, 1e-8);
      if (sp >= 0.0 && sp < 1.0) {
        vec3 dp = x + sp*seg - uProbe;
        vec3 ax = normalize(uProbe);
        float dr = dot(dp, ax); vec3 dtn = dp - dr*ax;
        float st = max(uProbeStretch, 1.0);
        float q = (dr*dr/(0.012*st*st) + dot(dtn,dtn)*st/0.012) / (uProbeSize*uProbeSize);
        col += trans * blackbody(uProbeT) * uProbeI * exp(-q) * 0.19 * pow(st, 0.35) * uProbeSize;
      }
    }
    if (x.y*nx.y < 0.0) {
      float s = x.y/(x.y-nx.y);
      vec3 hp = mix(x, nx, s);
      vec4 e = diskSample(hp, -normalize(v));
      col += trans * e.rgb * e.a;
      trans *= 1.0 - e.a;
      if (trans < 0.02) { return col; }
    }
    x = nx; v = nv;
  }
  return col + trans * sky(v);
}

// ---- Scene: giant star, core collapse, supernova (no lensing) ----
vec3 starScene(vec3 ro, vec3 rd){
  vec3 col = sky(rd) * 0.6;
  float tc = -dot(ro, rd);
  vec3 pc = ro + rd*tc; float b = length(pc);
  float R = uStarR;
  if (tc > 0.0 && b < R) {
    float th = sqrt(R*R - b*b);
    vec3 n = normalize(ro + rd*(tc - th));
    float mu = clamp(dot(n, -rd), 0.0, 1.0);
    float gran = fbm(n*22.0/max(R,0.2) + vec3(uTime*0.25));
    float spots = smoothstep(0.62, 0.72, fbm(n*4.0 + 3.0));
    vec3 surf = blackbody(uStarT) * (0.30 + 0.70*pow(mu, 0.6)) * (0.55 + 0.9*gran) * (1.0 - 0.6*spots);
    col = surf * uStarI;
  } else if (tc > 0.0) {
    float h = (b - R) / max(R, 0.05);
    float ang = atan(pc.y, pc.x);
    float streamers = 0.6 + 0.8*fbm(vec3(ang*3.0, h*2.0 - uTime*0.2, 1.0));
    col += blackbody(uStarT*0.9) * uStarI * 0.5 * exp(-h*5.0) * streamers;
  }
  if (uFlash > 0.0) {
    float shell = exp(-pow((b - uShell)/(0.06 + 0.07*uShell), 2.0));
    float fil = 0.45 + 0.9*fbm(rd*9.0 + vec3(uShell*0.3));
    col += (blackbody(9000.0)*0.6 + vec3(0.9,0.35,0.6)*0.5) * shell * fil * uFlash * 2.5;
    col += vec3(1.0,0.92,0.85) * uFlash * 6.0 * exp(-b*b/(0.15 + 0.4*uShell));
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
