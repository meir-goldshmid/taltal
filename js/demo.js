/* sample salon for the preview (?demo); it has its own database */
import { today, addDays } from './util.js';
import { firstFree } from './plan.js';

export function fill(s) {
  const D = n => addDays(today(), n);
  Object.assign(s.settings, { welcomed: true, biz: 'הסלון של מיכל', hours: 4 });
  s.services = [['סירוק', 60, 30], ['חפיפה', 80, 60], ['פן', 120, 60], ['בייביליס', 90, 45], ['צביעה', 350, 120], ['תספורת', 120, 60]].map(([name, price, mins], i) => ({ id: 's' + i, name, price, mins, cat: '' }));
  s.clients = ['מרים אזולאי', 'חנה פרידמן', 'דבורה שטרן', 'לאה ביטון', 'שרה לוי', 'רותי כהן'].map((name, i) => ({ id: 'c' + i, name, phone: '050000000' + i, note: '', created: D(-60) }));
  const C = ['black', 'blonde', 'red', 'chestnut', 'dark', 'gray', 'honey'], L = ['bob', 'long', 'short', 'mid', 'long'], V = ['straight', 'curly', 'wavy'];
  /* two wigs for each customer */
  s.wigs = Array.from({ length: 12 }, (_, i) => ({ id: 'w' + i, clientId: 'c' + i % 6, color: C[i % 7], len: L[i % 5], wave: V[i % 3], label: i < 6 ? 'יום יום' : 'שבת', created: D(-60) }));
  const ST = ['work', 'received', 'received', 'ready', 'received', 'work', 'ready'];
  for (let i = 0; i < 24; i++) {
    const items = [s.services[i % 6], s.services[(i * 5 + 2) % 6]].filter((x, k, a) => a.indexOf(x) === k).map(x => ({ sid: x.id, name: x.name, price: x.price, mins: x.mins, qty: 1 }));
    const now = i < 7, ago = now ? i % 4 : i * 7 - 40, sum = items.reduce((a, x) => a + x.price, 0), day = D(-Math.max(1, ago)), { color, len, wave, label } = s.wigs[i % 12];
    s.jobs.push({
      id: 'j' + i, clientId: 'c' + i % 6, wigId: 'w' + i % 12, wig: { color, len, wave, label }, items, discount: 0, status: now ? ST[i] : 'delivered', statusAt: day, created: day,
      due: now && ST[i] !== 'ready' ? firstFree(items.reduce((a, x) => a + x.mins, 0)) : day, note: '', photos: [], lastReminder: '',
      payments: i % 4 === 0 ? [] : [{ id: 'p' + i, amount: sum, method: 'ביט', date: day }],
    });
  }
  s.jobs.reverse();
  [[60, 'שמפו ומסכות'], [140, 'צבעים'], [220, 'ראש קנבס'], [90, 'מברשות'], [180, 'צבעים']].forEach(([amount, note], i) => s.moves.push({ id: 'm' + i, type: 'out', amount, cat: 'חומרים', note, date: D(-i * 26) }));
}
