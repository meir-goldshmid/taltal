import { $, esc, fmt } from './util.js';
import { still } from './wig.js';

const P = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', wig: 'M12 4c-5 0-7 4-7 8 0 3 0 6-1 8h4c1-2 1-5 1-8 2 0 4-1 5-3 1 2 1 3 1 5s0 4 1 6h4c-1-2-1-5-1-8 0-4-2-8-7-8z',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.500-6s6.500 2.400 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.300M18 14.400c2.200.800 3.500 2.900 3.500 5.600',
  money: 'M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l11-3v3M16 13h.01', plus: 'M12 5v14M5 12h14', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  back: 'M9 5l7 7-7 7', next: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6 6 18', check: 'M5 12.500l4.500 4.500L19 7.500', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  phone: 'M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3z', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z', share: 'M12 15V4M8 7.500 12 4l4 3.500M6 12v7h12v-7', tag: 'M4 4h8l8 8-8 8-8-8zM8.500 8.500h.01', msg: 'M4 5h16v11H10l-5 4v-4H4z', cloud: 'M7 19a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 9.500 4.800 4.800 0 0 1 17.500 19zM9 14l2.200 2.200L15 12.400', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', card: 'M3 5h18v14H3zM9 11.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5.500 16c.3-1.700 1.700-2.700 3.500-2.700s3.200 1 3.500 2.700M15.500 9.500h3M15.500 13h3', book: 'M6 3h13v18H6zM6 8H4M6 12H4M6 16H4M12.500 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9.500 16c0-1.700 1.300-3 3-3s3 1.300 3 3', down: 'M12 4v11M8 11.500l4 3.500 4-3.500M6 19h12',
};
export const icon = n => n === 'wa'
  ? '<svg class="i wa" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.500A9.500 9.500 0 0 0 3.800 16.800L2.500 21.500l4.800-1.300A9.500 9.500 0 1 0 12 2.500zm0 1.700a7.800 7.800 0 1 1-4 14.500l-.3-.2-2.800.7.8-2.700-.2-.3A7.800 7.800 0 0 1 12 4.200zM8.700 7.600c-.2 0-.5.1-.7.3-.3.300-.9.900-.9 2.100s.9 2.400 1 2.600c.2.200 1.800 2.800 4.400 3.800 2.200.900 2.600.700 3.100.600.500 0 1.500-.600 1.700-1.200.2-.600.2-1.100.2-1.200-.1-.1-.3-.200-.5-.300l-1.700-.8c-.3-.1-.4-.1-.6.100l-.8 1c-.2.200-.3.200-.6.100-.2-.1-1-.4-2-1.200-.7-.7-1.200-1.500-1.400-1.700-.1-.300 0-.400.1-.5l.4-.5.300-.4v-.5l-.8-1.800c-.2-.500-.4-.500-.6-.500z"/></svg>'
  : `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* ---- history: pages and sheets share the phone's back button ---- */
const sheets = []; let waiting = null, onRoute = () => {};
export const nav = { depth: () => history.state?.n || 0 };
export const initNav = fn => { onRoute = fn; history.scrollRestoration = 'manual'; history.replaceState({ n: 0, s: 0 }, ''); };
export function go(hash, { replace = false } = {}) {
  if (location.hash === hash || (!location.hash && hash === '#/')) return onRoute(false);
  const n = nav.depth();
  history[replace ? 'replaceState' : 'pushState']({ n: replace ? n : n + 1, s: 0 }, '', hash); onRoute(false);
}
export const back = () => nav.depth() ? history.back() : go('#/', { replace: true });
let seen = location.hash;
addEventListener('popstate', e => {
  const want = e.state?.s || 0;
  while (sheets.length > want) drop(sheets.pop());
  if (location.hash !== seen) onRoute(true);
  if (waiting) { const w = waiting; waiting = null; w(); }
});
export const markSeen = () => { seen = location.hash; };
const drop = s => {
  s.wrap.classList.add('bye'); s.onClose?.(); s.closed = true;
  setTimeout(() => s.wrap.remove(), still() ? 0 : 260);
  const under = sheets.at(-1)?.wrap || $('#app'); under.inert = false; if (s.from?.isConnected) s.from.focus({ preventScroll: true });
};
export function closeSheets(n = 1) {
  n = Math.min(n, sheets.length); if (!n || waiting) return Promise.resolve();
  return new Promise(ok => { waiting = ok; history.go(-n); });
}

export function sheet({ title, html, full = false, onOpen, onClose }) {
  if (tt) { clearTimeout(tt); tt = 0; $('.toast')?.remove(); }
  const wrap = document.createElement('div'); wrap.className = 'wrap' + (full ? ' full' : '');
  wrap.innerHTML = `<div class="shade"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><header class="s-head"><i class="grab"></i><h2>${esc(title)}</h2><button class="round" data-x aria-label="סגירה">${icon('x')}</button></header><div class="s-body">${html}</div></section>`;
  const s = { wrap, onClose, from: document.activeElement, closed: false };
  (sheets.at(-1)?.wrap || $('#app')).inert = true;
  sheets.push(s); document.body.append(wrap);
  history.pushState({ n: nav.depth(), s: sheets.length }, '');
  /* a second tap while the sheet is closing must not save twice */
  wrap.addEventListener('click', e => { if (s.closed || waiting) { e.stopPropagation(); e.preventDefault(); } }, true);
  const box = $('.sheet', wrap); box.focus({ preventScroll: true });
  $('[data-x]', wrap).onclick = $('.shade', wrap).onclick = () => { if (sheets.at(-1) === s) closeSheets(1); };
  const head = $('.s-head', wrap); let y0 = null, dy = 0;
  head.onpointerdown = e => { if (e.target.closest('button')) return; y0 = e.clientY; dy = 0; head.setPointerCapture(e.pointerId); box.style.transition = 'none'; };
  head.onpointermove = e => { if (y0 !== null) box.style.transform = `translateY(${dy = Math.max(0, e.clientY - y0)}px)`; };
  head.onpointerup = head.onpointercancel = () => { if (y0 === null) return; y0 = null; box.style.transition = ''; box.style.transform = ''; if (dy > 110) closeSheets(1); };
  onOpen?.($('.s-body', wrap), s); return s;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && sheets.length) closeSheets(1); });

/* ---- toast ---- */
let tt = 0;
export function toast(text, label, fn, ms = 5000, undo = false) {
  $('.toast')?.remove(); clearTimeout(tt);
  const t = document.createElement('div'); t.className = 'toast' + (undo ? ' undo' : ''); t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(text)}</span>${label ? `<button>${esc(label)}</button>` : ''}`;
  if (label) $('button', t).onclick = () => { t.remove(); fn(); };
  document.body.append(t); tt = ms ? setTimeout(() => { tt = 0; t.remove(); }, ms) : 0;
}

/* ---- numbers roll from their last value ---- */
const last = new Map();
export function roll(el, to, key) {
  const from = key ? last.get(key) ?? 0 : +(el.dataset.v || 0); if (key) last.set(key, to); el.dataset.v = to;
  const put = v => { el.textContent = (v < 0 ? '-' : '') + '₪' + fmt(Math.abs(v)); };
  if (still() || from === to || document.hidden) return put(to);
  const t0 = performance.now(), run = ++roll.n; el._r = run;
  const step = t => { if (el._r !== run) return; const k = Math.min(1, Math.max(0, (t - t0) / 550)), e = 1 - (1 - k) ** 4; put(k === 1 ? to : Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
roll.n = 0;
