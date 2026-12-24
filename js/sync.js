/* Automatic backup to the owner's own Google Sheet, through a small script that
   lives in that sheet (sheet-script.txt). The phone stays the source of truth. */
import * as S from './store.js';
import { DEMO, uid, today, waPhone, showPhone } from './util.js';
import { wigName } from './wig.js';

const KEY = 'taltal.sync';
let cfg = null; if (DEMO === null) try { cfg = JSON.parse(localStorage.getItem(KEY)); } catch { /* not connected */ }
const keep = () => cfg ? localStorage.setItem(KEY, JSON.stringify(cfg)) : localStorage.removeItem(KEY);
let changes = 0, timer = 0, running = false, onChange = () => {};
export const info = () => cfg && { at: cfg.at, dirty: cfg.dirty, error: cfg.error, code: cfg.code, running };
export const goodUrl = u => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u);

async function call(c, action, data = {}) {
  let r;
  try { r = await (await fetch(c.url, { method: 'POST', body: JSON.stringify({ action, code: c.code, device: c.device, ...data }), signal: AbortSignal.timeout(90000) })).json(); }
  catch (e) { throw Object.assign(new Error('net'), { cause: e }); }
  if (r.error) throw Object.assign(new Error(r.error), { cause: r.detail });
  return r;
}
const newCode = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
export async function connect(url, code) {
  const c = { url, code: code || newCode(), device: uid(), at: '', dirty: true, error: '', photos: [], gone: [] };
  const { versions } = await call(c, 'connect'); cfg = c; keep(); return versions;
}
/* one private link that connects another phone, so nobody has to type an address */
export const link = () => `${location.origin}${location.pathname}#/connect/${btoa(JSON.stringify({ u: cfg.url, c: cfg.code })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
export function readLink(s) {
  try { const { u, c } = JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))); return goodUrl(u) && /^[A-Z0-9]{12}$/.test(c) ? { u, c } : null; } catch { return null; }
}
export function disconnect() { cfg = null; keep(); }
export const list = () => call(cfg, 'list').then(r => r.versions);
export async function restore(key) { const d = JSON.parse((await call(cfg, 'load', { key })).state); S.replaceState(d); run(); }

const ST = { received: 'התקבלה', work: 'בעבודה', ready: 'מוכנה', delivered: 'נמסרה' };
function tabs() {
  const s = S.state, name = id => S.client(id)?.name || '';
  return [
    { name: 'לקוחות', rows: [['שם', 'טלפון', 'חוב', 'שולם', 'הערות', 'נוסף'], ...s.clients.map(c => [c.name, waPhone(c.phone) ? showPhone(c.phone) : c.phone, S.clientDebt(c.id), S.jobsOf(c.id).reduce((a, j) => a + S.paid(j), 0), c.note, c.created])] },
    { name: 'פאות', rows: [['התקבלה', 'לקוח', 'פאה', 'שירותים', 'סך הכל', 'שולם', 'יתרה', 'מצב', 'מסירה', 'הערות'], ...s.jobs.map(j => [j.created, name(j.clientId), wigName(j.wig), j.items.map(i => i.name + (i.qty > 1 ? ' ×' + i.qty : '')).join(', '), S.total(j), S.paid(j), S.balance(j), ST[j.status], j.due, j.note])] },
    { name: 'כספים', rows: [['תאריך', 'סוג', 'סכום', 'קטגוריה', 'פירוט'], ...S.cashflow().map(x => [x.date, x.type === 'in' ? 'הכנסה' : 'הוצאה', x.amount, x.cat, x.title])] },
    { name: 'מחירון', rows: [['שירות', 'מחיר', 'דקות עבודה'], ...s.services.map(x => [x.name, x.price, x.mins])] },
  ];
}
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

export function changed() { if (!cfg) return; changes++; cfg.dirty = true; keep(); clearTimeout(timer); timer = setTimeout(run, 4000); }
export async function run() {
  const c = cfg; if (!c || running || !navigator.onLine) return;
  running = true; onChange();
  try {
    const s = S.state, mark = changes;
    /* an empty phone never overwrites the backup */
    if (c.dirty && (s.clients.length || s.jobs.length || s.moves.length)) {
      const state = JSON.stringify(s).replace(/[\ud800-\udfff]/g, x => '\\u' + x.charCodeAt(0).toString(16));
      await call(c, 'save', { day: today(), at: new Date().toISOString(), clients: s.clients.length, jobs: s.jobs.length, state, tabs: tabs() });
    }
    let got = false;
    for (const id of new Set(S.state.jobs.flatMap(j => j.photos))) {
      if (c.gone.includes(id)) continue;
      const blob = await S.getPhoto(id);
      if (!blob) {
        const { data } = await call(c, 'photo', { id });
        if (data) { await S.putPhoto(id, new Blob([Uint8Array.from(atob(data), x => x.charCodeAt(0))], { type: 'image/jpeg' })); c.photos.push(id); got = true; } else c.gone.push(id);
      } else if (!c.photos.includes(id)) { await call(c, 'addphoto', { id, data: await b64(blob) }); c.photos.push(id); }
      if (cfg === c) keep();
    }
    if (mark === changes) c.dirty = false; else { clearTimeout(timer); timer = setTimeout(run, 1000); }
    c.at = new Date().toISOString(); c.error = ''; if (got) onChange(true);
  } catch (e) { console.warn(e); c.error = e.message; }
  running = false; if (cfg === c) keep(); onChange();
}
export function start(fn) {
  onChange = fn;
  addEventListener('online', run); run();
}
addEventListener('visibilitychange', () => { if (cfg?.dirty) run(); });
