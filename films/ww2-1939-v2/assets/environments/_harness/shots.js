// Shot definitions for the hero renders. All heroes use the same HDRI, exposure and sun rig (see harness.js).
import * as THREE from 'three';
import { createKit } from '../_common.js';
import { buildGleiwitzTower } from '../gleiwitz-tower.js';
import { buildTown, S06 } from '../town.js';
import { buildMunichDesk } from '../munich-desk.js';
import { buildMapTable, proj, MAP, LEDGER_WORLD_SCALE } from '../map-table.js';
import { buildOcean } from '../ocean.js';
import { buildBorderSet, S07, BARRIER_X, HUT_POS } from '../border.js';
import { buildTrees } from '../trees.js';

export const RIG = { sunIntensity: 2.4, sunDir: [-0.45, 0.62, 0.64], sunDist: 300 };
const kit = createKit();
export const ASSETS = {
  tower: () => buildGleiwitzTower({ kit }),
  town: () => buildTown({ kit }),
  town_s06: () => buildTown({ kit, ...S06.options }),
  munich: () => buildMunichDesk({ kit }),
  map: () => buildMapTable({ kit }),
  map_ledger: () => buildMapTable({ kit, worldScale: LEDGER_WORLD_SCALE }),
  ocean: () => buildOcean({ kit }),
  ocean_harbour: () => buildOcean({ kit, preset: 'calm_harbour' }),
  border: () => buildBorderSet({ kit }),
  trees_test: async () => { const g = new THREE.Group(); const pl = []; for (let i = 0; i < 4; i++) pl.push({ x: -9 + i * 6, z: 0, kind: 'deciduous', scale: 1, seed: 100 + i }); for (let i = 0; i < 4; i++) pl.push({ x: -9 + i * 6, z: -16, kind: 'conifer', scale: 1, seed: 200 + i }); g.add(buildTrees(pl)); const gg = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a6a3a, roughness: 1 })); g.add(gg); return g; }
};
// Photo-matched camera for the Gleiwitz comparison (pinhole fit in gleiwitz-tower.js BASE_WIDTH_ESTIMATE)
const FIT = { D: 95.8, pitch: 18.02, vfov: 65.59, yaw: 7.0 };
export const SHOTS = {
  gleiwitz_overview_1: { assets: 'tower', pos: [105, 38, 118], target: [0, 50, 0], fov: 52, shadowBox: { r: 95, center: [0, 0, 0] }, shadowMap: 4096 },
  gleiwitz_overview_2: { assets: 'tower', pos: [-45, 3, 80], target: [0, 42, 0], fov: 60, shadowBox: { r: 95 }, shadowMap: 4096 },
  gleiwitz_closeup: { assets: 'tower', pos: [4.5, 25, 20], target: [0, 24.5, 11.5], fov: 38, shadowBox: { r: 40 }, shadowMap: 4096, near: 0.1 },
  gleiwitz_compare: { assets: 'tower', w: 640, h: 1421, pos: [0, 1.6, FIT.D], target: [0, 1.6 + Math.tan(FIT.pitch * Math.PI / 180) * FIT.D, 0], fov: FIT.vfov, shadowBox: { r: 95 }, shadowMap: 4096, near: 0.5, prep: ({ assets }) => { assets[0].rotation.y = FIT.yaw * Math.PI / 180; } }
};


Object.assign(SHOTS, {
  town_overview_1: { assets: 'town', pos: [150, 95, 170], target: [0, 5, -20], fov: 42, shadowBox: { r: 190 }, shadowMap: 4096, near: 1 },
  town_overview_2: { assets: 'town', pos: [52, 9, 64], target: [0, 10, -38], fov: 46, shadowBox: { r: 120, center: [0, 0, -20] }, shadowMap: 4096, near: 0.3 },
  town_closeup: { assets: 'town', pos: [-12, 4.5, 22], target: [-14, 5.0, 34], fov: 42, shadowBox: { r: 40, center: [-14, 0, 30] }, shadowMap: 4096, near: 0.1 },
  town_compare: { assets: 'town', pos: [-70, 15, 82], target: [0, 12, -40], fov: 30, shadowBox: { r: 130, center: [0, 0, -20] }, shadowMap: 4096, near: 0.5, bgBlur: 0.2 },
  town_compare_aerial: { assets: 'town', pos: [-48, 46, 62], target: [0, 4, -22], fov: 50, shadowBox: { r: 150, center: [0, 0, -20] }, shadowMap: 4096, near: 0.5 }
});

const mapRoutes = ({ assets }) => { const a = assets[0].userData.api; for (const k of ['pact', 'invasion_north', 'invasion_west', 'invasion_south', 'london_berlin', 'paris_berlin', 'protocol_line_schematic']) a.routes[k].set(1); for (const n of ['Berlin', 'Warsaw', 'Gleiwitz', 'Danzig']) a.lightPin(n, 0.8); };
const [wx, wz] = proj(19.5, 51.6);
Object.assign(SHOTS, {
  munich_overview: { assets: 'munich', pos: [1.25, 1.55, 1.65], target: [0, 0.85, 0.0], fov: 38, shadowBox: { r: 3, center: [0, 0, 0] }, shadowMap: 2048, near: 0.05, bgBlur: 0.4 },
  munich_closeup: { assets: 'munich', pos: [-0.12, 1.12, 0.62], target: [-0.06, 0.76, 0.02], fov: 24, shadowBox: { r: 2, center: [0, 0.7, 0] }, shadowMap: 2048, near: 0.02, bgBlur: 0.4 },
  munich_compare: { assets: 'munich', w: 720, h: 1010, pos: [-0.05, 1.75, 0.021], target: [-0.05, 0.75, 0.02], up: [0, 0, -1], fov: 19.6, shadowBox: { r: 2, center: [0, 0.7, 0] }, shadowMap: 2048, near: 0.1, bgBlur: 0.4,
    prep: ({ assets }) => { assets[0].rotation.y = 0; } },
  europe_map_overview: { assets: 'map', pos: [0.2, 4.4, 5.2], target: [0.1, 0.9, 0.35], fov: 44, shadowBox: { r: 6, center: [0, 0, 0] }, shadowMap: 4096, near: 0.1, prep: mapRoutes, bgBlur: 0.5 },
  europe_map_closeup: { assets: 'map', pos: [wx - 0.1, 1.3, wz + 1.0], target: [wx + 0.15, 0.93, wz - 0.05], fov: 30, shadowBox: { r: 3, center: [wx, 0, wz] }, shadowMap: 4096, near: 0.05, prep: mapRoutes, bgBlur: 0.5 },
  europe_map_compare: { assets: 'map', w: 1100, h: 912, pos: [0, 6.5, 0.001], target: [0, 0.9, 0], up: [0, 0, -1], ortho: { w: 4.54, h: 3.76 }, shadowBox: { r: 6 }, shadowMap: 2048, near: 0.5, far: 20, bgBlur: 0.5, prep: ({ assets }) => { const a = assets[0].userData.api; for (const k in a.routes) a.routes[k].set(0); } },
  ocean_overview: { assets: 'ocean', pos: [0, 7, 40], target: [0, 1.0, -300], fov: 46, near: 0.3, far: 8000, shadowMap: 512, bgBlur: 0.1, prep: ({ assets, camera }) => { assets[0].userData.follow(camera); assets[0].userData.update(37.5); } },
  ocean_closeup: { assets: 'ocean', pos: [0, 1.6, 12], target: [4, 0.2, -18], fov: 38, near: 0.1, far: 8000, shadowMap: 512, bgBlur: 0.1, prep: ({ assets, camera }) => { assets[0].userData.follow(camera); assets[0].userData.update(37.5); } },
  ocean_compare: { assets: 'ocean', w: 1000, h: 720, pos: [0, 9, 60], target: [0, 3, -300], fov: 36, near: 0.3, far: 8000, shadowMap: 512, bgBlur: 0.1, prep: ({ assets, camera }) => { assets[0].userData.follow(camera); assets[0].userData.update(37.5); } },
  border_overview: { assets: 'border', pos: [22, 7, 36], target: [0, 2, -4], fov: 52, shadowBox: { r: 60, center: [0, 0, -5] }, shadowMap: 2048, near: 0.1, prep: ({ assets }) => assets[0].userData.setBarrierAngle(0) },
  border_closeup: { assets: 'border', pos: [3, 1.5, 8], target: [-1, 1.4, 0], fov: 36, shadowBox: { r: 14, center: [0, 0, 0] }, shadowMap: 2048, near: 0.05, prep: ({ assets }) => assets[0].userData.setBarrierAngle(0) },
  border_compare: { assets: 'border', pos: [5.5, 1.6, -0.5], target: [6, 3.0, -10], fov: 38, shadowBox: { r: 30, center: [5, 0, -6] }, shadowMap: 2048, near: 0.1 }
});

Object.assign(SHOTS, {
  trees_near: { assets: 'trees_test', pos: [0, 1.7, 22], target: [0, 6, 0], fov: 50, shadowBox: { r: 40 }, shadowMap: 2048, near: 0.1 },
  trees_mid: { assets: 'trees_test', pos: [10, 1.7, 70], target: [0, 6, -8], fov: 28, shadowBox: { r: 40 }, shadowMap: 2048, near: 0.1 },
  trees_conifer: { assets: 'trees_test', pos: [-4, 1.7, -3], target: [-2, 7, -16], fov: 50, shadowBox: { r: 40 }, shadowMap: 2048, near: 0.1 },
  trees_leaf: { assets: 'trees_test', pos: [-3, 3.5, 7], target: [-3, 5, 0], fov: 40, shadowBox: { r: 40 }, shadowMap: 2048, near: 0.1 }
});

// ---- repair round 1: planned-shot cameras (ledger focal lengths -> vertical fov = 2*atan(10.125/f)) ----
const vf = (f) => 2 * Math.atan(10.125 / f) * 180 / Math.PI;
const dirOf = (bearingDeg, elevDeg, dist = 1000) => { const b = bearingDeg * Math.PI / 180, e = elevDeg * Math.PI / 180; return [Math.sin(b) * Math.cos(e) * dist, Math.sin(e) * dist, -Math.cos(b) * Math.cos(e) * dist]; };
const at = (pos, bearing, elev, dist) => { const d = dirOf(bearing, elev, dist); return [pos[0] + d[0], pos[1] + d[1], pos[2] + d[2]]; };
const C6 = S06.camera.position;
Object.assign(SHOTS, {
  town_S06_final_135mm: { assets: 'town_s06', pos: C6, target: at(C6, 6.5, 4.0), fov: vf(135), near: 5, far: 6000, envYaw: 2.44, shadowMap: 512, fog: { color: 0x6b7592, near: 600, far: 3200 } },
  town_S06_mid_135mm: { assets: 'town_s06', pos: C6, target: at(C6, 2.0, 12.0), fov: vf(135), near: 5, far: 6000, envYaw: 2.44, shadowMap: 512, fog: { color: 0x6b7592, near: 600, far: 3200 } },
  town_church_front: { assets: 'town', pos: [0, 4, 30], target: [0, 14, -27], fov: 46, shadowBox: { r: 60, center: [0, 0, -30] }, shadowMap: 2048, near: 0.2 },
  town_church_mid_80m: { assets: 'town', pos: [-5, 1.7, 60], target: [0, 13, -30], fov: 30, shadowBox: { r: 70, center: [0, 0, -30] }, shadowMap: 2048, near: 0.2 },
  town_aerial: { assets: 'town', pos: [-48, 46, 62], target: [0, 4, -22], fov: 50, shadowBox: { r: 150, center: [0, 0, -20] }, shadowMap: 2048, near: 0.5 },
  town_street: { assets: 'town', pos: [3, 1.7, 75], target: [0, 7, 0], fov: 50, shadowBox: { r: 90, center: [0, 0, 20] }, shadowMap: 2048, near: 0.3 },
  town_facade_closeup: { assets: 'town', pos: [-8, 1.7, 8], target: [-14, 4.5, 30], fov: 44, shadowBox: { r: 40, center: [-10, 0, 20] }, shadowMap: 2048, near: 0.1 },
  town_roof_closeup: { assets: 'town', pos: [-30, 14, 60], target: [-20, 9, 30], fov: 36, shadowBox: { r: 50, center: [-20, 0, 40] }, shadowMap: 2048, near: 0.1 }
});

Object.assign(SHOTS, {
  _sky_pos: { assets: 'trees_test', w: 640, h: 360, pos: [0, 1.7, 40], target: [0, 8, -100], fov: 100, shadowMap: 256, envYaw: 2.44 },
  _sky_neg: { assets: 'trees_test', w: 640, h: 360, pos: [0, 1.7, 40], target: [0, 8, -100], fov: 100, shadowMap: 256, envYaw: -2.44 }
});

const C7 = S07.camera.position; const sh7 = { shadowBox: { r: 45, center: [0, 0, -5] }, shadowMap: 2048, near: 0.3, far: 6000, fog: { color: 0x7a8296, near: 300, far: 2500 } };
const raised = ({ assets }) => assets[0].userData.setBarrierAngle(S07.barrier_angle_deg);
Object.assign(SHOTS, {
  border_S07_50mm: { assets: 'border', pos: C7, target: [0, 1.2 + 2, -100], fov: vf(50), prep: raised, envYaw: 2.44, ...sh7 },
  border_S07_pan25: { assets: 'border', pos: C7, target: at(C7, 25, 2, 100), fov: vf(50), prep: raised, envYaw: 2.44, ...sh7 },
  border_hut_closeup: { assets: 'border', pos: [-2, 1.7, -2.5], target: [6, 3, -10], fov: 40, shadowBox: { r: 30, center: [5, 0, -8] }, shadowMap: 2048, near: 0.1, prep: raised },
  border_barrier_closeup: { assets: 'border', pos: [-4.5, 1.4, 6], target: [-2, 1.6, 0], fov: 38, shadowBox: { r: 14, center: [0, 0, 0] }, shadowMap: 2048, near: 0.05, prep: ({ assets }) => assets[0].userData.setBarrierAngle(12) }
});

const nightOn = ({ assets }) => assets[0].userData.setNight(1);
const t4 = (e) => [80 - Math.cos(e * Math.PI / 180) * 100, 1.7 + Math.sin(e * Math.PI / 180) * 100, 0];
Object.assign(SHOTS, {
  tower_S04_night_tilt0: { assets: 'tower', pos: [80, 1.7, 0], target: t4(0), fov: vf(28), night: true, moon: 1.6, nightEnv: 0.5, exposure: 3.0, shadowBox: { r: 130, center: [20, 0, 0] }, shadowMap: 4096, near: 0.5, far: 3000, prep: nightOn },
  tower_S04_night_tilt20: { assets: 'tower', pos: [80, 1.7, 0], target: t4(20), fov: vf(28), night: true, moon: 1.6, nightEnv: 0.5, exposure: 3.0, shadowBox: { r: 130, center: [20, 0, 0] }, shadowMap: 4096, near: 0.5, far: 3000, prep: nightOn },
  tower_S04_night_tilt38: { assets: 'tower', pos: [80, 1.7, 0], target: t4(38), fov: vf(28), night: true, moon: 1.6, nightEnv: 0.5, exposure: 3.0, shadowBox: { r: 130, center: [20, 0, 0] }, shadowMap: 4096, near: 0.5, far: 3000, prep: nightOn },
  tower_base_closeup: { assets: 'tower', pos: [16, 1.7, 16], target: [9, 3, 9], fov: 50, shadowBox: { r: 30, center: [8, 0, 8] }, shadowMap: 2048, near: 0.1 },
  tower_lower_shaft: { assets: 'tower', pos: [38, 10, 38], target: [0, 22, 0], fov: 46, shadowBox: { r: 60, center: [0, 0, 0] }, shadowMap: 4096, near: 0.3 }
});

// ---- R1 Munich S02 planned cameras (70 mm, 35 deg down, warm spot from upper left) + lamp close-up ----
const S02C = [-0.05, 0.7526, 0.02];
const s02 = (h) => ({ assets: 'munich', pos: [S02C[0], S02C[1] + h, S02C[2] + h / Math.tan(35 * Math.PI / 180)], target: S02C, fov: vf(70), shadowBox: { r: 1.5, center: [0, 0.7, 0] }, shadowMap: 2048, near: 0.02, bgBlur: 0.4, envIntensity: 0.35,
  prep: ({ scene, THREE }) => { const sp = new THREE.SpotLight(0xffc98a, 3.2, 6, 0.5, 0.6, 2); sp.position.set(-0.6, 1.5, 0.3); sp.target.position.set(...S02C); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.bias = -0.0004; scene.add(sp, sp.target); } });
Object.assign(SHOTS, {
  munich_S02_h055: s02(0.55), munich_S02_h045: s02(0.45), munich_S02_h032: s02(0.32),
  munich_lamp_closeup: { assets: 'munich', pos: [-0.2, 0.98, 0.45], target: [-0.67, 0.98, -0.06], fov: 24, shadowBox: { r: 2, center: [0, 0.7, 0] }, shadowMap: 2048, near: 0.02, bgBlur: 0.4 },
  munich_wood_closeup: { assets: 'munich', pos: [0.1, 0.95, 0.5], target: [0.35, 0.75, 0.2], fov: 22, shadowBox: { r: 2, center: [0, 0.7, 0] }, shadowMap: 2048, near: 0.02, bgBlur: 0.4 }
});

// ---- R1 map: ledger-scale world (worldScale = LEDGER_WORLD_SCALE = 2.963; 1 deg lat = 0.32 m) with the ledger's own camera heights ----
const LW = (lon, lat) => { const [x, z] = proj(lon, lat); return [x * LEDGER_WORLD_SCALE, MAP.tableTop * LEDGER_WORLD_SCALE, z * LEDGER_WORLD_SCALE]; };
const mapLed = ({ assets }) => { const a = assets[0].userData.api; for (const k of ['pact', 'invasion_north', 'invasion_west', 'invasion_south', 'london_berlin', 'paris_berlin']) a.routes[k].set(1); };
const camLook = (tgt, bearing, back, h) => { const b = bearing * Math.PI / 180; return [tgt[0] - Math.sin(b) * back, tgt[1] + h, tgt[2] + Math.cos(b) * back]; };
const mapShot = (tgt, bearing, back, h, f) => ({ assets: 'map_ledger', pos: camLook(tgt, bearing, back, h), target: tgt, fov: vf(f), shadowBox: { r: 22, center: [0, 0, 0] }, shadowMap: 4096, near: 0.1, far: 200, prep: (a) => { mapLed(a); a.assets[0].userData.api.setLabelYaw(bearing); }, bgBlur: 0.5 });
const lvl = (t) => { const p = LW(...t); p[1] += 0; return p; };
Object.assign(SHOTS, {
  map_S01_start: mapShot(lvl([10, 49]), 70, 12.0, 9.0 - 0.0, 35),
  map_S01_mid: mapShot(lvl([12, 50]), 70, 6.5, 6.0, 35),
  map_S01_end: mapShot(lvl([15, 50.8]), 70, 1.9, 4.2, 35),
  map_S03_warsaw: mapShot(lvl([21, 52.2]), 90, 3.2, 3.2, 40),
  map_S08_end: mapShot(lvl([10, 50]), 70, 14.0, 11.0, 35),
  map_poland_labels: { assets: 'map', pos: [wx - 0.0, 1.45, wz + 0.8], target: [wx - 0.0, 0.93, wz - 0.1], fov: 34, shadowBox: { r: 3, center: [wx, 0, wz] }, shadowMap: 4096, near: 0.05, prep: mapRoutes, bgBlur: 0.5 },
  map_poland_labels_top: { assets: 'map', pos: [wx, 1.6, wz + 0.001], target: [wx, 0.93, wz], up: [0, 0, -1], fov: 30, shadowBox: { r: 3, center: [wx, 0, wz] }, shadowMap: 4096, near: 0.05, prep: mapRoutes, bgBlur: 0.5 }
});

// ---- R1 ocean S05: calm harbour, 50 mm, camera 4 m, horizon on the lower third, twilight ----
Object.assign(SHOTS, {
  ocean_S05_harbour: { assets: 'ocean_harbour', pos: [0, 4, 0], target: at([0, 4, 0], 0, 3.8, 1000), fov: vf(50), envYaw: 2.44, near: 0.3, far: 8000, shadowMap: 512, bgBlur: 0.1, prep: ({ assets, camera }) => { assets[0].userData.follow(camera); assets[0].userData.setSkyLuminance(0.3); assets[0].userData.update(37.5); } },
  ocean_S05_harbour_bright: { assets: 'ocean_harbour', pos: [0, 4, 0], target: at([0, 4, 0], 0, 3.8, 1000), fov: vf(50), near: 0.3, far: 8000, shadowMap: 512, bgBlur: 0.1, prep: ({ assets, camera }) => { assets[0].userData.follow(camera); assets[0].userData.update(37.5); } },
  ocean_S05_open_ref: { assets: 'ocean', pos: [0, 4, 0], target: at([0, 4, 0], 0, 3.8, 1000), fov: vf(50), envYaw: 2.44, near: 0.3, far: 8000, shadowMap: 512, bgBlur: 0.1, prep: ({ assets, camera }) => { assets[0].userData.follow(camera); assets[0].userData.update(37.5); } },
  ocean_harbour_closeup: { assets: 'ocean_harbour', pos: [0, 1.6, 12], target: [4, 0.2, -18], fov: 38, near: 0.1, far: 8000, shadowMap: 512, bgBlur: 0.1, prep: ({ assets, camera }) => { assets[0].userData.follow(camera); assets[0].userData.update(37.5); } }
});
