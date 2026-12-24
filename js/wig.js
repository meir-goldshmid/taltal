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
  const N = 26, top = 17, f = n => n.toFixed(1);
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
  return { l: panel(-1), r: panel(1), s: [-1, 1].flatMap(d => [.25, .5, .76].map(k => line(d, k))), back: `M32 50Q32 20 60 18Q88 20 88 50L87 ${f(Math.max(62, s.end - 9))}Q60 ${f(s.end - 3)} 33 ${f(Math.max(62, s.end - 9))}Z` };
}
export function wigSVG(w, s = spec(w), ph = .4) {
  const p = shapes(s, ph), c = s.rgb;
  return `<svg class="wig" viewBox="14 8 92 126" aria-hidden="true"><path class="w-back" d="${p.back}" fill="${mix(c, B, .28)}"/>
<path d="M53 66h14v24q0 6 13 10v8H40v-8q13-4 13-10z" fill="#ead4d6"/><ellipse cx="60" cy="51" rx="19" ry="25" fill="#f8e8e7"/>
<path class="w-l" d="${p.l}" fill="${mix(c, B, 0)}"/><path class="w-r" d="${p.r}" fill="${mix(c, B, 0)}"/>
<g fill="none" stroke="${mix(c, W, .32)}" stroke-width="1" stroke-linecap="round" class="w-s" opacity=".75">${p.s.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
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
  const paint = ph => {
    const p = shapes(cur, ph), c = cur.rgb;
    parts.back.setAttribute('d', p.back); parts.back.setAttribute('fill', mix(c, B, .28));
    for (const k of ['l', 'r']) { parts[k].setAttribute('d', p[k]); parts[k].setAttribute('fill', mix(c, B, 0)); }
    parts.g.setAttribute('stroke', mix(c, W, .32)); lines.forEach((n, i) => n.setAttribute('d', p.s[i]));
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

/* the lock of hair across the home card, in the colours of the wigs in the salon */
export function lock(canvas, colors) {
  const c = canvas.getContext('2d'), list = colors.length ? colors : ['blonde', 'chestnut', 'honey'];
  const S = Array.from({ length: 26 }, (_, i) => ({ c: rgb((COLORS[list[i % list.length]] || COLORS.brown)[1]), o: i / 25 - .5, k: (i * 7 % 10) / 10 }));
  const draw = t => {
    const d = Math.min(3, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    if (canvas.width !== Math.round(w * d)) { canvas.width = w * d; canvas.height = h * d; }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.lineCap = 'round';
    for (const s of S) {
      c.beginPath();
      for (let x = -10; x <= w + 10; x += 7) {
        const u = x / w, spread = 20 + 26 * Math.sin(u * 3.1 + t / 2600);
        const y = h * .55 + Math.sin(u * 5.2 - t / 1700 + s.k * .5) * 13 + s.o * spread + Math.sin(u * 11 + s.k * 6 + t / 1300) * 2;
        x < 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.strokeStyle = mix(s.c, W, .12 + s.k * .5); c.globalAlpha = .85; c.lineWidth = 1.2 + s.k * 1.8; c.stroke();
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
