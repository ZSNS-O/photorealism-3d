// Documentary graphics drawn as HTML over the WebGL canvas (captured with the page screenshot).
// Fonts: Inter and JetBrains Mono (SIL OFL, installed system fonts).
// Layout contract: every graphic stays above CAPTION_TOP (fraction of frame height); the burned/soft caption band is below it.
export const CAPTION_TOP = 0.80;
const css = `
#ov{position:fixed;inset:0;pointer-events:none;font-family:Inter,sans-serif;color:#f1ece4;font-size:calc(var(--s)*1px)}
#ov .tag{position:absolute;right:3%;top:3%;font-family:'JetBrains Mono',monospace;font-size:.62em;letter-spacing:.2em;color:#e0a96d;border:1px solid rgba(224,169,109,.55);padding:.3em .7em;background:rgba(0,0,0,.35)}
#ov .title{position:absolute;left:8%;right:8%;top:63%;text-align:center;font-family:'Inter Display',Inter;font-weight:300;font-size:3.0em;letter-spacing:.02em;line-height:1.15;text-shadow:0 0 .6em rgba(0,0,0,.85)}
#ov .title b{display:block;font-weight:600;font-size:.3em;letter-spacing:.45em;color:#e0a96d;margin-bottom:1.1em}
#ov .chap{position:absolute;left:5.5%;top:8%;display:flex;align-items:center;gap:.9em}
#ov .chap .n{font-family:'JetBrains Mono';font-size:1.25em;color:#e0a96d;border:1px solid rgba(224,169,109,.8);padding:.25em .5em}
#ov .chap .t{font-family:'Inter Display',Inter;font-weight:500;font-size:1.6em;letter-spacing:.14em;text-transform:uppercase;text-shadow:0 0 .5em #000}
#ov .card{position:absolute;left:5.5%;bottom:24%;max-width:36%;font-weight:400;font-size:1.45em;line-height:1.3;padding:.35em .8em;border-left:3px solid #e0a96d;background:linear-gradient(90deg,rgba(0,0,0,.62),rgba(0,0,0,.35));text-shadow:0 0 .5em #000,0 0 .2em #000}
#ov .card i{display:block;font-style:normal;font-weight:300;font-size:.78em;color:#d9cfc2;margin-top:.25em}
#ov .card.big{left:0;right:0;max-width:none;bottom:auto;top:44%;text-align:center;border:0;padding:0;background:none;font-family:'Inter Display';font-weight:200;font-size:4.5em;letter-spacing:.3em;text-transform:uppercase}
#ov .mark{position:absolute;transform:translate(-50%,-50%)}
#ov .mark .dot{position:absolute;left:-.3em;top:-.3em;width:.6em;height:.6em;border-radius:50%;background:#e0a96d;box-shadow:0 0 .6em #e0a96d}
#ov .mark .ring{position:absolute;left:-1.6em;top:-1.6em;width:3.2em;height:3.2em;border-radius:50%;border:1.5px solid rgba(224,169,109,.9)}
#ov .lblw{position:absolute}
#ov .lbl{white-space:nowrap;font-size:1.15em;font-weight:500;background:rgba(0,0,0,.45);padding:.15em .5em;text-shadow:0 0 .4em #000,0 0 .15em #000}
#ov .lbl i{display:block;font-style:normal;font-weight:300;font-size:.78em;color:#d9cfc2}
#ov svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#ov .clocks{position:absolute;right:5.5%;top:12%;display:flex;flex-direction:column;gap:1.2em;text-align:right;text-shadow:0 0 .5em #000}
#ov .clk .k{font-size:.85em;letter-spacing:.22em;text-transform:uppercase;color:#e0a96d}
#ov .clk .v{font-family:'JetBrains Mono';font-size:2.6em;font-weight:300}
#ov .hud{position:absolute;right:4%;top:12%;text-align:right;font-family:'JetBrains Mono';text-shadow:0 0 .5em #000;background:rgba(0,0,0,.5);padding:.6em .9em .1em}
#ov .hud .row{margin-bottom:.7em}
#ov .hud .k{font-family:Inter;font-size:.8em;letter-spacing:.22em;color:#e0a96d}
#ov .hud .v{font-size:2.3em;font-weight:300}
#ov .hud .s{font-family:Inter;font-size:.75em;color:#d9cfc2}
#ov .hud .bar{width:14em;height:.35em;background:rgba(255,255,255,.15);margin-left:auto;margin-top:.4em}
#ov .hud .bar div{height:100%;background:#e0a96d}
#ov .banner{position:absolute;left:0;right:0;top:45%;text-align:center;font-family:'Inter Display';font-weight:300;font-size:3.0em;letter-spacing:.35em;text-transform:uppercase;text-shadow:0 0 1em rgba(255,140,60,.8)}
#ov .end{position:absolute;left:0;right:0;top:9%;text-align:center}
#ov .end .a{font-family:'Inter Display';font-weight:200;font-size:4.6em;letter-spacing:.35em;padding-left:.35em}
#ov .end .b{font-size:1.4em;font-weight:300;margin-top:.5em;color:#d9cfc2}
#ov .disc{position:absolute;left:8%;right:8%;top:42%;display:flex;gap:3%;font-size:.95em;line-height:1.4}
#ov .disc div{flex:1;border-top:2px solid #e0a96d;padding-top:.6em;color:#d9cfc2}
#ov .disc b{display:block;font-size:.85em;letter-spacing:.25em;color:#e0a96d;margin-bottom:.4em}
#ov .disc .c{position:absolute}
#ov .credit{position:absolute;left:8%;right:8%;top:68%;font-size:.7em;color:#9c948a;letter-spacing:.08em;text-align:center}
`;
let root;
export function initOverlay(W, H) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'ov'; root.style.setProperty('--s', (H / 1080 * 26).toFixed(2));
  document.body.appendChild(root);
}
const fmt = (x) => { const s = Math.max(0, x); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
const two = (t) => { const [a, b] = String(t).split('|'); return b ? `${a}<i>${b}</i>` : a; };

export function updateOverlay(o, cam, W, H) {
  const project = (p) => {
    const v = p.map((x, i) => x - cam.pos[i]);
    const z = v[0] * cam.f[0] + v[1] * cam.f[1] + v[2] * cam.f[2];
    if (z <= 0) return null;
    const x = (v[0] * cam.r[0] + v[1] * cam.r[1] + v[2] * cam.r[2]) / (z * cam.tan * (W / H));
    const y = (v[0] * cam.u[0] + v[1] * cam.u[1] + v[2] * cam.u[2]) / (z * cam.tan);
    return [(x + 1) / 2 * W, (1 - (y + 1) / 2) * H];
  };
  const maxY = H * (CAPTION_TOP - 0.035);
  let h = '', lines = '';
  const op = (a) => `opacity:${Math.max(0, Math.min(1, a)).toFixed(3)}`;
  if (o.tag) h += `<div class="tag" style="opacity:.9">${o.tag}</div>`;
  if (o.title && o.title.a > 0) h += `<div class="title" style="${op(o.title.a)}"><b>A SHORT DOCUMENTARY</b>${o.title.text}</div>`;
  if (o.chapter && o.chapter.a > 0) h += `<div class="chap" style="${op(o.chapter.a)}"><span class="n">${o.chapter.n}</span><span class="t">${o.chapter.text}</span></div>`;
  if (o.card && o.card.a > 0) h += `<div class="card${o.card.big ? ' big' : ''}" style="${op(o.card.a)}${o.card.w ? `;max-width:${o.card.w}%` : ''}">${two(o.card.text)}</div>`;
  if (o.banner && o.banner.a > 0) h += `<div class="banner" style="${op(o.banner.a)}">${o.banner.text}</div>`;
  if (o.marks) {
    for (const m of o.marks) {
      if (m.a <= 0) continue;
      const q = m.s ? [m.s[0] * W, m.s[1] * H] : project(m.p); if (!q) continue;
      const dx = (m.dx ?? 1) * W * 0.11, dy = (m.dy ?? -1) * H * 0.09;
      const lx = q[0] + dx, ly = Math.min(q[1] + dy, maxY - H * 0.03);
      lines += `<polyline points="${q[0]},${q[1]} ${lx},${ly} ${lx + (m.dx ?? 1) * W * 0.02},${ly}" fill="none" stroke="rgba(224,169,109,.85)" stroke-width="1.5" style="${op(m.a)}"/>`;
      h += `<div class="mark" style="left:${q[0]}px;top:${q[1]}px;${op(m.a)}"><div class="dot"></div>${m.ring ? '<div class="ring"></div>' : ''}</div>`;
      const anchor = (m.dx ?? 1) > 0 ? `left:${lx + W * 0.028}px` : `right:${W - lx + W * 0.028}px`;
      h += `<div class="lblw" style="${anchor};top:${ly - H * 0.022}px;${op(m.a)}"><div class="lbl">${m.text}${m.sub ? `<i>${m.sub}</i>` : ''}</div></div>`;
    }
  }
  if (o.rings) {
    for (const rg of o.rings) {
      if (rg.a <= 0) continue;
      const pts = []; let ok = true;
      for (let i = 0; i <= 120; i++) { const th = i / 120 * Math.PI * 2; const q = project([rg.r * Math.cos(th), 0, rg.r * Math.sin(th)]); if (!q) { ok = false; break; } pts.push(q.map((x) => x.toFixed(1)).join(',')); }
      if (!ok) continue;
      lines += `<polyline points="${pts.join(' ')}" fill="none" stroke="rgba(224,169,109,.95)" stroke-width="1.5" ${rg.dash ? 'stroke-dasharray="6 5"' : ''} style="${op(rg.a)}"/>`;
      const q0 = project([rg.r * Math.cos(rg.ang), 0, rg.r * Math.sin(rg.ang)]);
      if (q0) {
        const dxs = Math.cos(rg.ang) >= 0 ? 1 : -1, lx = q0[0] + dxs * W * 0.1, ly = Math.min(q0[1] + (Math.sin(rg.ang) >= 0 ? 1 : -1) * H * 0.12, maxY - H * 0.03);
        lines += `<polyline points="${q0[0]},${q0[1]} ${lx},${ly} ${lx + dxs * W * 0.02},${ly}" fill="none" stroke="rgba(224,169,109,.85)" stroke-width="1.5" style="${op(rg.a)}"/>`;
        const anchor = dxs > 0 ? `left:${lx + W * 0.028}px` : `right:${W - lx + W * 0.028}px`;
        h += `<div class="lblw" style="${anchor};top:${ly - H * 0.022}px;${op(rg.a)}"><div class="lbl">${rg.label}${rg.sub ? `<i>${rg.sub}</i>` : ''}</div></div>`;
      }
    }
  }
  h += `<svg viewBox="0 0 ${W} ${H}">${lines}</svg>`;
  if (o.clocks && o.clocks.a > 0) h += `<div class="clocks" style="${op(o.clocks.a)}">
      <div class="clk"><div class="k">Your clock</div><div class="v">${fmt(o.clocks.you)}</div></div>
      <div class="clk"><div class="k">Your clock, seen from far away</div><div class="v">${fmt(o.clocks.seen)}</div></div></div>`;
  if (o.hud && o.hud.a > 0) h += `<div class="hud" style="${op(o.hud.a)}">
      <div class="row"><div class="k">DISTANCE TO CENTRE</div><div class="v">${o.hud.dist.toFixed(2)} r<sub>s</sub></div></div>
      <div class="row"><div class="k">SPEED (VS. LOCAL STATIC OBSERVER)</div><div class="v">${(Math.min(o.hud.speed, 1) * 100).toFixed(1)}% c</div></div>
      <div class="row"><div class="k">EVENT HORIZON</div><div class="bar"><div style="width:${(o.hud.bar * 100).toFixed(1)}%"></div></div></div></div>`;
  if (o.countdown && o.countdown.a > 0) h += `<div class="hud" style="${op(o.countdown.a)}">
      <div class="row"><div class="k">TIME TO SINGULARITY · YOUR CLOCK</div><div class="v">${fmt(o.countdown.left)}</div><div class="s">Sagittarius A*-sized hole, free fall · film time compressed</div></div></div>`;
  if (o.end && o.end.a > 0) {
    h += `<div class="end" style="${op(o.end.a)}"><div class="a">SINGULARITY</div><div class="b">Where known physics breaks down.</div></div>`;
    if (o.end.disc > 0) h += `<div class="disc" style="${op(o.end.disc)}">
      <div><b>COMPUTED</b>Light paths through Schwarzschild spacetime · gravitational and Doppler shift of the disk · aberration for the falling camera · tidal stretch scaling ~1/r³</div>
      <div><b>ILLUSTRATIVE</b>Star surface, supernova and galaxy · disk turbulence and brightness · the view inside the horizon · time compression · the probe standing in for a person</div></div>
      <div class="credit" style="${op(o.end.disc)}">Rendered with Three.js and WebGL2</div>`;
  }
  root.innerHTML = h;
  // Report every visible graphic's bounding box (fractions of the frame) so the caption-collision check is measured, not assumed.
  const rects = [];
  const push = (el, k) => {
    const cs = getComputedStyle(el); let op = parseFloat(el.style.opacity || cs.opacity); if (!(op > 0.05)) return;
    const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return;
    rects.push({ k, x0: +(b.left / W).toFixed(4), y0: +(b.top / H).toFixed(4), x1: +(b.right / W).toFixed(4), y1: +(b.bottom / H).toFixed(4), op: +op.toFixed(2) });
  };
  for (const el of root.children) { if (el.tagName.toLowerCase() === 'svg') { for (const p of el.children) push(p, 'svg-' + p.tagName); } else push(el, el.className || el.tagName); }
  return rects;
}
