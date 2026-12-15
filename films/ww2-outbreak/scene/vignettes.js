// Three 3D vignettes: Gleiwitz radio tower at night, Westerplatte at dawn, a 1930s wireless set in London.
import * as THREE from 'three';
import { clamp, smooth, ease, lerp, rng, noiseCanvas, tex, beamMatrix } from './util.js';

function skyDome(top, mid, horizon, sunDir, sunColor, sunSize) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, hor: { value: new THREE.Color(horizon) },
      sun: { value: sunDir.clone().normalize() }, sunC: { value: new THREE.Color(sunColor) }, sunS: { value: sunSize } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, hor, sun, sunC; uniform float sunS; varying vec3 vD;
      void main(){ float h = vD.y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.75, h));
        float s = max(dot(normalize(vD), sun), 0.); c += sunC * (pow(s, 6.) * 0.35 + pow(s, 300.) * sunS);
        gl_FragColor = vec4(c, 1.); }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), mat);
}

// ---------- Gleiwitz: wooden lattice transmitter tower and station building, night of 31 Aug 1939 ----------
export function buildGleiwitz() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#101a30', 0.0032);
  scene.add(skyDome('#02040b', '#0a1328', '#1c2436', new THREE.Vector3(-0.6, 0.35, -0.7), '#9fb4ff', 0.0));
  // stars
  const r = rng(3), sp = [];
  for (let i = 0; i < 1500; i++) { const th = r() * Math.PI * 2, ph = Math.acos(0.15 + 0.85 * r()); sp.push(Math.sin(ph) * Math.cos(th) * 3000, Math.cos(ph) * 3000, Math.sin(ph) * Math.sin(th) * 3000); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#cfd8ff', size: 1.6, sizeAttenuation: false, fog: false })));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.MeshBasicMaterial({ color: '#e8ecff', fog: false }));
  moon.position.set(-1500, 900, -1800); scene.add(moon);

  const grass = tex(noiseCanvas(512, 512, 21, (u, v, f) => { const n = f(u * 30, v * 30), m = f(u * 4, v * 4); return [30 + 30 * n * m, 42 + 34 * n, 22 + 14 * n]; }), true, 30);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // tower: square lattice of larch timber, tapering (approximate proportions)
  const woodC = tex(noiseCanvas(128, 512, 4, (u, v, f) => { const n = f(u * 4, v * 60); return [120 + 50 * n, 86 + 36 * n, 52 + 20 * n]; }), true, 1);
  const beamGeo = new THREE.BoxGeometry(1, 1, 1);
  const mats = [];
  const Htw = 111, levels = 28; // ~111-112 m larch tower (en.wikipedia.org/wiki/Gliwice_Radio_Tower)
  const half = (y) => lerp(6.2, 1.1, Math.pow(y / Htw, 0.85));
  const corner = (y, i) => { const h = half(y); const s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i]; return new THREE.Vector3(s[0] * h, y, s[1] * h); };
  for (let l = 0; l < levels; l++) {
    const y0 = (l / levels) * Htw, y1 = ((l + 1) / levels) * Htw;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      mats.push(beamMatrix(corner(y0, i), corner(y1, i), 0.55));
      mats.push(beamMatrix(corner(y1, i), corner(y1, j), 0.3));
      mats.push(beamMatrix(corner(y0, i), corner(y1, j), 0.22));
      mats.push(beamMatrix(corner(y0, j), corner(y1, i), 0.22));
    }
  }
  const tower = new THREE.InstancedMesh(beamGeo, new THREE.MeshStandardMaterial({ map: woodC, roughness: 0.85 }), mats.length);
  mats.forEach((m, i) => tower.setMatrixAt(i, m)); tower.castShadow = true; tower.receiveShadow = true; scene.add(tower);
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3020' })); red.position.y = Htw + 0.6; scene.add(red);

  // station building (two storeys, hipped roof) with lit windows
  const bld = new THREE.Group(); bld.position.set(34, 0, 22); bld.rotation.y = -0.5; scene.add(bld);
  const plaster = tex(noiseCanvas(256, 256, 8, (u, v, f) => { const n = f(u * 20, v * 20); return [150 + 30 * n, 140 + 28 * n, 122 + 24 * n]; }), true, 2);
  const body = new THREE.Mesh(new THREE.BoxGeometry(26, 8, 12), new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.9 }));
  body.position.y = 4; body.castShadow = body.receiveShadow = true; bld.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(15.5, 5, 4, 1), new THREE.MeshStandardMaterial({ color: '#4a2a22', roughness: 0.8 }));
  roof.scale.set(1.25, 1, 0.62); roof.rotation.y = Math.PI / 4; roof.position.y = 10.5; roof.castShadow = true; bld.add(roof);
  const winMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45a', emissiveIntensity: 1.6 });
  for (let i = 0; i < 6; i++) for (let fl = 0; fl < 2; fl++) {
    if ((i * 7 + fl * 3) % 5 === 0) continue;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.8), winMat); w.position.set(-10 + i * 4, 2.6 + fl * 3.4, 6.02); bld.add(w);
  }
  const lamp = new THREE.PointLight('#ffb060', 40, 60, 2); lamp.position.set(0, 3, 9); bld.add(lamp);
  const flash = new THREE.PointLight('#ffd9a0', 0, 50, 2); flash.position.set(-6, 1.8, 8); bld.add(flash);
  // fence
  const posts = [];
  for (let i = 0; i < 60; i++) posts.push(new THREE.Matrix4().compose(new THREE.Vector3(-60 + i * 2.4, 0.8, 48), new THREE.Quaternion(), new THREE.Vector3(0.12, 1.6, 0.12)));
  const fence = new THREE.InstancedMesh(beamGeo, new THREE.MeshStandardMaterial({ color: '#3b2f22' }), posts.length); posts.forEach((m, i) => fence.setMatrixAt(i, m)); scene.add(fence);
  // trees (dark conifers) on the horizon
  const tr = rng(17), tm = [];
  for (let i = 0; i < 260; i++) { const a = tr() * Math.PI * 2, d = 160 + tr() * 260, h = 14 + tr() * 14;
    tm.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * d, h / 2, Math.sin(a) * d), new THREE.Quaternion(), new THREE.Vector3(h * 0.32, h, h * 0.32))); }
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), new THREE.MeshStandardMaterial({ color: '#0f1a12', roughness: 1 }), tm.length);
  tm.forEach((m, i) => trees.setMatrixAt(i, m)); scene.add(trees);

  scene.add(new THREE.HemisphereLight('#5a70a8', '#151a22', 1.1));
  const moonL = new THREE.DirectionalLight('#a9bcff', 2.6); moonL.position.set(-150, 90, -180); moonL.castShadow = true;
  moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -80, right: 80, top: 130, bottom: -20, near: 10, far: 500 }); moonL.shadow.bias = -0.0005;
  scene.add(moonL);

  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.5, 6000);
  const SHOTS = [50.4, 66.0];
  function update(t) {
    const k = ease((t - SHOTS[0]) / (SHOTS[1] - SHOTS[0]));
    const a = lerp(2.25, 1.55, k), d = lerp(95, 62, k);
    camera.position.set(Math.cos(a) * d + 18, lerp(1.8, 5, k), Math.sin(a) * d + 6);
    camera.lookAt(lerp(10, 18, k), lerp(46, 18, k), lerp(4, 12, k));
    red.material.color.set(Math.floor(t * 1.2) % 2 ? '#ff3020' : '#400804');
    // the staged "attack": brief shots near the door around 58-61 s
    const shots = [58.2, 58.5, 59.4, 60.1, 60.3];
    flash.intensity = shots.reduce((s, s0) => s + (t >= s0 && t < s0 + 0.12 ? 900 * (1 - (t - s0) / 0.12) : 0), 0);
  }
  return { scene, camera, update };
}

// ---------- Westerplatte: Schleswig-Holstein opens fire at dawn, 1 Sep 1939 ----------
export function buildWesterplatte() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#7d8692', 120, 1300);
  const sunDir = new THREE.Vector3(1, 0.02, -0.25);
  scene.add(skyDome('#2a3550', '#6b7890', '#d79a6a', sunDir, '#ffb070', 1.2));

  const W = 220, N = 140;
  const seaGeo = new THREE.PlaneGeometry(2400, 2400, N, N); seaGeo.rotateX(-Math.PI / 2);
  const base = seaGeo.attributes.position.array.slice();
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#4a5a66', roughness: 0.22, metalness: 0.3 }));
  sea.receiveShadow = true; scene.add(sea);

  // Ship: an approximate pre-dreadnought of ~127 m, built from simple parts (stylised, not a measured model)
  const ship = new THREE.Group(); scene.add(ship); ship.position.set(0, 0, 0);
  const grey = new THREE.MeshStandardMaterial({ color: '#59606a', roughness: 0.6, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2f3339', roughness: 0.7, metalness: 0.2 });
  const hullGeo = new THREE.BoxGeometry(127, 9, 22, 48, 3, 6);
  const hp = hullGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const u = x / 63.5;
    let wid = u > 0 ? Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), 0.6) : Math.pow(Math.max(0, 1 - Math.pow(-u, 4)), 0.5);
    wid *= lerp(0.78, 1, (y + 4.5) / 9);
    hp.setZ(i, z * wid); hp.setY(i, y + (u > 0.6 ? (u - 0.6) * 4 : 0));
  }
  hullGeo.computeVertexNormals();
  const hull = new THREE.Mesh(hullGeo, grey); hull.position.y = 1.5; ship.add(hull);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; ship.add(m); return m; };
  add(new THREE.BoxGeometry(34, 5, 13), grey, -2, 8.5, 0);
  add(new THREE.BoxGeometry(12, 6, 8), grey, 18, 13, 0);
  add(new THREE.BoxGeometry(6, 4, 5), grey, 18, 17.5, 0);
  add(new THREE.CylinderGeometry(2.1, 2.4, 13, 16), dark, 4, 16, 0);
  add(new THREE.CylinderGeometry(2.1, 2.4, 13, 16), dark, -6, 16, 0);
  add(new THREE.CylinderGeometry(0.4, 0.5, 30, 8), dark, 22, 25, 0);
  add(new THREE.CylinderGeometry(0.35, 0.45, 24, 8), dark, -22, 20, 0);
  const guns = [];
  for (const [x, dir] of [[40, 1], [-40, -1]]) {
    const tur = new THREE.Group(); tur.position.set(x, 7.6, 0); ship.add(tur);
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.5, 3.6, 20), grey); tb.castShadow = true; tur.add(tb);
    for (const zz of [-1.3, 1.3]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 13, 10), dark); b.rotation.z = Math.PI / 2; b.position.set(0, 0.6, zz); b.castShadow = true;
      const pivot = new THREE.Group(); pivot.add(b); b.position.x = 6.5; tur.add(pivot); pivot.rotation.z = 0.07;
    }
    tur.rotation.y = dir > 0 ? -1.15 : -Math.PI + 1.0; // trained to port, toward the shore
    guns.push(tur);
  }
  ship.rotation.y = 0.2;

  // Shore: low wooded peninsula with depot buildings, ~ 600 m away (scaled for the shot)
  const shore = new THREE.Group(); shore.position.set(-40, 0, -520); scene.add(shore);
  const land = new THREE.Mesh(new THREE.BoxGeometry(1400, 6, 220), new THREE.MeshStandardMaterial({ color: '#3a3d2e', roughness: 1 })); land.position.y = 1; shore.add(land);
  const sr = rng(41), stm = [];
  for (let i = 0; i < 420; i++) { const h = 10 + sr() * 12; stm.push(new THREE.Matrix4().compose(new THREE.Vector3(-650 + sr() * 1300, 4 + h / 2, -100 + sr() * 200), new THREE.Quaternion(), new THREE.Vector3(h * 0.55, h, h * 0.55))); }
  const strees = new THREE.InstancedMesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: '#25301f', roughness: 1 }), stm.length);
  stm.forEach((m, i) => strees.setMatrixAt(i, m)); shore.add(strees);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(40, 12, 16), new THREE.MeshStandardMaterial({ color: '#8b8576', roughness: 0.9 })); bar.position.set(60, 10, 95); shore.add(bar);
  const bar2 = bar.clone(); bar2.position.set(-30, 9, 100); bar2.scale.set(0.6, 0.8, 0.8); shore.add(bar2);

  // muzzle flashes, smoke and shell bursts
  const FIRE = [67.2, 69.6, 72.0, 74.5, 76.4];
  const flashL = new THREE.PointLight('#ffc070', 0, 400, 1.6); scene.add(flashL);
  const flashS = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  flashS.material.map = tex(noiseCanvas(128, 128, 2, (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2; const k = Math.max(0, 1 - d); return [255, 230, 190, 255 * k * k]; }), true, 1);
  scene.add(flashS);
  const smokeTex = tex(noiseCanvas(128, 128, 6, (u, v, f) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2; const k = Math.max(0, 1 - d) * (0.5 + 0.5 * f(u * 6, v * 6)); return [255, 255, 255, 255 * Math.min(1, k * 1.6)]; }), false, 1);
  const smokes = FIRE.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#b8b4ae', transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return s; });
  const bursts = FIRE.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashS.material.map, color: '#ffb060', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(s); return s; });
  const burstL = new THREE.PointLight('#ff9a50', 0, 300, 1.4); scene.add(burstL);
  const muzzle = new THREE.Vector3();

  scene.add(new THREE.HemisphereLight('#b7c4d8', '#3c3a36', 1.6));
  const sun = new THREE.DirectionalLight('#ffb880', 2.4); sun.position.copy(sunDir).multiplyScalar(400).setY(60); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 60, bottom: -40, near: 10, far: 900 }); sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 6000);
  const T0 = 66.0, T1 = 78.2;
  function update(t) {
    const p = seaGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      p.setY(i, 0.35 * Math.sin(x * 0.045 + t * 0.9) + 0.25 * Math.sin(z * 0.06 + x * 0.02 - t * 1.3) + 0.12 * Math.sin((x + z) * 0.13 + t * 2.1));
    }
    p.needsUpdate = true; seaGeo.computeVertexNormals();
    ship.position.y = 0.25 * Math.sin(t * 0.7); ship.rotation.z = 0.006 * Math.sin(t * 0.5);
    const k = ease((t - T0) / (T1 - T0));
    camera.position.set(lerp(-175, -120, k), lerp(6, 9, k), lerp(95, 125, k));
    camera.lookAt(lerp(5, -25, k), lerp(9, 8, k), lerp(-20, -150, k));
    // firing
    flashL.intensity = 0; flashS.material.opacity = 0; burstL.intensity = 0;
    FIRE.forEach((f, i) => {
      const g = guns[i % 2]; muzzle.set(20, 0.6, 0); g.localToWorld(muzzle);
      const dt = t - f;
      if (dt >= 0 && dt < 0.25) { const a = 1 - dt / 0.25; flashL.position.copy(muzzle); flashL.intensity = Math.max(flashL.intensity, 4e5 * a);
        flashS.position.copy(muzzle); flashS.scale.setScalar(26 * (0.6 + a)); flashS.material.opacity = a; }
      const sm = smokes[i]; const sk = clamp(dt / 6);
      sm.visible = dt > 0; sm.position.copy(muzzle).add(new THREE.Vector3(10 * sk, 6 * sk, -14 * sk)); sm.scale.setScalar(10 + 70 * Math.sqrt(sk)); sm.material.opacity = dt > 0 ? 0.75 * (1 - sk) : 0;
      const bd = dt - 1.1, b = bursts[i];
      if (bd >= 0 && bd < 1.2) { const a = 1 - bd / 1.2; b.position.set(-40 + [-60, 80, 10, -140, 120][i], 18, -430 + [0, 20, -10, 10, -5][i]); b.scale.setScalar(50 + 60 * (1 - a)); b.material.opacity = a; burstL.position.copy(b.position); burstL.intensity = 2e5 * a; }
      else b.material.opacity = 0;
    });
  }
  return { scene, camera, update };
}

// ---------- London: a 1930s wireless set, 11:15 on 3 Sep 1939 ----------
export function buildRadio() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d0b09');
  const wall = tex(noiseCanvas(512, 512, 13, (u, v, f) => { const stripe = 0.5 + 0.5 * Math.sin(u * 160); const n = f(u * 10, v * 10);
    return [44 + 10 * stripe + 10 * n, 58 + 10 * stripe + 10 * n, 46 + 6 * stripe + 8 * n]; }), true, 2);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.9 })); back.position.set(0, 1.6, -0.9); back.receiveShadow = true; scene.add(back);
  const woodT = tex(noiseCanvas(512, 512, 31, (u, v, f) => { const g = f(u * 2, v * 30) * 0.7 + f(u * 9, v * 120) * 0.3; const k = 0.5 + 0.5 * Math.sin(g * 22);
    return [74 + 30 * k, 44 + 18 * k, 24 + 10 * k]; }), true, 3);
  const tableM = new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.35 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 1.6), tableM); top.position.set(0, 0.75, 0); top.receiveShadow = true; scene.add(top);
  // cabinet: box + arched top
  const cab = new THREE.Group(); cab.position.set(0, 0.78, -0.25); scene.add(cab);
  const cabM = new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.3, metalness: 0.0 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.32), cabM); box.position.y = 0.26; box.castShadow = box.receiveShadow = true; cab.add(box);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.32, 40, 1, false, -Math.PI / 2, Math.PI), cabM);
  arch.rotation.x = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.y = 0.52; arch.castShadow = true; cab.add(arch);
  // speaker cloth with fretwork, as a canvas texture
  const cloth = document.createElement('canvas'); cloth.width = cloth.height = 512; const g = cloth.getContext('2d');
  g.fillStyle = '#7a6440'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 3) { g.fillStyle = i % 6 ? '#6c5737' : '#86714b'; g.fillRect(i, 0, 1, 512); g.fillRect(0, i, 512, 1); }
  g.fillStyle = '#3b2412'; for (let i = 0; i < 7; i++) { g.save(); g.translate(256, 520); g.rotate(-0.9 + i * 0.3); g.fillRect(-10, -520, 20, 470); g.restore(); }
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.22, 48, 0, Math.PI), new THREE.MeshStandardMaterial({ map: tex(cloth), roughness: 0.95 }));
  grille.position.set(0, 0.5, 0.161); cab.add(grille);
  const grille2 = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.2), grille.material); grille2.position.set(0, 0.4, 0.161); cab.add(grille2);
  // dial
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 128; const d = dc.getContext('2d');
  d.fillStyle = '#e7c27a'; d.fillRect(0, 0, 512, 128); d.fillStyle = '#3a2410'; d.font = '22px DejaVu Sans';
  ['Droitwich', 'London Reg.', 'Daventry', 'Paris', 'Hilversum', 'Berlin'].forEach((s, i) => { d.fillText(s, 10 + i * 84, 70); d.fillRect(30 + i * 84, 16, 2, 24); });
  const dialM = new THREE.MeshStandardMaterial({ map: tex(dc), emissive: '#ffb050', emissiveMap: tex(dc), emissiveIntensity: 0.35, roughness: 0.4 });
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.1), dialM); dial.position.set(0, 0.16, 0.161); cab.add(dial);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.09, 0.002), new THREE.MeshBasicMaterial({ color: '#200' })); needle.position.set(-0.07, 0.16, 0.163); cab.add(needle);
  for (const x of [-0.2, 0, 0.2]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 24), new THREE.MeshStandardMaterial({ color: '#1c130b', roughness: 0.3 }));
    k.rotation.x = Math.PI / 2; k.position.set(x, 0.06, 0.17); k.castShadow = true; cab.add(k); }
  // wall clock at 11:15
  const clock = new THREE.Group(); clock.position.set(0.85, 1.62, -0.86); scene.add(clock);
  const face = document.createElement('canvas'); face.width = face.height = 256; const fc = face.getContext('2d');
  fc.fillStyle = '#efe6cf'; fc.beginPath(); fc.arc(128, 128, 124, 0, 7); fc.fill(); fc.fillStyle = '#222'; fc.font = 'bold 26px DejaVu Serif'; fc.textAlign = 'center'; fc.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * Math.PI * 2; fc.fillText(s, 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 48), new THREE.MeshStandardMaterial({ color: '#3a2412', roughness: 0.35 })); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const cf = new THREE.Mesh(new THREE.CircleGeometry(0.18, 48), new THREE.MeshStandardMaterial({ map: tex(face), roughness: 0.6 })); cf.position.z = 0.021; clock.add(cf);
  const hand = (len, w) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.004), new THREE.MeshStandardMaterial({ color: '#111' })); h.geometry.translate(0, len / 2, 0); h.position.z = 0.026; clock.add(h); return h; };
  const hh = hand(0.09, 0.012), mh = hand(0.14, 0.008);
  // lamp light
  scene.add(new THREE.HemisphereLight('#6d6a60', '#1a120c', 0.35));
  const lamp = new THREE.SpotLight('#ffcf98', 9, 0, 0.7, 0.7, 1.6); lamp.position.set(-1.4, 2.4, 0.9); lamp.target.position.set(0, 1, -0.3);
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; scene.add(lamp, lamp.target);
  

  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.05, 50);
  const T0 = 88.6, T1 = 100.6;
  function update(t) {
    const k = ease((t - T0) / (T1 - T0));
    camera.position.set(lerp(-0.9, 0.35, k), lerp(1.25, 1.12, k), lerp(2.4, 1.3, k));
    camera.lookAt(lerp(0.15, 0.05, k), lerp(1.35, 1.1, k), -0.3);
    // 11:15:00 at t = 88.6, clock runs in real time
    const min = 15 + (t - T0) / 60; mh.rotation.z = -min / 60 * Math.PI * 2; hh.rotation.z = -(11 + min / 60) / 12 * Math.PI * 2;
    dialM.emissiveIntensity = 0.32 + 0.03 * Math.sin(t * 13);
  }
  return { scene, camera, update };
}
