// Munich desk: Poly Haven CC0 props (WoodenTable_01, vintage_oil_lamp, stationery_supplies) + a typeset agreement sheet.
// Metric, Y up, origin on the floor under the desk centre. The sheet is a RECONSTRUCTION PROP: the English text is the published
// Munich Agreement (29 Sep 1938; the text is a public treaty text, not under copyright); the German title block follows the
// printed Reichsgesetzblatt Teil II 1938 Nr. 49 p. 853 (T2 reference photo) in layout only. The masthead is NOT blackletter:
// no CC0/PD Fraktur font is among the accepted assets. Signatures are abstract seeded strokes, not reproductions.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createKit, mulberry32, DEFAULT_MODEL_BASE, boxUV } from './_common.js';

export const AGREEMENT_TEXT = {
  titleDe: ['Abkommen', 'zwischen Deutschland, dem Vereinigten Königreich, Frankreich und Italien,', 'getroffen in München, am 29. September 1938.'],
  titleEn: 'Agreement concluded at Munich, September 29, 1938, between Germany, the United Kingdom, France and Italy',
  preamble: 'Germany, the United Kingdom, France and Italy, taking into consideration the agreement, which has been already reached in principle for the cession to Germany of the Sudeten German territory, have agreed on the following terms and conditions governing the said cession and the measures consequent thereon, and by this agreement they each hold themselves responsible for the steps necessary to secure its fulfilment:',
  points: [
    'The evacuation will begin on 1st October.',
    'The United Kingdom, France and Italy agree that the evacuation of the territory shall be completed by the 10th of October, without any existing installations having been destroyed and that the Czechoslovak Government will be held responsible for carrying out the evacuation without damage to the said installations.',
    'The conditions governing the evacuation will be laid down in detail by an international commission composed of representatives of Germany, the United Kingdom, France, Italy and Czechoslovakia.',
    'The occupation by stages of the predominantly German territory by German troops will begin on 1st October. The four territories marked on the attached map will be occupied by German troops in the following order: the territory marked No. I on the 1st and 2nd of October; the territory marked No. II on the 2nd and 3rd of October; the territory marked No. III on the 3rd, 4th and 5th of October; the territory marked No. IV on the 6th and 7th of October. The remaining territory of preponderantly German character will be ascertained forthwith by the aforesaid international commission and shall be occupied by German troops by the 10th of October.',
    'The international commission referred to in paragraph 3 will determine the territories in which a plebiscite is to be held. These territories will be occupied by international bodies until the plebiscite has been completed. The same commission will fix the conditions in which the plebiscite is to be held, taking as a basis the conditions of the Saar plebiscite. The commission will also fix a date, not later than the end of November, on which the plebiscite will be held.',
    'The final determination of the frontiers will be carried out by the international commission. The commission will also be entitled to recommend to the four Powers, Germany, the United Kingdom, France and Italy, in certain exceptional cases minor modifications in the strictly ethnographical determination of the zones which are to be transferred without plebiscite.',
    'There will be a right of option into and out of the transferred territories, the option to be exercised within six months from the date of this agreement. A German-Czechoslovak commission shall determine the details of the option, consider ways of facilitating the transfer of population and settle questions of principle arising out of the said transfer.',
    'The Czechoslovak Government will within a period of four weeks from the date of this agreement release from their military and police forces any Sudeten Germans who may wish to be released, and the Czechoslovak Government will within the same period release Sudeten German prisoners who are serving terms of imprisonment for political offences.'
  ],
  place: 'München, den 29. September 1938.'
};

const FONT = "'Bitstream Charter','Charter','DejaVu Serif','Liberation Serif','Times New Roman',serif";

// Justified word-wrapped paragraph; returns next y.
function para(ctx, text, x, y, w, size, lead, { indent = 0, justify = true, bold = false, hang = 0, label = '', dry = false } = {}) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  const words = text.split(/\s+/); const lines = []; let cur = []; let curW = 0; const space = ctx.measureText(' ').width;
  let first = true;
  for (const wd of words) {
    const ww = ctx.measureText(wd).width; const maxW = w - (first ? indent : hang);
    if (cur.length && curW + space + ww > maxW) { lines.push({ words: cur, w: curW, first }); cur = [wd]; curW = ww; first = false; } else { cur.push(wd); curW += (cur.length > 1 ? space : 0) + ww; }
  }
  if (cur.length) lines.push({ words: cur, w: curW, first, last: true });
  lines.forEach((ln, i) => {
    const x0 = x + (ln.first ? indent : hang); const maxW = w - (ln.first ? indent : hang); let xx = x0; const gap = ln.words.length > 1 && justify && !ln.last ? (maxW - ln.words.reduce((a, b) => a + ctx.measureText(b).width, 0)) / (ln.words.length - 1) : space;
    if (!dry) { if (i === 0 && label) { ctx.fillText(label, x, y); }
      for (const wd of ln.words) { ctx.fillText(wd, xx, y); xx += ctx.measureText(wd).width + gap; } }
    y += lead;
  });
  return y;
}

// Draws the sheet onto a canvas: paper colour texture image + typeset text + abstract signatures + fold/age marks.
export function typesetAgreement(canvas, paperImage = null, seed = 1938) {
  const W = canvas.width, Hh = canvas.height; const ctx = canvas.getContext('2d'); const rnd = mulberry32(seed);
  // paper: CC0 ambientCG paper colour map (tiled), warmed to aged newsprint
  if (paperImage) { const pw = paperImage.width, ph = paperImage.height; for (let y = 0; y < Hh; y += ph) for (let x = 0; x < W; x += pw) ctx.drawImage(paperImage, x, y); } else { ctx.fillStyle = '#efe7d3'; ctx.fillRect(0, 0, W, Hh); }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#f0e6cd'; ctx.fillRect(0, 0, W, Hh); ctx.globalCompositeOperation = 'source-over';
  const ink = '#1b1a18'; ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; const M = 170; const cw = W - 2 * M;
  // masthead block (layout echo of the Reichsgesetzblatt page; blackletter unavailable)
  ctx.textAlign = 'center';
  ctx.font = `bold 118px ${FONT}`; ctx.fillStyle = ink; ctx.fillText('Abkommen', W / 2, 290);
  ctx.font = `bold 44px ${FONT}`; let y = 380; for (const l of AGREEMENT_TEXT.titleDe.slice(1)) { ctx.fillText(l, W / 2, y); y += 58; }
  ctx.fillRect(M, y + 18, cw, 6); ctx.fillRect(M, y + 34, cw, 2); y += 112;
  ctx.font = `italic 40px ${FONT}`; ctx.textAlign = 'center';
  const t = AGREEMENT_TEXT.titleEn.split(', between'); ctx.fillText(t[0] + ',', W / 2, y); ctx.fillText('between' + t[1], W / 2, y + 52); y += 150;
  ctx.textAlign = 'left';
  // two columns separated by a hairline (as in the printed page)
  const gut = 70, colW = (cw - gut) / 2; const colX = [M, M + colW + gut]; const size = 30, lead = 42;
  const paras = [{ t: AGREEMENT_TEXT.preamble, o: { indent: 34 } }, ...AGREEMENT_TEXT.points.map((p, i) => ({ t: p, o: { label: `${i + 1}.`, indent: 54, hang: 0 } }))];
  const heights = paras.map((p) => para(ctx, p.t, 0, 0, colW, size, lead, { ...p.o, dry: true }) + 12);
  const totalH = heights.reduce((a, b) => a + b, 0); let acc = 0, split = paras.length; for (let i = 0; i < paras.length; i++) { if (acc + heights[i] / 2 > totalH / 2) { split = i; break; } acc += heights[i]; }
  const startY = y; let cy = y, cyEnd = y; ctx.fillStyle = ink;
  paras.forEach((p, i) => { const c = i < split ? 0 : 1; if (i === split) cy = startY; cy = para(ctx, p.t, colX[c], cy, colW, size, lead, p.o) + 12; cyEnd = Math.max(cyEnd, cy); });
  const maxY = cyEnd;
  ctx.fillStyle = 'rgba(27,26,24,0.8)'; ctx.fillRect(M + colW + gut / 2 - 1, startY - 30, 2, maxY - startY);
  // closing block follows the text; signatures sit below it
  const endY = Math.max(maxY, 0) + 40; const sigY = endY + 150;
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = `34px ${FONT}`; ctx.fillText('*', W / 2 - 60, endY + 30); ctx.fillText('*', W / 2 + 60, endY + 30); ctx.fillText('*', W / 2, endY + 60);
  ctx.textAlign = 'left'; ctx.font = `32px ${FONT}`; ctx.fillText(AGREEMENT_TEXT.place, M, endY + 130);
  // four abstract signatures on rules (seeded scribbles; deliberately not any real signature)
  ctx.strokeStyle = '#161b34'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = M + (i % 2) * (cw / 2 + 20), by = sigY + Math.floor(i / 2) * 110; const sw = cw / 2 - 90;
    ctx.fillStyle = 'rgba(27,26,24,0.6)'; ctx.fillRect(bx, by + 36, sw, 2);
    let px = bx + 20 + rnd() * 30, py = by + 22; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineWidth = 3.5;
    const loops = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < loops; k++) {
      const nx = px + 40 + rnd() * 70, ny = by + 6 + rnd() * 34; ctx.bezierCurveTo(px + 20 + rnd() * 30, py - 30 - rnd() * 22, nx - 30, ny + 28 + rnd() * 18, nx, ny); px = nx; py = ny; ctx.lineWidth = 2.5 + rnd() * 2.5;
    }
    ctx.lineTo(Math.min(bx + sw - 8, px + 60 + rnd() * 80), by + 30 + rnd() * 6); ctx.stroke();
  }
  // ageing: fold lines, edge darkening, stains
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(80,60,30,0.20)'); g.addColorStop(0.06, 'rgba(80,60,30,0)'); g.addColorStop(0.94, 'rgba(80,60,30,0)'); g.addColorStop(1, 'rgba(80,60,30,0.22)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
  const g2 = ctx.createLinearGradient(0, 0, 0, Hh); g2.addColorStop(0, 'rgba(80,60,30,0.16)'); g2.addColorStop(0.05, 'rgba(80,60,30,0)'); g2.addColorStop(0.95, 'rgba(80,60,30,0)'); g2.addColorStop(1, 'rgba(80,60,30,0.2)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, Hh);
  for (const fy of [Hh / 3, 2 * Hh / 3]) { const fg = ctx.createLinearGradient(0, fy - 14, 0, fy + 14); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(0.5, 'rgba(70,55,35,0.22)'); fg.addColorStop(1, 'rgba(255,255,255,0.12)'); ctx.fillStyle = fg; ctx.fillRect(0, fy - 14, W, 28); }
  for (let i = 0; i < 9; i++) { const sx = rnd() * W, sy = rnd() * Hh, sr = 30 + rnd() * 120; const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr); sg.addColorStop(0, 'rgba(120,85,40,0.07)'); sg.addColorStop(1, 'rgba(120,85,40,0)'); ctx.fillStyle = sg; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
  return canvas;
}

async function loadGLTF(url) { return new Promise((res, rej) => new GLTFLoader().load(url, res, undefined, rej)); }

export async function buildMunichDesk({ kit = createKit(), modelBase = DEFAULT_MODEL_BASE, lampLight = true, tableScale = 1.3665, lampScale = 0.6, seed = 1938, paperSize = [0.215, 0.305] } = {}) {
  const root = new THREE.Group(); root.name = 'munich_desk';
  const [tableG, lampG, statG] = await Promise.all([
    loadGLTF(`${modelBase}polyhaven-WoodenTable_01/WoodenTable_01_1k.gltf`), loadGLTF(`${modelBase}polyhaven-vintage_oil_lamp/vintage_oil_lamp_1k.gltf`), loadGLTF(`${modelBase}polyhaven-stationery_supplies/stationery_supplies_1k.gltf`)]);
  const enableShadows = (o) => o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; if (c.material?.map) c.material.map.anisotropy = 4; } });
  let table = tableG.scene; table.name = 'WoodenTable_01 (Poly Haven CC0)'; table.scale.setScalar(tableScale); table.updateMatrixWorld(true); enableShadows(table); root.add(table); // native model is 0.549 m high (measured); scaled x1.3665 to a 0.75 m working-desk height so it is consistent with the 0.8 m lamp
  // R1: the 1k WoodenTable_01 maps are magnified x1.37 over the whole top (~2.4 mm/texel, soft + contour banding at 0.3-0.55 m). Re-texture the
  // desk with the tileable CC0 wood_table_worn set on metric box-projected UVs (1.2 m tile on a 1k map = 1.2 mm/texel, no banding).
  const woodMat = await kit.pbr('wood_table_worn', { color: 0xd9cdbd, roughness: 1, normalScale: 0.8, extra: { side: THREE.DoubleSide } });
  const tileM = kit.tile('wood_table_worn');
  const newTable = new THREE.Group(); const tableMeshes = []; table.traverse((c) => { if (c.isMesh) tableMeshes.push(c); });
  for (const m of tableMeshes) {
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); if (!g.attributes.normal) g.computeVertexNormals(); boxUV(g, tileM);
    const nm = new THREE.Mesh(g, woodMat); nm.name = m.name + '_r1wood'; nm.castShadow = nm.receiveShadow = true; m.parent.remove(m); newTable.add(nm);
  }
  root.remove(table); newTable.name = 'WoodenTable_01 geometry (Poly Haven CC0) + wood_table_worn re-texture'; root.add(newTable); table = newTable;
  root.userData.tableDetail = { texture_set: 'wood_table_worn', tile_m: tileM, texel_mm: +(tileM / 1024 * 1000).toFixed(2) };
  const tb = new THREE.Box3().setFromObject(table); const topY = tb.max.y; // desk top height
  const lamp = lampG.scene; lamp.name = 'vintage_oil_lamp (Poly Haven CC0)'; enableShadows(lamp); root.add(lamp);
  // R1: native lamp is 0.80 m tall (a porcelain table lamp ~0.8 m next to a 0.30 m sheet): scale to 0.48 m (lampScale 0.6) = a plausible desk oil lamp.
  lamp.scale.setScalar(lampScale); lamp.updateMatrixWorld(true);
  // R1: chimney glass was an opaque dark glossy rod with no visible flame. Make it clear, faintly smoked glass (transmissive-looking alpha blend,
  // no depth write, fresnel-ish spec from env map) and the flame an additive emissive card so it reads inside the glass.
  let flameMesh = null;
  lamp.traverse((c) => {
    if (!c.isMesh) return; const n = (c.material?.name || c.name || '').toLowerCase();
    if (n.includes('glass')) {
      c.material = new THREE.MeshPhysicalMaterial({ color: 0xdfe6e2, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2, ior: 1.5, specularIntensity: 1 });
      c.material.name = 'lamp_glass_clear_r1'; c.castShadow = false; c.renderOrder = 3;
    } else if (n.includes('flame')) {
      flameMesh = c; const old = c.material;
      c.material = new THREE.MeshBasicMaterial({ map: old.emissiveMap || old.map || null, color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
      c.material.name = 'lamp_flame_r1'; c.castShadow = false; c.receiveShadow = false; c.renderOrder = 2;
    }
  });
  const flameBox = flameMesh ? new THREE.Box3().setFromObject(flameMesh) : null;
  const stat = statG.scene; stat.name = 'stationery_supplies (Poly Haven CC0)'; enableShadows(stat); root.add(stat);
  // placement on the desk top (table centre assumed at origin by the asset; verified from the bounding box)
  const tc = tb.getCenter(new THREE.Vector3());
  lamp.position.set(tc.x - 0.62, topY, tc.z - 0.06); lamp.rotation.y = 0.5;
  stat.position.set(tc.x + 0.55, topY, tc.z + 0.02); stat.rotation.y = -0.35;

  // the sheet: CC0 Paper001 maps + canvas-typeset text; gently bowed, with thickness edge
  const paperMat = await kit.pbr('paper001', { color: 0xffffff, roughness: 0.85, extra: { side: THREE.FrontSide } });
  const colorImg = paperMat.map.image;
  const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = Math.round(2048 * paperSize[1] / paperSize[0]);
  typesetAgreement(canvas, colorImg, seed);
  const mapTex = new THREE.CanvasTexture(canvas); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 8; mapTex.generateMipmaps = true; mapTex.minFilter = THREE.LinearMipmapLinearFilter;
  const nrm = paperMat.normalMap.clone(); nrm.repeat.set(paperSize[0] / 0.35, paperSize[1] / 0.35); nrm.needsUpdate = true;
  const rgh = paperMat.roughnessMap.clone(); rgh.repeat.copy(nrm.repeat); rgh.needsUpdate = true;
  const sheetMat = new THREE.MeshPhysicalMaterial({ map: mapTex, normalMap: nrm, roughnessMap: rgh, roughness: 0.9, metalness: 0, specularIntensity: 0.25 }); sheetMat.normalScale.set(0.6, 0.6);
  sheetMat.userData = { textureSet: 'paper001', license: 'CC0 ambientCG Paper001 (+ procedural typeset canvas)' };
  const sg = new THREE.PlaneGeometry(paperSize[0], paperSize[1], 48, 64); sg.rotateX(-Math.PI / 2);
  const sp = sg.attributes.position; const r = mulberry32(seed);
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i); const u = x / paperSize[0], v = z / paperSize[1]; sp.setY(i, 0.0002 + 0.0022 * (u * u * 1.2) + 0.0018 * Math.pow(Math.abs(v) * 2, 3) * 0.6 + 0.0006 * Math.sin(v * 9 + u * 3)); }
  sg.computeVertexNormals();
  const sheet = new THREE.Mesh(sg, sheetMat); sheet.name = 'agreement_sheet'; sheet.castShadow = true; sheet.receiveShadow = true;
  sheet.position.set(tc.x - 0.05, topY + 0.0026, tc.z + 0.02); sheet.rotation.y = 0.13; root.add(sheet);
  // a second blank sheet and a blotter under it for contact depth
  const under = new THREE.Mesh(new THREE.BoxGeometry(paperSize[0] + 0.03, 0.0022, paperSize[1] + 0.02), new THREE.MeshStandardMaterial({ color: 0xcfc4a6, roughness: 0.95 }));
  under.position.set(sheet.position.x + 0.012, topY + 0.0011, sheet.position.z - 0.01); under.rotation.y = 0.2; under.castShadow = under.receiveShadow = true; root.add(under);
  sheet.userData.paperSize = paperSize; sheet.userData.canvas = canvas;

  // lamp flame light (warm) + night hook
  const flamePos = flameBox ? new THREE.Vector3(lamp.position.x, topY + (flameBox.min.y + flameBox.max.y) / 2 - 0, lamp.position.z) : new THREE.Vector3(lamp.position.x, topY + 0.52 * lampScale / 0.6, lamp.position.z);
  const lampL = new THREE.PointLight(0xffb15a, lampLight ? 1.3 : 0, 5, 2); lampL.position.copy(flamePos); lampL.castShadow = false; root.add(lampL);
  root.userData.setNight = (f) => { lampL.intensity = 4 * f + (lampLight ? 1.3 : 0) * (1 - f); };
  root.userData.parts = { table, lamp, stationery: stat, sheet, lampLight: lampL };
  root.userData.info = { table_top_y_m: topY, table_bbox_scaled_m: tb.getSize(new THREE.Vector3()).toArray(), sheet_m: paperSize, table_scale: tableScale, table_native_height_m: 0.5488, sheet_canvas_px: [canvas.width, canvas.height], font_stack: FONT,
    text_source: 'Published Munich Agreement (29 Sep 1938) English text; German title block layout from RGBl 1938 II Nr. 49 p. 853', signatures: 'abstract seeded strokes' };
  return root;
}
export default buildMunichDesk;
