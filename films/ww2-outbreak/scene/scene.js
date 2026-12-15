// Film timeline: picks the scene for time t, drives overlays, and exposes renderFrame(t) for deterministic capture.
import * as THREE from 'three';
import { clamp, win } from './util.js';
import { buildMap } from './map.js';
import { buildGleiwitz, buildWesterplatte, buildRadio } from './vignettes.js';

export const DURATION = 122;
const q = new URLSearchParams(location.search);
const RENDER = q.has('render');
const W = +(q.get('width') || 0), Hh = +(q.get('height') || 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: RENDER });
renderer.setPixelRatio(RENDER ? 1 : Math.min(2, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);

const data = await (await fetch(new URL('../data/europe-1938.json', import.meta.url))).json();
const SCENES = { map: buildMap(data), gleiwitz: buildGleiwitz(), wester: buildWesterplatte(), radio: buildRadio() };
const EXPOSURE = { map: 1.0, gleiwitz: 1.15, wester: 0.95, radio: 1.1 };
const SHOTS = [
  ['map', 0, 50.4], ['gleiwitz', 50.4, 66.0], ['wester', 66.0, 78.2], ['map', 78.2, 88.6], ['radio', 88.6, 100.6], ['map', 100.6, DURATION],
];
const OVER = [ // [id, in, out]
  ['titlecard', 0.4, 9.6], ['c-munich', 11.0, 22.4], ['q-peace', 23.0, 27.0], ['c-march', 27.8, 37.2], ['c-pact', 38.4, 50.0],
  ['c-gleiwitz', 51.4, 65.6], ['c-dawn', 66.8, 77.8], ['c-invasion', 78.8, 83.6], ['q-reich', 83.6, 88.2], ['c-london', 89.2, 100.2], ['q-war', 92.4, 100.2],
  ['c-east', 101.2, 113.2], ['legend', 79.0, 88.3], ['legend', 101.0, 113.2], ['credits', 117.6, DURATION],
];
const endTitle = document.createElement('div');
endTitle.className = 'quote'; endTitle.style.bottom = '45%'; endTitle.style.fontStyle = 'normal'; endTitle.style.fontSize = '3.2vw';
endTitle.innerHTML = 'The Second World War had begun.<small>Poland was divided between Germany and the Soviet Union</small>';
document.getElementById('overlay').appendChild(endTitle); OVER.push([endTitle, 114.2, 121.0]);
const fade = document.createElement('div'); fade.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0';
document.getElementById('overlay').appendChild(fade);
const subs = document.createElement('div');
subs.style.cssText = 'position:absolute;left:10%;right:10%;bottom:4.5%;text-align:center;font:1.35vw/1.35 DejaVu Sans,Arial,sans-serif;color:#f4efe6;text-shadow:0 0 6px #000,0 0 3px #000';
document.getElementById('overlay').appendChild(subs);
let cues = [];
try { cues = await (await fetch(new URL('../audio/narration-timing.json', import.meta.url))).json(); } catch (e) { /* captions optional */ }
const showSubs = q.has('captions') || !RENDER;

function resize() {
  const w = W || innerWidth, h = Hh || innerHeight;
  renderer.setSize(w, h, !RENDER);
  for (const s of Object.values(SCENES)) { s.camera.aspect = w / h; s.camera.updateProjectionMatrix(); }
}
resize(); addEventListener('resize', resize);

function frame(t) {
  t = clamp(t, 0, DURATION - 1e-3);
  const [id, a, b] = SHOTS.find(([, a0, b0]) => t >= a0 && t < b0) || SHOTS[SHOTS.length - 1];
  const S = SCENES[id];
  S.update(t);
  renderer.toneMappingExposure = EXPOSURE[id];
  renderer.render(S.scene, S.camera);
  // dip to black across scene changes and at the head/tail
  const edge = Math.min(t - a, b - t);
  let f = clamp(1 - edge / 0.45);
  if (a === 0) f = Math.max(clamp(1 - t / 1.2), clamp(1 - (b - t) / 0.45));
  if (b === DURATION) f = Math.max(clamp(1 - (t - a) / 0.45), clamp((t - (DURATION - 1.6)) / 1.4));
  fade.style.opacity = f.toFixed(3);
  for (const [el, i0, i1] of OVER) { const e = typeof el === 'string' ? document.getElementById(el) : el; const o = win(t, i0, i1, 0.6); e.style.opacity = o.toFixed(3);
    if (e.classList.contains('card')) e.style.transform = `translateY(${((1 - o) * 0.6).toFixed(3)}vw)`; }
  const cue = cues.find((c) => t >= c.start && t < c.end + 0.25);
  subs.textContent = showSubs && cue ? cue.text : '';
  return { t, shot: id, webgl2: renderer.capabilities.isWebGL2 };
}

window.renderFrame = frame;
window.DURATION = DURATION;
window.sceneReady = true;

if (!RENDER) {
  const play = document.getElementById('play'), bar = document.getElementById('bar');
  const audio = new Audio(new URL('../audio/mix.mp3', import.meta.url).href);
  let t0 = null, usingAudio = false;
  play.style.display = 'flex'; frame(0);
  play.onclick = async () => {
    play.style.display = 'none'; bar.style.display = 'block';
    try { audio.currentTime = 0; await audio.play(); usingAudio = true; } catch (e) { usingAudio = false; }
    t0 = performance.now();
  };
  addEventListener('keydown', (e) => { if (e.key === 'c') subs.hidden = !subs.hidden; });
  const loop = () => {
    if (t0 !== null) {
      const t = usingAudio ? audio.currentTime : (performance.now() - t0) / 1000;
      frame(t); bar.style.width = `${(t / DURATION) * 100}%`;
      if (t >= DURATION - 0.05 || (usingAudio && audio.ended)) { t0 = null; play.textContent = '↻ REPLAY'; play.style.display = 'flex'; }
    }
    requestAnimationFrame(loop);
  };
  if (q.has('t')) frame(+q.get('t'));
  loop();
}
