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
const heb = new Intl.DateTimeFormat('en-u-ca-hebrew', { year: 'numeric', month: 'long', day: 'numeric' }), known = new Map();
/* [month, day, year] in the Hebrew calendar */
function hd(d) {
  if (!known.has(d)) { const p = Object.fromEntries(heb.formatToParts(parse(d)).map(x => [x.type, x.value])); known.set(d, [p.month, +p.day, parseInt(p.year)]); }
  return known.get(d);
}
const MONTHS = { Tishri: 'תשרי', Heshvan: 'חשוון', Kislev: 'כסלו', Tevet: 'טבת', Shevat: 'שבט', Adar: 'אדר', 'Adar I': 'אדר א׳', 'Adar II': 'אדר ב׳', Nisan: 'ניסן', Iyar: 'אייר', Sivan: 'סיוון', Tamuz: 'תמוז', Av: 'אב', Elul: 'אלול' };
function letters(n) {
  if (n % 100 === 15 || n % 100 === 16) return letters(n - n % 100) + (n % 100 === 15 ? 'טו' : 'טז');
  let s = ''; for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']]) while (n >= v) { s += c; n -= v; }
  return s;
}
const marks = s => s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳';
export const hebDay = d => letters(hd(d)[1]);
export const hebDate = d => { const [m, n] = hd(d); return `${marks(letters(n))} ב${MONTHS[m] || m}`; };
export function hebMonths(m) {
  const { days } = monthDays(m), a = hd(days[0]), b = hd(days.at(-1)), y = x => marks(letters(x[2] % 1000)), n = x => MONTHS[x[0]] || x[0];
  return a[2] !== b[2] ? `${n(a)} ${y(a)} - ${n(b)} ${y(b)}` : `${a[0] === b[0] ? n(a) : `${n(a)} - ${n(b)}`} ${y(b)}`;
}
/* days without work */
const HOLY = { 'Tishri-1': 'ראש השנה', 'Tishri-2': 'ראש השנה', 'Tishri-10': 'יום כיפור', 'Tishri-15': 'סוכות', 'Tishri-22': 'שמחת תורה', 'Nisan-15': 'פסח', 'Nisan-21': 'שביעי של פסח', 'Sivan-6': 'שבועות' };
/* days worth knowing about; work goes on */
const NOTED = {
  'Elul-29': 'ערב ראש השנה', 'Tishri-9': 'ערב יום כיפור', 'Tishri-14': 'ערב סוכות', 'Tishri-21': 'הושענא רבה', 'Shevat-15': 'ט״ו בשבט', 'Nisan-14': 'ערב פסח', 'Iyar-18': 'ל״ג בעומר', 'Sivan-5': 'ערב שבועות', 'Tevet-10': 'עשרה בטבת',
  'Adar-14': 'פורים', 'Adar II-14': 'פורים', 'Adar-15': 'שושן פורים', 'Adar II-15': 'שושן פורים', 'Adar I-14': 'פורים קטן',
};
for (let n = 16; n <= 20; n++) { NOTED['Nisan-' + n] = 'חול המועד פסח'; NOTED['Tishri-' + n] = 'חול המועד סוכות'; }
/* fasts that move when they fall on Shabbat: [month, day, days to move] */
const FASTS = [['Tishri', 3, 1, 'צום גדליה'], ['Tamuz', 17, 1, 'שבעה עשר בתמוז'], ['Av', 9, 1, 'תשעה באב'], ['Adar', 13, -2, 'תענית אסתר'], ['Adar II', 13, -2, 'תענית אסתר']];
export const holiday = d => { const [m, n] = hd(d); return HOLY[`${m}-${n}`] || ''; };
export function event(d) {
  const [m, n] = hd(d), name = holiday(d) || NOTED[`${m}-${n}`]; if (name) return name;
  for (const [fm, fn, by, t] of FASTS) {
    const moved = addDays(d, -by), [a, b] = hd(moved);
    if ((m === fm && n === fn && parse(d).getDay() !== 6) || (a === fm && b === fn && parse(moved).getDay() === 6)) return t;
  }
  for (let k = 0; (m === 'Kislev' || m === 'Tevet') && k < 8; k++) { const [a, b] = hd(addDays(d, -k)); if (a === 'Kislev' && b === 25) return 'חנוכה'; }
  return '';
}
/* the month's holidays, days in a row joined */
export function events(m) {
  const out = [];
  for (const d of monthDays(m).days) { const name = event(d), last = out.at(-1); if (!name) continue; if (last?.name === name && last.to === addDays(d, -1)) last.to = d; else out.push({ name, from: d, to: d }); }
  return out;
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
