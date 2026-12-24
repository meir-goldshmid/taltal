/* The work plan: how long each wig takes, how much time each day has, and the first day with room. */
import { today, addDays, parse, iso } from './util.js';
import * as S from './store.js';

export const TIMES = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480];
export function timeText(m) {
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  if (!h) return r === 30 ? 'חצי שעה' : `${r} דק׳`;
  const a = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : `${h} שעות`;
  return !r ? a : r === 30 ? a + ' וחצי' : `${a} ו-${r} דק׳`;
}
const HOLY = { 'Tishri-1': 'ראש השנה', 'Tishri-2': 'ראש השנה', 'Tishri-10': 'יום כיפור', 'Tishri-15': 'סוכות', 'Tishri-22': 'שמחת תורה', 'Nisan-15': 'פסח', 'Nisan-21': 'שביעי של פסח', 'Sivan-6': 'שבועות' };
const heb = new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric' }), known = new Map();
export function holiday(d) {
  if (!known.has(d)) { const p = Object.fromEntries(heb.formatToParts(parse(d)).map(x => [x.type, x.value])); known.set(d, HOLY[`${p.month}-${p.day}`] || ''); }
  return known.get(d);
}
/* minutes of work a day holds; a day can be opened or closed by hand */
export function capacity(d) {
  const s = S.state.settings, own = s.days[d];
  if (own === 'off' || (own !== 'on' && (holiday(d) || !s.week[parse(d).getDay()]))) return 0;
  return s.hours * 60;
}
export const minutes = j => j.items.reduce((a, i) => a + i.mins * i.qty, 0);
export const open = j => j.status === 'received' || j.status === 'work';
/* a wig longer than one day also takes the working days before it */
function spread(m, d) {
  if (!capacity(d) || m <= capacity(d)) return [[d, m]];
  const out = [];
  for (let k = 0; m > 0 && k < 90; k++, d = addDays(d, -1)) { const c = Math.min(m, capacity(d)); if (c) { out.push([d, c]); m -= c; } }
  return out;
}
/* minutes already taken per day; late wigs still have to be done, so they sit on today */
export function booked(except) {
  const map = new Map(), t = today();
  for (const j of S.state.jobs) {
    if (!j.due || j.id === except || !(open(j) || (j.due === t && j.statusAt === t))) continue;
    for (const [d, m] of spread(minutes(j), j.due < t ? t : j.due)) { const k = d < t ? t : d; map.set(k, (map.get(k) || 0) + m); }
  }
  return map;
}
/* from noon on, new work starts tomorrow */
export function firstFree(m, except) {
  const map = booked(except), from = new Date().getHours() < 12 ? today() : addDays(today(), 1); m = Math.max(15, m);
  for (let k = 0, d = from; k < 370; k++, d = addDays(d, 1))
    if (capacity(d) && spread(m, d).every(([x, n]) => x >= from && (map.get(x) || 0) + n <= capacity(x))) return d;
  return '';
}
export function monthDays(m) {
  const d = parse(m + '-01'), y = d.getFullYear(), k = d.getMonth(), n = new Date(y, k + 1, 0).getDate();
  return { lead: d.getDay(), days: Array.from({ length: n }, (_, i) => iso(new Date(y, k, i + 1))) };
}
