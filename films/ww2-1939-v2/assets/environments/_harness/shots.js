// Shot definitions for the hero renders. All heroes use the same HDRI, exposure and sun rig (see harness.js).
import * as THREE from 'three';
import { createKit } from '../_common.js';
import { buildGleiwitzTower } from '../gleiwitz-tower.js';
import { buildTown } from '../town.js';
import { buildMunichDesk } from '../munich-desk.js';
import { buildMapTable, proj, MAP } from '../map-table.js';
import { buildOcean } from '../ocean.js';
import { buildBorderSet } from '../border.js';

export const RIG = { sunIntensity: 2.4, sunDir: [-0.45, 0.62, 0.64], sunDist: 300 };
const kit = createKit();
export const ASSETS = {
  tower: () => buildGleiwitzTower({ kit }),
  town: () => buildTown({ kit }),
  munich: () => buildMunichDesk({ kit }),
  map: () => buildMapTable({ kit }),
  ocean: () => buildOcean({ kit }),
  border: () => buildBorderSet({ kit })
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
  border_overview: { assets: 'border', pos: [14, 3.4, 20], target: [-3, 1.6, 0], fov: 44, shadowBox: { r: 70, center: [0, 0, -10] }, shadowMap: 4096, near: 0.1 },
  border_closeup: { assets: 'border', pos: [1.6, 1.45, 3.0], target: [-1.8, 1.15, 0.2], fov: 32, shadowBox: { r: 14, center: [0, 0, 0] }, shadowMap: 4096, near: 0.05 },
  border_compare: { assets: 'border', pos: [11.5, 1.6, 7.5], target: [-9.5, 3.0, -2.0], fov: 38, shadowBox: { r: 30, center: [-2, 0, 0] }, shadowMap: 4096, near: 0.1 }
});
