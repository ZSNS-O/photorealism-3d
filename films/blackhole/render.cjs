// Capture deterministic WebGL2 frames from scene/index.html with headless Chromium.
// usage: node render.cjs --out DIR [--start S --end E] [--fps 24] [--width 1280 --height 720] [--ss 1] [--times 0,10,20]
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.concat([[x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : '1']]) : a), []));
const ROOT = path.resolve(__dirname, '../..');
const fps = +(args.fps || 24), W = +(args.width || 1280), H = +(args.height || 720), ss = +(args.ss || 1);
const out = path.resolve(args.out);
fs.mkdirSync(out, { recursive: true });
let frames;
if (args.times) frames = args.times.split(',').map((t) => Math.round(+t * fps));
else { const s = +(args.start || 0), e = +(args.end || 1440); frames = Array.from({ length: e - s }, (_, i) => s + i); }

const types = { '.js': 'text/javascript', '.html': 'text/html', '.cjs': 'text/javascript' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/${path.relative(ROOT, __dirname).split(path.sep).join('/')}/scene/index.html?width=${W}&height=${H}&ss=${ss}`);
  await page.waitForFunction('window.sceneReady === true', null, { timeout: 120000 });
  const meta = [];
  for (const f of frames) {
    const t0 = Date.now();
    const info = await page.evaluate((t) => window.renderFrame(t), f / fps);
    if (errors.length || !info.webgl2) throw new Error('render failed: ' + errors.join('\n'));
    await page.screenshot({ path: path.join(out, `${String(f).padStart(6, '0')}.png`), clip: { x: 0, y: 0, width: W, height: H }, timeout: 300000 });
    meta.push({ frame: f, ms: Date.now() - t0, ...info });
    if (f % 24 === 0 || args.times) console.log(`frame ${f} t=${(f / fps).toFixed(2)} r=${info.r.toFixed(3)} ${Date.now() - t0}ms`);
  }
  fs.writeFileSync(path.join(out, `manifest-${frames[0]}-${frames[frames.length - 1]}.json`), JSON.stringify({ fps, W, H, ss, renderer: 'Three.js r170 WebGL2 (ANGLE SwiftShader)', frames: meta }, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
