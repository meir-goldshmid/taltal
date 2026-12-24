export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* the preview keeps its own sample data */
export const DEMO = new URLSearchParams(globalThis.location?.search).get('demo');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const num = v => { const n = Math.round(parseFloat(v) * 100) / 100; return Number.isFinite(n) && n > 0 ? Math.min(n, 9999999) : 0; };
export const r2 = n => Math.round(n * 100) / 100;
export const fmt = n => r2(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
export const money = n => `<span class="n" dir="ltr">${n < 0 ? '-' : ''}₪${fmt(Math.abs(n))}</span>`;

const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const dayLabel = s => {
  if (!s) return '';
  const n = daysBetween(today(), s);
  if (n === 0) return 'היום';
  if (n === 1) return 'מחר';
  if (n === -1) return 'אתמול';
  const d = parse(s);
  return d.toLocaleDateString('he-IL', d.getFullYear() === new Date().getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'numeric', year: 'numeric' });
};
export const fullDate = s => s ? parse(s).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' }) : '';
export const monthLabel = (m, style = 'long') => parse(m + '-01').toLocaleDateString('he-IL', style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' });
export const addMonths = (m, n) => { const d = parse(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };

/* Israeli numbers become 9725..., foreign ones keep their country code */
export const waPhone = p => {
  let s = String(p || '').trim();
  const plus = s.startsWith('+');
  s = s.replace(/\D/g, '');
  if (!s) return '';
  if (s.startsWith('00')) s = s.slice(2);
  else if (!plus && s.startsWith('0')) s = '972' + s.slice(1);
  else if (!plus && s.length === 9 && s.startsWith('5')) s = '972' + s;
  if (s.startsWith('9720')) s = '972' + s.slice(4);
  return s;
};
export const showPhone = p => { const s = waPhone(p); return s.startsWith('972') && s.length === 12 ? `0${s.slice(3, 5)}-${s.slice(5)}` : String(p || ''); };

/* vCard 2.1/3/4, including Android's quoted-printable export */
export function parseVcf(text) {
  const src = text.replace(/^[^\n]*QUOTED-PRINTABLE[^\n]*(?:=\r?\n[^\n]*)+/gim, m => m.replace(/=\r?\n/g, '')).replace(/\r?\n[ \t]/g, '');
  const out = [];
  for (const card of src.split(/BEGIN:VCARD/i).slice(1)) {
    let name = '', alt = ''; const tels = [];
    for (const line of card.split(/\r?\n/)) {
      const i = line.indexOf(':'); if (i < 0) continue;
      const key = line.slice(0, i).toUpperCase(); let v = line.slice(i + 1).trim();
      if (key.includes('QUOTED-PRINTABLE')) {
        try { v = decodeURIComponent(v.replace(/%/g, '%25').replace(/=([0-9A-F]{2})/gi, '%$1')); } catch { /* keep raw */ }
      }
      v = v.replace(/\\([,;\\])/g, '$1');
      const k = key.split(';')[0].replace(/^ITEM\d+\./, '');
      if (k === 'FN') name = v;
      else if (k === 'N') alt = v.split(';').slice(0, 2).reverse().filter(Boolean).join(' ');
      else if (k === 'TEL') tels.push(v.replace(/^tel:/i, ''));
    }
    if (name || alt || tels.length) out.push({ name: name || alt || tels[0], phone: bestTel(tels) });
  }
  return out;
}
/* a contact shared as plain text: the number, and whatever is left as the name */
export function parseText(title, text) {
  const all = `${title}\n${text}`, tel = all.match(/\+?\d[\d\-\s().]{6,}\d/)?.[0].trim() || '';
  if (!tel) return [];
  const name = all.replace(tel, '').split('\n').map(l => l.replace(/^[^:]{0,12}:\s*/, '').trim()).find(Boolean);
  return [{ name: (name || tel).slice(0, 120), phone: tel }];
}
export const bestTel = tels => (tels || []).find(t => /^9725/.test(waPhone(t))) || (tels || [])[0] || '';
