/* A wig drawn from three choices: colour, length, texture. The same function
   draws list icons, the live preview and the picture on the shared summary. */
export const COLORS = { black: ['שחור', '#3d343c'], dark: ['חום כהה', '#5c4036'], brown: ['חום', '#805845'], chestnut: ['ערמוני', '#a0603f'], honey: ['דבש', '#c39058'], blonde: ['בלונד', '#deba7c'], red: ['ג׳ינג׳י', '#bd6040'], gray: ['אפור', '#aaa3aa'] };
export const LENS = { short: ['קצר', 64], bob: ['קארה', 80], mid: ['בינוני', 101], long: ['ארוך', 125] };
export const WAVES = { straight: ['חלק', .25, .1], wavy: ['גלי', 2.3, .17], curly: ['מתולתל', 3.5, .36] };
export const wigName = w => w.label || `${(COLORS[w.color] || COLORS.brown)[0]}, ${(LENS[w.len] || LENS.long)[0]}`;
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (c, to, k) => `rgb(${c.map((v, i) => Math.round(v + (to[i] - v) * k)).join(',')})`;
const W = [255, 255, 255], B = [45, 25, 50];
export const spec = w => { const t = WAVES[w.wave] || WAVES.straight; return { rgb: rgb((COLORS[w.color] || COLORS.brown)[1]), end: (LENS[w.len] || LENS.long)[1], amp: t[1], freq: t[2] }; };

function shapes(s, ph) {
  const N = 44, top = 17, f = n => n.toFixed(1);
  const pt = (side, frac, i) => {
    const t = i / N, y = top + t * (s.end - top);
    const out = y < 50 ? 31 * Math.sqrt(Math.max(0, 1 - ((50 - y) / 33) ** 2)) : 31 + (y - 50) * .04;
    const inn = y < 27 ? 0 : y < 50 ? 17 * Math.sqrt(Math.max(0, 1 - ((50 - y) / 23) ** 2)) : 17 - Math.min(5, (y - 50) * .12);
    const tip = Math.max(0, (t - .82) / .18), mid = (out + inn) / 2;
    let x = inn + (out - inn) * frac; x += (mid - x) * tip * tip * .7;
    const g = Math.min(1, Math.max(0, (y - 40) / 25));
    x += g * (s.amp * Math.sin((y - 40) * s.freq + ph * .6) + (y - 40) * .018 * Math.sin(ph));
    return `${f(60 + side * x)} ${f(y)}`;
  };
  const line = (side, frac) => 'M' + Array.from({ length: N + 1 }, (_, i) => pt(side, frac, i)).join('L');
  const panel = side => {
    const a = []; for (let i = 0; i <= N; i++) a.push(pt(side, 1, i)); for (let i = N; i >= 0; i--) a.push(pt(side, 0, i));
    return 'M' + a.join('L') + 'Z';
  };
  return { l: panel(-1), r: panel(1), s: [-1, 1].flatMap(d => [.12, .28, .44, .6, .75, .9].map(k => line(d, k))), back: `M32 50Q32 20 60 18Q88 20 88 50L87 ${f(Math.min(96, Math.max(62, s.end - 9)))}Q60 ${f(Math.min(102, s.end - 3))} 33 ${f(Math.min(96, Math.max(62, s.end - 9)))}Z` };
}
const tones = c => ({ hi: mix(c, W, .3), mid: mix(c, W, 0), lo: mix(c, B, .3), deep: mix(c, B, .48), line: mix(c, W, .5) });
let gid = 0;
export function wigSVG(w, s = spec(w), ph = .4) {
  const p = shapes(s, ph), t = tones(s.rgb), g = 'g' + ++gid;
  return `<svg class="wig" viewBox="14 8 92 126" aria-hidden="true"><defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="16" x2="0" y2="${s.end.toFixed(1)}"><stop offset="0" stop-color="${t.mid}"/><stop offset=".2" stop-color="${t.hi}"/><stop offset=".45" stop-color="${t.mid}"/><stop offset=".72" stop-color="${t.hi}"/><stop offset="1" stop-color="${t.lo}"/></linearGradient>
<linearGradient id="${g}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdf3f0"/><stop offset="1" stop-color="#ecd2cf"/></linearGradient></defs>
<path class="w-back" d="${p.back}" fill="${t.deep}"/>
<path d="M53 64v17q0 8-13 12-10 3-11 13h62q-1-10-11-13-13-4-13-12V64z" fill="url(#${g}s)"/><path d="M53 70q7 8 14 0v7q-7 6-14 0z" fill="#c9a2a4" opacity=".45"/>
<ellipse cx="60" cy="50" rx="18.500" ry="25.500" fill="url(#${g}s)"/>
<path class="w-l" d="${p.l}" fill="url(#${g})"/><path class="w-r" d="${p.r}" fill="url(#${g})"/>
<g fill="none" stroke-linecap="round" class="w-s">${p.s.map((d, i) => `<path d="${d}" stroke="${i % 2 ? t.deep : t.line}" stroke-width="${i % 2 ? .7 : .8}" opacity="${i % 2 ? .4 : .6}"/>`).join('')}</g>
<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".3" stroke-width="3.500"><path d="M37 39q3-9 12-13"/><path d="M83 39q-3-9-12-13"/></g></svg>`;
}

/* one frame loop for everything that moves; anything removed from the page drops out */
const live = new Set(); let on = false;
function frame(t) {
  on = false;
  for (const o of live) o.el.isConnected ? o.fn(t) : live.delete(o);
  if (live.size) kick();
}
const kick = () => { if (!on) { on = true; requestAnimationFrame(frame); } };
export function animate(el, fn) { live.add({ el, fn }); kick(); }

export function liveWig(el, w) {
  let to = spec(w), cur = structuredClone(to); el.innerHTML = wigSVG(w);
  const q = s => el.querySelector(s), parts = { back: q('.w-back'), l: q('.w-l'), r: q('.w-r'), g: q('.w-s') }, lines = [...parts.g.children];
  const stops = el.querySelectorAll('linearGradient:first-child stop'), grad = q('linearGradient');
  const paint = ph => {
    const p = shapes(cur, ph), t = tones(cur.rgb);
    parts.back.setAttribute('d', p.back); parts.back.setAttribute('fill', t.deep);
    for (const k of ['l', 'r']) parts[k].setAttribute('d', p[k]);
    ['mid', 'hi', 'mid', 'hi', 'lo'].forEach((k, i) => stops[i].setAttribute('stop-color', t[k])); grad.setAttribute('y2', cur.end.toFixed(1));
    lines.forEach((n, i) => { n.setAttribute('d', p.s[i]); n.setAttribute('stroke', i % 2 ? t.deep : t.line); });
  };
  const calm = still();
  if (!calm) animate(el, t => {
    const k = .11;
    for (const a of ['end', 'amp', 'freq']) cur[a] += (to[a] - cur[a]) * k;
    cur.rgb = cur.rgb.map((v, i) => v + (to.rgb[i] - v) * k);
    paint(t / 1100);
  });
  return { set(n) { to = spec(n); if (calm) { cur = structuredClone(to); paint(.4); } } };
}

/* a lock of silky hair across the home card, in the colours of the wigs in the salon */
export function lock(canvas, colors) {
  const c = canvas.getContext('2d'), list = [...new Set(colors.length ? colors : ['honey', 'chestnut', 'blonde'])], N = 84;
  const S = Array.from({ length: N }, (_, i) => ({ c: rgb((COLORS[list[Math.floor(i / N * list.length)]] || COLORS.brown)[1]), o: i / (N - 1) - .5, k: (i * 37 % 100) / 100 }));
  let last = -99;
  const draw = t => {
    if (t - last < 30 && t) return; last = t;
    const d = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
    if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.lineCap = 'round';
    const shine = .5 + .32 * Math.sin(t / 2900);
    for (const s of S) {
      c.beginPath();
      for (let x = -12; x <= w + 12; x += 12) {
        const u = x / w, turn = u * 2.7 + .5 + t / 4200, y = h * .42 + Math.sin(u * 4.4 - t / 2300) * 17 + s.o * 66 * Math.cos(turn) + (s.k - .5) * 30 * Math.sin(turn) + Math.sin(u * 9 + s.k * 6 + t / 1900) * 1.6;
        x < 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      const g = c.createLinearGradient(0, 0, w, 0), at = shine + s.o * .22, base = mix(s.c, s.k > .5 ? W : B, s.k > .5 ? .12 : .16), hi = mix(s.c, W, .62);
      g.addColorStop(0, base); g.addColorStop(Math.max(.01, at - .2), base); g.addColorStop(Math.min(.98, Math.max(.02, at)), hi); g.addColorStop(Math.min(.99, at + .2), base); g.addColorStop(1, base);
      c.strokeStyle = g; c.globalAlpha = .82; c.lineWidth = .8 + s.k * 1.3; c.stroke();
    }
    c.globalAlpha = 1;
  };
  still() ? requestAnimationFrame(() => draw(0)) : animate(canvas, draw);
}

/* falling curls when a wig is fully paid */
export function curls() {
  if (still()) return;
  const cv = Object.assign(document.createElement('canvas'), { className: 'curls' }); document.body.append(cv);
  const c = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; cv.width = w * d; cv.height = h * d; c.scale(d, d);
  const pal = ['#e9a9bb', '#b9a5e0', '#8fc9b2', '#f0cf86', '#9dbfe6', '#c39058'];
  const P = Array.from({ length: 46 }, (_, i) => ({ x: w / 2 + (Math.random() - .5) * 70, y: h * .5, vx: (Math.random() - .5) * 9, vy: -6 - Math.random() * 9, a: Math.random() * 6, va: (Math.random() - .5) * .16, r: 5 + Math.random() * 7, c: pal[i % 6] }));
  let n = 0;
  animate(cv, () => {
    c.clearRect(0, 0, w, h); if (++n > 170) return cv.remove();
    c.globalAlpha = Math.min(1, (170 - n) / 40); c.lineWidth = 2.6; c.lineCap = 'round';
    for (const p of P) {
      p.vy += .24; p.vx *= .985; p.x += p.vx + Math.sin(n / 14 + p.a) * .6; p.y += Math.min(p.vy, 4.2); p.a += p.va;
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.strokeStyle = p.c; c.beginPath();
      for (let k = 0; k <= 22; k++) { const q = k / 22 * 8.5, R = p.r * (1 - k / 28); c[k ? 'lineTo' : 'moveTo'](Math.cos(q) * R + k * .35, Math.sin(q) * R); }
      c.stroke(); c.restore();
    }
  });
}
