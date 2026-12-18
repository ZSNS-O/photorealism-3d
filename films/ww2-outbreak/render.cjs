// Capture deterministic frames (WebGL2 canvas + HTML title overlays) from index.html with headless Chromium.
// usage: node render.cjs --out DIR [--start F --end F] [--fps 24] [--width 1280 --height 720] [--times 0,10,20] [--captions]
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2), args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '1';
const ROOT = path.resolve(__dirname, '../..');
const fps = +(args.fps || 24), W = +(args.width || 1280), H = +(args.height || 720);
const out = path.resolve(args.out || 'frames'); fs.mkdirSync(out, { recursive: true });
let frames;
if (args.times) frames = args.times.split(',').map((t) => Math.round(+t * fps));
else { const s = +(args.start || 0), e = +(args.end || 122 * fps); frames = Array.from({ length: e - s }, (_, i) => s + i); }
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver')) errors.push(m.text()); });
  const rel = path.relative(ROOT, __dirname).split(path.sep).join('/');
  await page.goto(`http://127.0.0.1:${server.address().port}/${rel}/index.html?render=1&width=${W}&height=${H}${args.captions ? '&captions=1' : ''}`);
  await page.waitForFunction('window.sceneReady === true', null, { timeout: 180000 }).catch((e) => { throw new Error(e + '\n' + errors.join('\n')); });
  const meta = [];
  for (const f of frames) {
    const t0 = Date.now();
    const info = await page.evaluate((t) => window.renderFrame(t), f / fps);
    if (errors.length || !info.webgl2) throw new Error('render failed: ' + errors.join('\n'));
    await page.screenshot({ path: path.join(out, `${String(f).padStart(6, '0')}.png`), timeout: 300000 });
    meta.push({ frame: f, ms: Date.now() - t0, shot: info.shot });
    if (f % 48 === 0 || args.times) console.log(`frame ${f} t=${(f / fps).toFixed(2)} ${info.shot} ${Date.now() - t0}ms`);
  }
  fs.writeFileSync(path.join(out, `manifest-${frames[0]}-${frames[frames.length - 1]}.json`), JSON.stringify({ fps, W, H, renderer: 'Three.js r170 WebGL2 (ANGLE SwiftShader, headless Chromium)', frames: meta }, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
