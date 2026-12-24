import { uid, num, today, DEMO } from './util.js';

const DB = DEMO === null ? 'taltal-crm' : 'taltal-demo';
/* one stylist writing to friends: short, first person, no signature */
export const TEMPLATES = {
  received: 'היי {שם}, הפאה אצלי.\n{שירותים}\nיוצא {סכום}\nתהיה מוכנה ב{תאריך}',
  ready: 'היי {שם}, הפאה מוכנה, אפשר לבוא לקחת.\nנשאר {יתרה}\n{קישור}',
  remind: 'היי {שם}, מה נשמע?\nנשאר {יתרה} על הפאה, כשנוח לך.\n{קישור}',
  paid: 'היי {שם}, קיבלתי, תודה רבה.\nנשאר {יתרה}',
};
/* wording of earlier versions: replaced when it was never edited */
const OLD_TEMPLATES = [{
  received: 'שלום {שם}, הפאה התקבלה.\n{שירותים}\nסך הכל: {סכום}\nתאריך מסירה: {תאריך}\n{עסק}',
  ready: 'שלום {שם}, הפאה מוכנה לאיסוף.\nלתשלום: {יתרה}\n{קישור}\n{עסק}',
  remind: 'שלום {שם}, תזכורת לתשלום עבור הפאה.\nיתרה לתשלום: {יתרה}\n{קישור}\nתודה\n{עסק}',
  paid: 'שלום {שם}, התשלום התקבל.\nשולם: {שולם}\nתודה\n{עסק}',
}, {
  received: 'היי {שם}, הפאה אצלנו ובידיים טובות.\nמה עושים לה:\n{שירותים}\nסך הכל יוצא {סכום}\nתהיה מוכנה ב-{תאריך}\n{עסק}',
  ready: 'היי {שם}, הפאה מוכנה ומחכה לך.\nנשאר לתשלום {יתרה}\nאפשר לשלם כאן: {קישור}\nנתראה\n{עסק}',
  remind: 'היי {שם}, מה שלומך?\nרק תזכורת קטנה, נשאר {יתרה} על הפאה.\nאפשר לשלם כאן: {קישור}\nתודה רבה\n{עסק}',
  paid: 'היי {שם}, התשלום הגיע, תודה רבה.\nשולם {שולם}\nנתראה בפעם הבאה\n{עסק}',
}];
const OLD_SEED = [
  ['חפיפה', 80, 'טיפוח'], ['חפיפה ופן', 150, 'טיפוח'], ['טיפול שיקום', 180, 'טיפוח'],
  ['תספורת', 120, 'עיצוב'], ['תסרוקת', 250, 'עיצוב'], ['החלקה', 400, 'עיצוב'],
  ['צבע', 350, 'צבע'], ['שורשים', 250, 'צבע'], ['גוונים', 450, 'צבע'],
  ['תיקון רשת', 100, 'תיקונים'], ['החלפת לייס', 350, 'תיקונים'], ['הוספת שיער', 300, 'תיקונים'],
];
const fresh = () => ({
  v: 1, clients: [], wigs: [], jobs: [], moves: [],
  services: [],
  settings: { biz: '', payLink: '', remindDays: 3, hours: 3, week: [true, true, true, true, true, false, false], days: {}, templates: { ...TEMPLATES }, lastBackup: '', since: today(), welcomed: false },
});

const str = (v, n = 500) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '';
const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
const date = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
const one = (v, list) => list.includes(v) ? v : list[0];
const mins = v => v === undefined ? 60 : Math.min(6000, Math.round(num(v)));
const look = w => ({ color: str(w?.color) || 'brown', len: str(w?.len) || 'long', wave: str(w?.wave) || 'straight', label: str(w?.label, 80) });
/* every load and every restored backup goes through here */
export function clean(s) {
  const f = fresh(), set = s.settings || {}, tp = set.templates || {};
  const clients = arr(s.clients).map(c => ({ id: str(c.id) || uid(), name: str(c.name, 120), phone: str(c.phone, 40), note: str(c.note, 2000), created: date(c.created) || today() }));
  const ids = new Set(clients.map(c => c.id));
  const sample = !arr(s.jobs).length && arr(s.services).length === OLD_SEED.length && OLD_SEED.every(([n, p], i) => s.services[i].name === n && s.services[i].price === p);
  const wigs = arr(s.wigs).filter(w => ids.has(w.clientId)).map(w => ({ id: str(w.id) || uid(), clientId: w.clientId, ...look(w), created: date(w.created) || today() }));
  const out = {
    v: 1, clients, wigs,
    services: sample ? [] : arr(s.services).map(x => ({ id: str(x.id) || uid(), name: str(x.name, 80), price: num(x.price), mins: mins(x.mins), cat: str(x.cat, 40) })),
    jobs: arr(s.jobs).filter(j => ids.has(j.clientId)).map(j => ({
      id: str(j.id) || uid(), clientId: j.clientId,
      wigId: str(j.wigId), wig: look(j.wig),
      items: arr(j.items).map(i => ({ sid: str(i.sid), name: str(i.name, 80), price: num(i.price), mins: mins(i.mins), qty: Math.min(99, Math.max(1, Math.round(num(i.qty)) || 1)) })),
      discount: num(j.discount), status: one(j.status, ['received', 'work', 'ready', 'delivered']), statusAt: date(j.statusAt) || date(j.created) || today(),
      created: date(j.created) || today(), due: date(j.due), note: str(j.note, 2000),
      payments: arr(j.payments).map(p => ({ id: str(p.id) || uid(), amount: num(p.amount), method: str(p.method, 40), date: date(p.date) || today() })).filter(p => p.amount),
      lastReminder: date(j.lastReminder), photos: Array.isArray(j.photos) ? j.photos.map(p => str(p)).filter(Boolean) : [],
    })),
    moves: arr(s.moves).map(m => ({ id: str(m.id) || uid(), type: one(m.type, ['out', 'in']), amount: num(m.amount), cat: str(m.cat, 40), note: str(m.note, 300), date: date(m.date) || today() })),
    settings: {
      biz: str(set.biz, 80), payLink: str(set.payLink, 300), remindDays: Math.max(1, Math.round(num(set.remindDays)) || 3),
      hours: Math.min(16, Math.max(.5, num(set.hours) || 3)), week: Array.from({ length: 7 }, (_, i) => Array.isArray(set.week) ? set.week[i] === true : f.settings.week[i]),
      days: Object.fromEntries(Object.entries(set.days || {}).filter(([k, v]) => date(k) && (v === 'on' || v === 'off'))),
      templates: Object.fromEntries(Object.keys(TEMPLATES).map(k => [k, OLD_TEMPLATES.some(o => o[k] === tp[k]) ? TEMPLATES[k] : str(tp[k], 2000) || TEMPLATES[k]])),
      lastBackup: date(set.lastBackup), since: date(set.since) || f.settings.since, welcomed: set.welcomed === true,
    },
  };
  /* wigs taken in before customers had saved wigs: same look and name means same wig */
  const same = (a, b) => ['color', 'len', 'wave', 'label'].every(k => a[k] === b[k]);
  for (const j of out.jobs) {
    let w = wigs.find(x => x.id === j.wigId && x.clientId === j.clientId) || wigs.find(x => x.clientId === j.clientId && same(x, j.wig));
    if (!w) wigs.push(w = { id: 'w' + j.id, clientId: j.clientId, ...j.wig, created: j.created });
    j.wigId = w.id;
  }
  return out;
}

let db; export let state = fresh();
const hooks = { change() {}, dirty() {}, error() {} };
export const onStore = h => Object.assign(hooks, h);
const chan = 'BroadcastChannel' in self ? new BroadcastChannel(DB) : null;
if (chan) chan.onmessage = async () => { await reload(); hooks.change(); };

const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = (store, mode, fn) => new Promise((ok, no) => {
  if (!db) return no(new Error('no database'));
  const t = db.transaction(store, mode); let out;
  const r = fn(t.objectStore(store)); if (r) r.onsuccess = () => { out = r.result; };
  t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error);
});

async function reload() { const s = await tx('kv', 'readonly', o => o.get('state')); if (s) state = clean(s); return !!s; }
export async function init(keep = []) {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('photos'); };
  db = await req(r);
  db.onversionchange = () => db.close();
  if (DEMO) state = fresh(); else if (!await reload()) await save();
  if (DEMO !== null) { if (DEMO !== 'empty' && !state.clients.length) (await import('./demo.js')).fill(state); await save(); }
  sweep(keep).catch(() => {});
}
async function save() { await tx('kv', 'readwrite', o => o.put(state, 'state')); chan?.postMessage(1); }
const persist = () => { hooks.dirty(); return save().catch(e => { console.error(e); hooks.error(); }); };

/* change the data, redraw, and hand back an undo */
export function commit(fn, quiet) {
  const prev = structuredClone(state);
  fn(state); persist(); if (!quiet) hooks.change();
  return () => { state = prev; persist(); hooks.change(); };
}
export function replaceState(s) { state = clean(s); persist(); hooks.change(); }

export const putPhoto = (id, blob) => tx('photos', 'readwrite', o => o.put(blob, id));
export const getPhoto = id => tx('photos', 'readonly', o => o.get(id));
/* photos nobody points at, kept a day so undo still works */
async function sweep(keep) {
  const used = new Set([...keep, ...state.jobs.flatMap(j => j.photos)]);
  const old = Date.now() - 864e5;
  for (const id of await tx('photos', 'readonly', o => o.getAllKeys()))
    if (!used.has(id) && (parseInt(String(id).slice(0, 8), 36) || 0) < old) await tx('photos', 'readwrite', o => o.delete(id));
}

/* ---- sums ---- */
const r2 = n => Math.round(n * 100) / 100;
export const itemsSum = items => r2(items.reduce((a, i) => a + i.price * i.qty, 0));
export const total = j => Math.max(0, r2(itemsSum(j.items) - (j.discount || 0)));
export const paid = j => r2(j.payments.reduce((a, p) => a + p.amount, 0));
export const balance = j => r2(total(j) - paid(j));
export const debt = j => Math.max(0, balance(j));
export const client = id => state.clients.find(c => c.id === id);
export const job = id => state.jobs.find(j => j.id === id);
export const wig = id => state.wigs.find(w => w.id === id);
export const wigsOf = id => state.wigs.filter(w => w.clientId === id);
export const visits = id => state.jobs.filter(j => j.wigId === id).sort((a, b) => a.created < b.created ? 1 : -1);
/* the newest real photo of a wig */
export const wigPhoto = id => visits(id).find(j => j.photos.length)?.photos.at(-1) || '';
export const jobsOf = id => state.jobs.filter(j => j.clientId === id);
export const clientDebt = id => r2(jobsOf(id).reduce((a, j) => a + debt(j), 0));
export const cashflow = () => [
  ...state.jobs.flatMap(j => j.payments.map(p => ({ id: p.id, type: 'in', amount: p.amount, date: p.date, cat: p.method, title: client(j.clientId)?.name || '', jobId: j.id }))),
  ...state.moves.map(m => ({ ...m, title: m.note || m.cat })),
].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1);
