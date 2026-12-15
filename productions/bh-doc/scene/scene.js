import * as THREE from 'three';
import { vert, traceFrag, downFrag, blurFrag, compFrag, addFrag } from './shaders.js';
import { cross, norm, windowHalf, ringAngle } from './camera.js';
import { SPIN, frameAt, FPS, TOTAL, LEDGER, SHOT_RANGE, T_CROSS, T_SING } from './doc.js';
import { initOverlay, updateOverlay } from './overlay.js';
import { ringVisibility, screenOf } from './measure.js';

const q = new URLSearchParams(location.search);
const W = +q.get('width') || 480, H = +q.get('height') || 270;
const SS = +q.get('ss') || 1; // supersample factor for the trace pass
const NOGFX = q.get('nogfx') === '1'; // measurement aid only: no overlay graphics (isolates the rendered image)
const NOGLOW = q.get('noglow') === '1'; // measurement aid only: probe glow halo off, so the shaded body alone can be measured
const NOSKY = q.get('nosky') === '1'; // measurement aid only: no background sky in S02-S04 (isolates the star halo for the halo sweep)
const NOSTAR = q.get('nostar') === '1'; // measurement aid only: renders S02-S04 without the star/remnant so the sky background can be subtracted (halo sweep)
const NOPROBE = q.get('noprobe') === '1'; // measurement aid only: renders the frame without the probe so its contribution can be isolated by subtraction

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // composite shader applies the single display transform
renderer.toneMapping = THREE.NoToneMapping;
const gl = renderer.getContext();
const webgl2 = gl instanceof WebGL2RenderingContext;
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
window.glInfo = { webgl2, version: gl.getParameter(gl.VERSION), renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), three: THREE.REVISION };

const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
const sceneRT = rt(Math.round(W * SS), Math.round(H * SS));   // one shutter sub-sample of the trace pass
const accRT = rt(Math.round(W * SS), Math.round(H * SS));     // shutter accumulation (linear HDR, averaged before bloom and tone mapping)
const levels = [4, 8, 16].map((d) => ({ a: rt(Math.round(W / d), Math.round(H / d)), b: rt(Math.round(W / d), Math.round(H / d)) }));

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const scene = new THREE.Scene(); scene.add(quad);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const mat = (frag, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });

const traceU = {
  uRes: { value: new THREE.Vector2(sceneRT.width, sceneRT.height) }, uPos: { value: new THREE.Vector3() },
  uFwd: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
  uTanHalf: { value: 0.5 }, uBeta: { value: 0 }, uTime: { value: 0 }, uInside: { value: 0 }, uMix: { value: 0 }, uExposure: { value: 1 }, uSkyGain: { value: 1 }, uSpin: { value: 14 }, uWin: { value: 3.3 }, uRing: { value: 2.84 },
  uJitter: { value: new THREE.Vector2() },
  uProbe: { value: new THREE.Vector3() }, uProbeI: { value: 0 }, uProbeT: { value: 6000 }, uProbeStretch: { value: 1 }, uProbeSize: { value: 1 }, uProbeBody: { value: 0 }, uProbeGlow: { value: 1 }, uProbeL: { value: new THREE.Vector3(0, 1, 0) }, uProbeLCol: { value: new THREE.Vector3(1, 1, 1) },
  uMode: { value: 0 }, uDisk: { value: 1 }, uStarR: { value: 1 }, uStarT: { value: 4000 }, uStarI: { value: 1 }, uFlash: { value: 0 }, uShell: { value: 0 }, uNoSky: { value: NOSKY ? 1 : 0 },
};
const traceM = mat(traceFrag, traceU);
const downM = mat(downFrag, { uTex: { value: null }, uTexel: { value: new THREE.Vector2() }, uThresh: { value: 0.8 } });
const blurM = mat(blurFrag, { uTex: { value: null }, uDir: { value: new THREE.Vector2() } });
const addM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: addFrag, uniforms: { uTex: { value: sceneRT.texture }, uW: { value: 1 } },
  depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
const compM = mat(compFrag, { uScene: { value: accRT.texture }, uB1: { value: levels[0].a.texture }, uB2: { value: levels[1].a.texture },
  uB3: { value: levels[2].a.texture }, uBloom: { value: 0.16 }, uFade: { value: 1 }, uGrain: { value: 0.012 }, uTime: { value: 0 } });

function pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); }

function setTrace(c) {
  const f = norm(c.fwd);
  let right = norm(cross(f, c.up || [0, 1, 0]));
  let up = cross(right, f);
  const cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  const r2 = right.map((x, i) => x * cr + up[i] * sr), u2 = up.map((x, i) => x * cr - right[i] * sr);
  traceU.uPos.value.set(...c.pos); traceU.uFwd.value.set(...f); traceU.uRight.value.set(...r2); traceU.uUp.value.set(...u2);
  traceU.uTanHalf.value = Math.tan((c.fov * Math.PI / 180) / 2);
  traceU.uBeta.value = c.beta;
  if (c.probe && !NOPROBE) { traceU.uProbe.value.set(...c.probe.pos); traceU.uProbeI.value = c.probe.intensity; traceU.uProbeT.value = c.probe.temp; traceU.uProbeStretch.value = c.probe.stretch || 1; traceU.uProbeSize.value = c.probe.size || 1; traceU.uProbeBody.value = c.probe.body ?? 0; traceU.uProbeGlow.value = NOGLOW ? 0 : (c.probe.glow ?? 1); if (c.probe.light) traceU.uProbeL.value.set(...c.probe.light); if (c.probe.lightCol) traceU.uProbeLCol.value.set(...c.probe.lightCol); } else traceU.uProbeI.value = 0;
  traceU.uMode.value = c.mode; traceU.uDisk.value = c.disk;
  if (c.star) { traceU.uStarR.value = c.star.R; traceU.uStarT.value = c.star.T; traceU.uStarI.value = NOSTAR ? 0 : c.star.I; }
  traceU.uFlash.value = NOSTAR ? 0 : c.flash; traceU.uShell.value = NOSTAR ? 0 : c.shell;
  traceU.uTime.value = c.frame / FPS;
  traceU.uInside.value = c.inside || 0;
  traceU.uMix.value = c.mix || 0;
  const n = Math.max(0, (c.frame / FPS - T_CROSS) * FPS), p = Math.min(1, Math.max(0, (c.frame / FPS - T_CROSS) / (T_SING - T_CROSS)));
  traceU.uRing.value = ringAngle(n, p); traceU.uWin.value = windowHalf(n, p);
  traceU.uExposure.value = c.exposure ?? 1.0;
  traceU.uSkyGain.value = c.skyGain ?? 1.0;
  traceU.uSpin.value = SPIN;
  return f;
}

// renderFrame takes an integer frame index (0..TOTAL-1); time is frame / fps. Fully deterministic per frame.
// Shutter: shots with fast motion (disk rotation, whip-turn) average K trace sub-samples spread over a 180-degree shutter
// (linear HDR, before bloom and the single display transform). K comes from the shot (doc.js); K = 1 is a single trace.
window.renderFrame = (frame) => {
  if (!Number.isInteger(frame) || frame < 0 || frame >= TOTAL) throw new Error('frame out of range: ' + frame);
  const t = frame / FPS;
  const c = frameAt(frame);
  renderer.autoClear = false;
  const K = c.shutter || 1;
  let f;
  if (K === 1) { f = setTrace(c); pass(traceM, accRT); }
  else {
    const [s0, s1] = SHOT_RANGE(frame);
    renderer.setRenderTarget(accRT); renderer.clear();
    addM.uniforms.uW.value = 1 / K;
    for (let k = 0; k < K; k++) {
      const fk = Math.min(s1 - 1e-4, Math.max(s0, frame + ((k + 0.5) / K - 0.5) * 0.5));   // 180-degree shutter centred on the frame time, kept inside the shot
      setTrace(frameAt(fk));
      pass(traceM, sceneRT); pass(addM, accRT);
    }
    f = setTrace(c);
  }
  let r2 = traceU.uRight.value.toArray(), u2 = traceU.uUp.value.toArray();
  let src = accRT;
  levels.forEach((lv, i) => {
    downM.uniforms.uTex.value = src.texture; downM.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
    downM.uniforms.uThresh.value = i === 0 ? 0.7 : 0.0;
    pass(downM, lv.a);
    for (let k = 0; k < 2; k++) {
      blurM.uniforms.uTex.value = lv.a.texture; blurM.uniforms.uDir.value.set(1.6 / lv.a.width, 0); pass(blurM, lv.b);
      blurM.uniforms.uTex.value = lv.b.texture; blurM.uniforms.uDir.value.set(0, 1.6 / lv.a.height); pass(blurM, lv.a);
    }
    src = lv.a;
  });
  compM.uniforms.uFade.value = c.fade; compM.uniforms.uBloom.value = c.bloom ?? 0.16;
  const gfx = updateOverlay(NOGFX ? {} : c.overlay, { pos: c.pos, f, r: r2, u: u2, tan: traceU.uTanHalf.value }, W, H);
  compM.uniforms.uTime.value = t;
  pass(compM, null);
  gl.finish();
  const rv = traceU.uMix.value > 0.5 ? ringVisibility(c.pos, f, r2, u2, traceU.uTanHalf.value, W / H, traceU.uRing.value) : null;   // measurement aid only
  return { frame, t, shot: c.id, chapter: c.chapter, r: c.r, beta: traceU.uBeta.value, inside: traceU.uInside.value, fov: c.fov, webgl2, hudText: [...document.querySelectorAll('#ov .hud .v')].map((e) => e.textContent), probeScreen: c.probe ? screenOf(c.probe.pos, c.pos, f, r2, u2, traceU.uTanHalf.value, W / H) : null, ring: rv && { angle: traceU.uRing.value, vis: +rv.vis.toFixed(4), axisInCap: rv.axisInCap }, starScreen: (c.mode === 1 && c.star) ? (() => { const d = Math.hypot(...c.pos), R = c.star.R; return { xy: screenOf([0, 0, 0], c.pos, f, r2, u2, traceU.uTanHalf.value, W / H), R_px: +(R / Math.sqrt(Math.max(d * d - R * R, 1e-6)) / traceU.uTanHalf.value * H / 2).toFixed(2) }; })() : null, shutter: c.shutter || 1, exposure: c.exposure ?? 1, gfx };
};
initOverlay(W, H);
window.ledgerShots = LEDGER.shots.length;
window.sceneReady = true;
