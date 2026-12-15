// Deterministic WebGL2 frame capture of scene/index.html (Three.js r170) with headless Chromium (ANGLE/SwiftShader).
// usage: node render.cjs --out DIR [--start S --end E (end exclusive, frames)] [--frames 0,100,...] [--fps 24] [--width 480 --height 270] [--ss 1]
// Page errors, console errors and a non-WebGL2 context are fatal. A per-range manifest (frame, shot, timings, graphic boxes) is written next to the PNGs.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.concat([[x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : '1']]) : a), []));
const ROOT = path.resolve(__dirname, '../..');
const sceneDir = args.scenedir || 'scene';   // 'scene' is the production scene; another sibling dir can be rendered for before/after measurements
const fps = +(args.fps || 24), W = +(args.width || 480), H = +(args.height || 270), ss = +(args.ss || 1);
if (!args.out) { console.error('--out DIR required'); process.exit(2); }
const out = path.resolve(args.out);
fs.mkdirSync(out, { recursive: true });
let frames;
if (args.frames) frames = args.frames.split(',').map(Number);
else { const s = +(args.start || 0), e = +(args.end || 1440); frames = Array.from({ length: e - s }, (_, i) => s + i); }

const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.cjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const launchArgs = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ args: launchArgs });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push('request failed: ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  await page.goto(`http://127.0.0.1:${server.address().port}/${path.relative(ROOT, __dirname).split(path.sep).join('/')}/${sceneDir}/index.html?width=${W}&height=${H}&ss=${ss}${args.spin ? '&spin=' + args.spin : ''}${args.noprobe ? '&noprobe=1' : ''}${args.nogfx ? '&nogfx=1' : ''}${args.nostar ? '&nostar=1' : ''}${args.nosky ? '&nosky=1' : ''}${args.noglow ? '&noglow=1' : ''}`);
  await page.waitForFunction('window.sceneReady === true', null, { timeout: 120000 }).catch((e) => { throw new Error('scene did not become ready: ' + e.message + '\n' + errors.join('\n')); });
  const glInfo = await page.evaluate(() => window.glInfo);
  if (!glInfo.webgl2) throw new Error('WebGL2 context not available');
  const meta = [];
  for (const f of frames) {
    const t0 = Date.now();
    const info = await page.evaluate((fr) => window.renderFrame(fr), f);
    if (errors.length || !info.webgl2) throw new Error('render failed at frame ' + f + ': ' + errors.join('\n'));
    await page.screenshot({ path: path.join(out, `${String(f).padStart(6, '0')}.png`), clip: { x: 0, y: 0, width: W, height: H }, timeout: 300000 });
    meta.push({ ms: Date.now() - t0, ...info });
    if (f % 48 === 0) console.log(`frame ${f} t=${(f / fps).toFixed(2)} shot=${info.shot} ${Date.now() - t0}ms`);
  }
  fs.writeFileSync(path.join(out, `manifest-${frames[0]}-${frames[frames.length - 1]}.json`), JSON.stringify({ fps, W, H, ss, renderer: 'Three.js r' + glInfo.three + ' WebGL2', gl: glInfo, chromium: browser.version(), launchArgs, node: process.version, frames: meta }));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
