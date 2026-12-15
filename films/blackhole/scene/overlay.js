// Documentary graphics drawn as HTML over the WebGL canvas (captured with the page screenshot).
// Fonts: Inter and JetBrains Mono (SIL OFL, installed system fonts).
const css = `
#ov{position:fixed;inset:0;pointer-events:none;font-family:Inter,sans-serif;color:#f1ece4;font-size:calc(var(--s)*1px)}
#ov .title{position:absolute;left:8%;right:8%;top:60%;text-align:center;font-family:'Inter Display',Inter;font-weight:300;font-size:4.2em;letter-spacing:.02em;text-shadow:0 0 .6em rgba(0,0,0,.8)}
#ov .title b{display:block;font-weight:600;font-size:.32em;letter-spacing:.45em;color:#e0a96d;margin-bottom:1.2em}
#ov .chap{position:absolute;left:5.5%;top:8%;display:flex;align-items:center;gap:.9em}
#ov .chap .n{font-family:'JetBrains Mono';font-size:1.25em;color:#e0a96d;border:1px solid rgba(224,169,109,.8);padding:.25em .5em}
#ov .chap .t{font-family:'Inter Display',Inter;font-weight:500;font-size:1.6em;letter-spacing:.14em;text-transform:uppercase}
#ov .card{position:absolute;left:5.5%;bottom:24%;max-width:34%;font-weight:400;font-size:1.45em;line-height:1.3;padding-left:.8em;border-left:3px solid #e0a96d;text-shadow:0 0 .5em #000}
#ov .card.big{left:0;right:0;max-width:none;bottom:auto;top:44%;text-align:center;border:0;font-family:'Inter Display';font-weight:200;font-size:4.5em;letter-spacing:.3em;text-transform:uppercase}
#ov .mark{position:absolute;transform:translate(-50%,-50%)}
#ov .mark .dot{position:absolute;left:-.3em;top:-.3em;width:.6em;height:.6em;border-radius:50%;background:#e0a96d;box-shadow:0 0 .6em #e0a96d}
#ov .mark .ring{position:absolute;left:-1.6em;top:-1.6em;width:3.2em;height:3.2em;border-radius:50%;border:1.5px solid rgba(224,169,109,.9)}
#ov .mark .lbl{position:absolute;white-space:nowrap;font-size:1.15em;font-weight:500;text-shadow:0 0 .4em #000}
#ov .mark .lbl i{display:block;font-style:normal;font-weight:300;font-size:.78em;color:#d9cfc2}
#ov svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#ov .clocks{position:absolute;right:5.5%;top:12%;display:flex;flex-direction:column;gap:1.2em;text-align:right}
#ov .clk .k{font-size:.85em;letter-spacing:.22em;text-transform:uppercase;color:#e0a96d}
#ov .clk .v{font-family:'JetBrains Mono';font-size:2.6em;font-weight:300}
#ov .hud{position:absolute;right:5.5%;top:10%;text-align:right;font-family:'JetBrains Mono'}
#ov .hud .row{margin-bottom:.7em}
#ov .hud .k{font-family:Inter;font-size:.8em;letter-spacing:.22em;color:#e0a96d}
#ov .hud .v{font-size:2.3em;font-weight:300}
#ov .hud .bar{width:14em;height:.35em;background:rgba(255,255,255,.15);margin-left:auto;margin-top:.4em}
#ov .hud .bar div{height:100%;background:#e0a96d}
#ov .banner{position:absolute;left:0;right:0;top:45%;text-align:center;font-family:'Inter Display';font-weight:300;font-size:3.4em;letter-spacing:.35em;text-transform:uppercase;text-shadow:0 0 1em rgba(255,140,60,.8)}
#ov .end{position:absolute;left:0;right:0;top:38%;text-align:center}
#ov .end .a{font-family:'Inter Display';font-weight:200;font-size:5em;letter-spacing:.4em}
#ov .end .b{font-size:1.5em;font-weight:300;margin-top:.6em;color:#d9cfc2}
#ov .end .c{font-size:.85em;margin-top:5em;color:#9c948a;letter-spacing:.08em}
`;
let root;
export function initOverlay(W, H) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'ov'; root.style.setProperty('--s', (H / 1080 * 26).toFixed(2));
  document.body.appendChild(root);
}
const fmt = (x) => { const s = Math.max(0, x); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`; };

// project world point -> pixel using the same pinhole model as the shader
export function updateOverlay(o, cam, W, H) {
  const project = (p) => {
    const v = p.map((x, i) => x - cam.pos[i]);
    const z = v[0] * cam.f[0] + v[1] * cam.f[1] + v[2] * cam.f[2];
    if (z <= 0) return null;
    const x = (v[0] * cam.r[0] + v[1] * cam.r[1] + v[2] * cam.r[2]) / (z * cam.tan * (W / H));
    const y = (v[0] * cam.u[0] + v[1] * cam.u[1] + v[2] * cam.u[2]) / (z * cam.tan);
    return [(x + 1) / 2 * W, (1 - (y + 1) / 2) * H];
  };
  let h = '';
  const op = (a) => `opacity:${Math.max(0, Math.min(1, a)).toFixed(3)}`;
  if (o.title && o.title.a > 0) h += `<div class="title" style="${op(o.title.a)}"><b>A short documentary</b>${o.title.text}</div>`;
  if (o.chapter && o.chapter.a > 0) h += `<div class="chap" style="${op(o.chapter.a)}"><span class="n">${o.chapter.n}</span><span class="t">${o.chapter.text}</span></div>`;
  if (o.card && o.card.a > 0) h += `<div class="card${o.card.big ? ' big' : ''}" style="${op(o.card.a)}">${o.card.text}</div>`;
  if (o.banner && o.banner.a > 0) h += `<div class="banner" style="${op(o.banner.a)}">${o.banner.text}</div>`;
  if (o.marks) {
    let lines = '';
    for (const m of o.marks) {
      if (m.a <= 0) continue;
      const q = project(m.p); if (!q) continue;
      const dx = (m.dx ?? 1) * W * 0.11, dy = (m.dy ?? -1) * H * 0.09;
      const lx = q[0] + dx, ly = q[1] + dy;
      lines += `<polyline points="${q[0]},${q[1]} ${lx},${ly} ${lx + (m.dx ?? 1) * W * 0.02},${ly}" fill="none" stroke="rgba(224,169,109,.85)" stroke-width="1.5" style="${op(m.a)}"/>`;
      h += `<div class="mark" style="left:${q[0]}px;top:${q[1]}px;${op(m.a)}"><div class="dot"></div>${m.ring ? '<div class="ring"></div>' : ''}</div>`;
      const anchor = (m.dx ?? 1) > 0 ? `left:${lx + W * 0.028}px` : `right:${W - lx + W * 0.028}px`;
      h += `<div class="mark" style="transform:none;${anchor};top:${ly - H * 0.022}px;${op(m.a)}"><div class="lbl" style="position:static">${m.text}${m.sub ? `<i>${m.sub}</i>` : ''}</div></div>`;
    }
    h += `<svg viewBox="0 0 ${W} ${H}">${lines}</svg>`;
  }
  if (o.clocks && o.clocks.a > 0) h += `<div class="clocks" style="${op(o.clocks.a)}">
      <div class="clk"><div class="k">Your clock</div><div class="v">${fmt(o.clocks.you)}</div></div>
      <div class="clk"><div class="k">Your clock, seen from far away</div><div class="v">${fmt(o.clocks.seen)}</div></div></div>`;
  if (o.hud && o.hud.a > 0) h += `<div class="hud" style="${op(o.hud.a)}">
      <div class="row"><div class="k">DISTANCE TO CENTRE</div><div class="v">${o.hud.dist.toFixed(2)} r<sub>s</sub></div></div>
      <div class="row"><div class="k">SPEED</div><div class="v">${(Math.min(o.hud.speed, 1) * 100).toFixed(1)}% c</div></div>
      <div class="row"><div class="k">EVENT HORIZON</div><div class="bar"><div style="width:${(o.hud.bar * 100).toFixed(1)}%"></div></div></div></div>`;
  if (o.countdown && o.countdown.a > 0) h += `<div class="hud" style="${op(o.countdown.a)}">
      <div class="row"><div class="k">TIME TO SINGULARITY · YOUR CLOCK</div><div class="v">${fmt(o.countdown.left)}</div></div></div>`;
  if (o.end && o.end.a > 0) h += `<div class="end" style="${op(o.end.a)}"><div class="a">SINGULARITY</div><div class="b">Where our physics breaks down.</div>
      <div class="c" style="${op(o.end.credit)}">Rendered with Three.js / WebGL2 · Light paths traced through Schwarzschild spacetime · Interior view illustrative</div></div>`;
  root.innerHTML = h;
}
