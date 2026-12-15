import * as THREE from 'three';
import { vert, traceFrag, downFrag, blurFrag, compFrag } from './shaders.js';
import { cross, norm } from './camera.js';
import { frameAt, FPS, TOTAL, LEDGER } from './doc.js';
import { initOverlay, updateOverlay } from './overlay.js';

const q = new URLSearchParams(location.search);
const W = +q.get('width') || 480, H = +q.get('height') || 270;
const SS = +q.get('ss') || 1; // supersample factor for the trace pass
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
const sceneRT = rt(Math.round(W * SS), Math.round(H * SS));
const levels = [4, 8, 16].map((d) => ({ a: rt(Math.round(W / d), Math.round(H / d)), b: rt(Math.round(W / d), Math.round(H / d)) }));

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const scene = new THREE.Scene(); scene.add(quad);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const mat = (frag, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });

const traceU = {
  uRes: { value: new THREE.Vector2(sceneRT.width, sceneRT.height) }, uPos: { value: new THREE.Vector3() },
  uFwd: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
  uTanHalf: { value: 0.5 }, uBeta: { value: 0 }, uTime: { value: 0 }, uInside: { value: 0 }, uMix: { value: 0 }, uExposure: { value: 1 },
  uJitter: { value: new THREE.Vector2() },
  uProbe: { value: new THREE.Vector3() }, uProbeI: { value: 0 }, uProbeT: { value: 6000 }, uProbeStretch: { value: 1 },
  uMode: { value: 0 }, uDisk: { value: 1 }, uStarR: { value: 1 }, uStarT: { value: 4000 }, uStarI: { value: 1 }, uFlash: { value: 0 }, uShell: { value: 0 },
};
const traceM = mat(traceFrag, traceU);
const downM = mat(downFrag, { uTex: { value: null }, uTexel: { value: new THREE.Vector2() }, uThresh: { value: 0.8 } });
const blurM = mat(blurFrag, { uTex: { value: null }, uDir: { value: new THREE.Vector2() } });
const compM = mat(compFrag, { uScene: { value: sceneRT.texture }, uB1: { value: levels[0].a.texture }, uB2: { value: levels[1].a.texture },
  uB3: { value: levels[2].a.texture }, uBloom: { value: 0.16 }, uFade: { value: 1 }, uGrain: { value: 0.012 }, uTime: { value: 0 } });

function pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); }

// renderFrame takes an integer frame index (0..TOTAL-1); time is frame / fps. Fully deterministic per frame.
window.renderFrame = (frame) => {
  if (!Number.isInteger(frame) || frame < 0 || frame >= TOTAL) throw new Error('frame out of range: ' + frame);
  const t = frame / FPS;
  const c = frameAt(frame);
  const f = norm(c.fwd);
  let right = norm(cross(f, c.up || [0, 1, 0]));
  let up = cross(right, f);
  const cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  const r2 = right.map((x, i) => x * cr + up[i] * sr), u2 = up.map((x, i) => x * cr - right[i] * sr);
  traceU.uPos.value.set(...c.pos); traceU.uFwd.value.set(...f); traceU.uRight.value.set(...r2); traceU.uUp.value.set(...u2);
  traceU.uTanHalf.value = Math.tan((c.fov * Math.PI / 180) / 2);
  traceU.uBeta.value = c.beta;
  if (c.probe && !NOPROBE) { traceU.uProbe.value.set(...c.probe.pos); traceU.uProbeI.value = c.probe.intensity; traceU.uProbeT.value = c.probe.temp; traceU.uProbeStretch.value = c.probe.stretch || 1; } else traceU.uProbeI.value = 0;
  traceU.uMode.value = c.mode; traceU.uDisk.value = c.disk;
  if (c.star) { traceU.uStarR.value = c.star.R; traceU.uStarT.value = c.star.T; traceU.uStarI.value = c.star.I; }
  traceU.uFlash.value = c.flash; traceU.uShell.value = c.shell;
  traceU.uTime.value = t;
  traceU.uInside.value = c.inside || 0;
  traceU.uMix.value = c.mix || 0;
  traceU.uExposure.value = 1.0;
  pass(traceM, sceneRT);
  let src = sceneRT;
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
  compM.uniforms.uFade.value = c.fade;
  const gfx = updateOverlay(c.overlay, { pos: c.pos, f, r: r2, u: u2, tan: traceU.uTanHalf.value }, W, H);
  compM.uniforms.uTime.value = t;
  pass(compM, null);
  gl.finish();
  return { frame, t, shot: c.id, chapter: c.chapter, r: c.r, beta: traceU.uBeta.value, inside: traceU.uInside.value, fov: c.fov, webgl2, gfx };
};
initOverlay(W, H);
window.ledgerShots = LEDGER.shots.length;
window.sceneReady = true;
