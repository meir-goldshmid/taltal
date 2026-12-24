import { DEMO, $, $$, esc, uid, num, r2, fmt, money, iso, parse, today, addDays, daysBetween, dayLabel, fullDate, monthLabel, addMonths, waPhone, showPhone, parseVcf, parseText, bestTel } from './util.js';
import * as S from './store.js';
import { COLORS, LENS, WAVES, wigName, wigSVG, liveWig, lock, curls, still } from './wig.js';
import * as Sync from './sync.js';
import * as Plan from './plan.js';
import { icon, sheet, closeSheets, toast, roll, go, back, initNav, markSeen } from './ui.js';

const view = $('#view');
const STATUS = { received: 'התקבלה', work: 'בעבודה', ready: 'מוכנה', delivered: 'נמסרה' };
const ORDER = Object.keys(STATUS);
const METHODS = ['ביט', 'מזומן', 'אשראי', 'העברה', 'צ׳ק'];
const OUT_CATS = ['חומרים', 'ציוד', 'שכירות', 'נסיעות', 'פרסום', 'אחר'], IN_CATS = ['מכירת פאה', 'השכרת פאה', 'אחר'];
const MSG = { received: 'התקבלה', ready: 'מוכנה', remind: 'תזכורת תשלום', paid: 'התשלום התקבל' };
const ui = { jobs: 'active', jobQ: '', cliQ: '', month: today().slice(0, 7), day: today(), calM: today().slice(0, 7), refresh: null };
const SUGGEST = ['סירוק', 'חפיפה', 'פן', 'בייביליס', 'צביעה', 'תספורת', 'גוונים', 'שורשים', 'החלקה', 'תיקון', 'הוספת שיער', 'החלפת לייס'];
const newSvc = (name, price = 0, mins = 60) => ({ id: uid(), name, price, mins, cat: '' });
const longDay = d => parse(d).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
const timeSelect = (attr, v) => `<select class="time" ${attr}>${[...new Set([...Plan.TIMES, v])].sort((x, y) => x - y).map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${m ? Plan.timeText(m) : 'ללא זמן'}</option>`).join('')}</select>`;
/* services with their price and time: the price list page and the first-run screens */
const svcEditor = () => {
  const l = S.state.services, more = SUGGEST.filter(n => !l.some(s => s.name === n));
  return `<div class="list">${l.map((s, i) => `<div class="item sv" style="--i:${i}"><button class="grow" data-act="svc" data-id="${esc(s.id)}"><b>${esc(s.name)}</b>${icon('edit')}</button><div class="sv2"><label class="f">זמן עבודה${timeSelect(`data-mins="${esc(s.id)}" aria-label="זמן ${esc(s.name)}"`, s.mins)}</label><label class="f">מחיר<span class="pw"><input class="price" type="number" inputmode="decimal" min="0" placeholder="0" aria-label="מחיר ${esc(s.name)}" data-price="${esc(s.id)}" value="${s.price || ''}"></span></label></div></div>`).join('')}</div>
    <div class="sec"><h2>הוספת שירות</h2></div><div class="chips wrapd">${more.map(n => `<button class="chip" data-act="suggest" data-v="${esc(n)}">${icon('plus')}${esc(n)}</button>`).join('')}<button class="chip" data-act="svc">${icon('plus')}שירות אחר</button></div>`;
};
/* a month: how full each day is */
const dayState = (d, map) => { const c = Plan.capacity(d), m = map.get(d) || 0; return { c, m, full: c > 0 && c - m < 15, part: c ? Math.min(1, m / c) : m ? 1 : 0 }; };
const monthGrid = (m, sel, map, act, noPast) => {
  const { lead, days } = Plan.monthDays(m), t = today();
  const cell = d => { const s = dayState(d, map); return `<button data-act="${act}" data-v="${d}" class="${s.c ? '' : 'off'} ${s.full ? 'full' : ''} ${d === t ? 'today' : ''} ${d < t ? 'past' : ''} ${Plan.event(d) ? 'fest' : ''}" aria-pressed="${d === sel}" ${noPast && d < t ? 'disabled' : ''} aria-label="${longDay(d)}, ${Plan.hebDate(d)}${Plan.event(d) ? ', ' + Plan.event(d) : ''}${s.full ? ', מלא' : ''}">${+d.slice(8)}<em>${Plan.hebDay(d)}</em><i><u style="width:${s.part * 100}%"></u></i></button>`; };
  return `<div class="mbar"><button class="round" data-act="${act}m" data-v="-1" aria-label="חודש קודם" ${noPast && m <= t.slice(0, 7) ? 'disabled style="opacity:.35"' : ''}>${icon('back')}</button><b>${monthLabel(m)}<small>${Plan.hebMonths(m)}</small></b><button class="round" data-act="${act}m" data-v="1" aria-label="חודש הבא">${icon('next')}</button></div>
  <div class="cal">${[...'אבגדהוש'].map(x => `<small>${x}׳</small>`).join('')}${'<span></span>'.repeat(lead)}${days.map(cell).join('')}</div>`;
};
const dayMonth = d => `${+d.slice(8)}.${+d.slice(5, 7)}`;
const roomText = (d, map) => { const s = dayState(d, map); return !s.c ? Plan.holiday(d) || 'לא עובדים' : s.full ? 'היום מלא' : 'פנוי ' + Plan.timeText(s.c - s.m); };
/* choosing how a wig looks */
const names = o => Object.entries(o).map(([k, v]) => [k, v[0]]);
const lookHtml = w => `<div class="stage"><div class="wig-live"></div><div class="opts"><div class="swatches" id="col">${Object.entries(COLORS).map(([k, [n, h]]) => `<button class="sw" data-v="${k}" aria-pressed="${k === w.color}" aria-label="${n}"><i style="background:${h}"></i></button>`).join('')}</div><div class="chips wrapd" id="len">${opts(names(LENS), w.len)}</div></div><div class="chips wrapd" id="wav">${opts(names(WAVES), w.wave)}</div></div><label class="f">שם הפאה<input id="lab" maxlength="80" autocomplete="off" placeholder="${esc(wigName({ ...w, label: '' }))}" value="${esc(w.label)}"></label>`;
function wireLook(r, w) {
  const live = liveWig($('.wig-live', r), w), lab = $('#lab', r);
  for (const [box, key] of [['#col', 'color'], ['#len', 'len'], ['#wav', 'wave']]) pick($(box, r), v => { w[key] = v; live.set(w); lab.placeholder = wigName({ ...w, label: '' }); });
  lab.oninput = () => { w.label = lab.value.trim(); };
}
const lookOf = ({ color, len, wave, label }) => ({ color, len, wave, label });
let draft = null, installEvt = null;
const hasContacts = 'contacts' in navigator && 'select' in navigator.contacts;

/* ---------- small pieces ---------- */
const payTag = j => {
  const b = S.balance(j), p = S.paid(j);
  if (b <= 0) return S.total(j) ? '<span class="tag paid">שולם</span>' : '';
  return p ? '<span class="tag part">שולם חלקית</span>' : '<span class="tag owe">חוב</span>';
};
const TINT = ['rose', 'lilac', 'mint', 'butter', 'sky'];
const ava = c => `<span class="ava ${TINT[[...c.id].reduce((a, x) => a + x.charCodeAt(0), 0) % 5]}">${esc([...c.name.trim()][0] || '')}</span>`;
const chips = (list, cur, act) => list.map(([v, t]) => `<button class="chip" data-act="${act}" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(t)}</button>`).join('');
const pick = (box, fn) => box.addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b || !box.contains(b)) return;
  $$('[data-v]', box).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v);
});
const opts = (list, cur) => list.map(([v, t]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(t)}</button>`).join('');
/* a real photo when there is one, the drawing otherwise */
const wigPic = (w, photo) => `<span class="pic">${wigSVG(w)}${photo ? `<img data-photo="${esc(photo)}" loading="lazy" decoding="async" alt="">` : ''}</span>`;
const jobCard = (j, i = 0) => {
  const c = S.client(j.clientId), late = j.due && j.status !== 'delivered' && j.status !== 'ready' && j.due < today();
  return `<a class="item" href="#/job/${esc(j.id)}" style="--i:${i}">${wigPic(j.wig, j.photos.at(-1) || S.wigPhoto(j.wigId))}<span class="txt"><b>${esc(c?.name)}</b><small>${esc(wigName(j.wig))}${j.items.length ? ' · ' + esc(j.items.map(x => x.name).join(', ')) : ''}</small><small class="${late ? 'owe-t' : ''}">${STATUS[j.status]}${j.due && j.status !== 'delivered' ? ' · ' + dayLabel(j.due) : ''}</small><span class="prog">${ORDER.map((x, k) => `<i class="${k <= ORDER.indexOf(j.status) ? 'on' : ''}"></i>`).join('')}</span></span><span class="end">${money(S.total(j))}${payTag(j)}</span></a>`;
};
const debtors = () => S.state.clients.map(c => {
  const jobs = S.jobsOf(c.id).filter(j => S.debt(j) > 0);
  return { c, jobs, sum: r2(jobs.reduce((a, j) => a + S.debt(j), 0)), last: jobs.map(j => j.lastReminder).sort().at(-1) || '' };
}).filter(d => d.sum > 0).sort((a, b) => b.sum - a.sum);
const dueReminders = () => debtors().filter(d => {
  const open = d.jobs.filter(j => j.status === 'ready' || j.status === 'delivered'); if (!open.length) return false;
  const from = [d.last, open.map(j => j.statusAt).sort()[0]].sort().at(-1);
  return daysBetween(from, today()) >= S.state.settings.remindDays;
});
const debtRow = (d, i = 0) => `<div class="item" style="--i:${i}"><a class="grow" href="#/client/${esc(d.c.id)}">${ava(d.c)}<span class="txt"><b>${esc(d.c.name)}</b><small>${d.last ? 'תזכורת ' + dayLabel(d.last) : 'ללא תזכורת'}</small></span><span class="owe-t">${money(d.sum)}</span></a><button class="round wa-b" data-act="remind" data-id="${esc(d.c.id)}" aria-label="תזכורת בוואטסאפ ל${esc(d.c.name)}">${icon('wa')}</button></div>`;
/* ready, paid and still here: a debt gets its own reminder */
const uncollected = () => S.state.jobs.filter(j => j.status === 'ready' && !S.debt(j) && daysBetween([j.lastReminder, j.statusAt].sort().at(-1), today()) >= S.state.settings.remindDays);
const pickupRow = (j, i) => { const c = S.client(j.clientId); return `<div class="item" style="--i:${i}"><a class="grow" href="#/job/${esc(j.id)}">${ava(c)}<span class="txt"><b>${esc(c.name)}</b><small>מוכנה מ-${dayMonth(j.statusAt)}</small></span></a><button class="round wa-b" data-act="wajob" data-id="${esc(j.id)}" aria-label="הודעה בוואטסאפ ל${esc(c.name)}">${icon('wa')}</button></div>`; };
const emptyBox = (text, act, label) => `<div class="empty"><div class="wig-live" data-wig='{"color":"honey","len":"long","wave":"wavy"}'></div><p>${text}</p>${act ? `<button class="btn main" data-act="${act}">${label}</button>` : ''}</div>`;
const topBar = (title, right = '', isBack = false, sub = '') => `<header class="top">${isBack ? `<button class="round" data-act="back" aria-label="חזרה">${icon('back')}</button>` : ''}<h1 tabindex="-1">${sub ? `<small>${esc(sub)}</small>` : ''}${esc(title)}</h1>${right}</header>`;
const wigCard = (j, i) => `<a class="wcard" href="#/job/${esc(j.id)}" style="--i:${i}">${wigPic(j.wig, j.photos.at(-1) || S.wigPhoto(j.wigId))}<b>${esc(S.client(j.clientId)?.name)}</b><small>${STATUS[j.status]}</small></a>`;
const kv = (a, b, cls = '') => `<div class="kv ${cls}"><span>${a}</span>${b}</div>`;

/* ---------- pages ---------- */
const PAGES = {
  home() {
    const s = S.state, t = today(), m = t.slice(0, 7), flow = S.cashflow().filter(x => x.type === 'in');
    const inc = r2(flow.filter(x => x.date.startsWith(m)).reduce((a, x) => a + x.amount, 0));
    /* the same days of last month, so the comparison is fair mid-month */
    const pm = addMonths(m, -1), prev = r2(flow.filter(x => x.date.startsWith(pm) && x.date.slice(8) <= t.slice(8)).reduce((a, x) => a + x.amount, 0));
    const act = s.jobs.filter(j => j.status === 'received' || j.status === 'work'), ready = s.jobs.filter(j => j.status === 'ready'), inShop = [...act, ...ready];
    const owed = r2(debtors().reduce((a, d) => a + d.sum, 0)), rem = dueReminders(), wait = uncollected();
    /* anything overdue is counted under today */
    const day = ui.day < t || ui.day > addDays(t, 6) ? t : ui.day;
    const on = d => inShop.filter(j => j.due && (d === t ? j.due <= t : j.due === d)), week = Array.from({ length: 7 }, (_, i) => addDays(t, i)), list = on(day);
    const sy = Sync.info(), bk = s.settings.lastBackup || s.settings.since;
    const needBk = s.jobs.length > 0 && (sy ? sy.dirty && daysBetween(sy.at ? iso(new Date(sy.at)) : t, t) >= 3 : daysBetween(bk, t) >= 14);
    const date = new Date().toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
    const days = week.map(d => `<button data-act="day" data-v="${d}" aria-pressed="${d === day}" class="h${Math.min(2, on(d).length)}" aria-label="${dayLabel(d)}, ${on(d).length} פאות">${'אבגדהוש'[parse(d).getDay()]}׳<b>${+d.slice(8)}</b><i></i></button>`).join('');
    return `${topBar(s.settings.biz || 'תלתל', `<button class="round" data-act="search" aria-label="חיפוש">${icon('search')}</button><a class="round" href="#/settings" aria-label="הגדרות">${icon('gear')}</a>`, false, date)}
    <a class="hero" href="#/money" style="--i:1"><small>הכנסות החודש</small><span class="big n" dir="ltr" data-roll="${inc}" data-key="inc"></span>${prev ? `<span class="vs"><span dir="ltr">${inc >= prev ? '+' : '−'}${fmt(Math.round(Math.abs(inc - prev) / prev * 100))}%</span> מחודש שעבר</span>` : ''}<canvas id="lock"></canvas></a>
    <div class="stats" style="--i:2"><button data-act="tile" data-v="active"><b>${act.length}</b><span>בעבודה</span></button><button data-act="tile" data-v="ready"><b>${ready.length}</b><span>מוכנות</span></button><a href="#/debts"><b class="${owed ? 'owe-t' : ''}"><span class="n" dir="ltr" data-roll="${owed}" data-key="owed"></span></b><span>חובות</span></a></div>
    ${needBk ? `<div class="sec" style="--i:3"><h2>גיבוי</h2><button class="link" data-act="${sy ? 'sheet' : 'backup'}">גיבוי עכשיו</button></div>` : ''}
    <button class="btn main big-go" style="--i:2" data-act="new">${icon('plus')}קבלת פאה</button>
    ${s.services.length ? '' : `<div class="sec" style="--i:3"><h2>מחירון</h2><a class="link" href="#/prices">הגדרת שירותים</a></div>`}
    ${s.jobs.length ? `<div class="sec" style="--i:3"><h2>השבוע</h2><a class="link" href="#/calendar">ליומן</a></div><div class="week" style="--i:3">${days}</div>${list.length ? `<div class="list gap">${list.map(jobCard).join('')}</div>` : '<p class="none">אין פאות ביום הזה</p>'}` : ''}
    ${rem.length ? `<div class="sec" style="--i:4"><h2>תזכורות לשליחה</h2><a class="link" href="#/debts">כל החובות</a></div><div class="list">${rem.slice(0, 4).map(debtRow).join('')}</div>` : ''}
    ${wait.length ? `<div class="sec" style="--i:4"><h2>מחכות לאיסוף</h2></div><div class="list">${wait.map(pickupRow).join('')}</div>` : ''}
    ${inShop.length ? `<div class="sec" style="--i:5"><h2>בסלון עכשיו</h2><button class="link" data-act="tile" data-v="all">כל הפאות</button></div><div class="rail">${inShop.map(wigCard).join('')}</div>` : ''}`;
  },
  jobs() {
    return `${topBar('פאות', '', true)}<div class="find">${icon('search')}<input id="q" type="search" placeholder="חיפוש" aria-label="חיפוש" value="${esc(ui.jobQ)}"></div>
    <div class="chips wrapd">${chips([['active', 'בעבודה'], ['ready', 'מוכנות'], ['owe', 'חוב'], ['delivered', 'נמסרו'], ['all', 'הכל']], ui.jobs, 'jobfilter')}</div><div id="res" style="margin-top:14px">${jobResults()}</div>`;
  },
  calendar() {
    const map = Plan.booked(), d = ui.day, l = S.state.jobs.filter(j => j.due === d || (d === today() && j.due && j.due < d && Plan.open(j))), work = l.filter(Plan.open).length, c = Plan.capacity(d), ahead = d >= today(), fest = Plan.events(ui.calM);
    return `${topBar('יומן')}<div class="card" style="--i:1">${monthGrid(ui.calM, d, map, 'cal')}</div>
    <div class="sec" style="--i:2"><h2>${longDay(d)}<small>${[Plan.hebDate(d), Plan.event(d)].filter(Boolean).join(' · ')}</small></h2></div><div class="room" style="--i:2">${ahead ? `<span class="tag ${dayState(d, map).full ? 'owe' : c ? 'paid' : 'part'}">${roomText(d, map)}</span><button class="link" data-act="dayoff" data-v="${d}">${c ? 'יום חופש' : 'לפתוח את היום'}</button>` : ''}</div>
    ${l.length ? `<div class="list gap">${l.map(jobCard).join('')}</div>` : '<p class="none">אין פאות ביום הזה</p>'}${work && !c && ahead ? `<button class="btn gap" data-act="movejobs" data-v="${d}">${icon('cal')}העברה לימים פנויים</button>` : ''}
    ${fest.length ? `<div class="sec"><h2>חגים ומועדים</h2></div><div class="list">${fest.map(x => `<button class="item fd" data-act="cal" data-v="${x.from}"><span class="txt"><b>${x.name}</b><small>${Plan.hebDate(x.from)}</small></span><span class="end">${x.from === x.to ? dayMonth(x.from) : `${dayMonth(x.from)} - ${dayMonth(x.to)}`}</span></button>`).join('')}</div>` : ''}`;
  },
  /* one wig and everything ever done to it */
  wig(id) {
    const w = S.wig(id); if (!w) return null;
    const c = S.client(w.clientId), l = S.visits(id), E = esc(id), pics = l.flatMap(j => j.photos.map(p => [j.id, p]));
    return `${topBar(c.name, `<button class="round" data-act="editwig" data-id="${E}" aria-label="עריכה">${icon('edit')}</button>`, true)}
    <div class="show" style="--i:1"><div class="wig-live" data-wig="${esc(JSON.stringify(lookOf(w)))}"></div><h2>${esc(wigName(w))}</h2><small>${[w.label && wigName({ ...w, label: '' }), WAVES[w.wave]?.[0]].filter(Boolean).join(', ')}</small></div>
    <button class="btn main big-go" style="--i:2" data-act="newwig" data-id="${E}">${icon('plus')}קבלת הפאה</button>
    ${pics.length ? `<div class="sec"><h2>תמונות</h2></div><div class="photos">${pics.map(([j, p]) => `<div class="ph"><button data-act="photo" data-id="${esc(j)}" data-v="${esc(p)}" aria-label="תמונה"><img data-photo="${esc(p)}" alt=""></button></div>`).join('')}</div>` : ''}
    <div class="sec" style="--i:3"><h2>היסטוריה</h2></div>${l.length ? `<div class="list">${l.map((j, i) => `<a class="item visit" href="#/job/${esc(j.id)}" style="--i:${i}"><span class="txt"><b>${fullDate(j.created)}</b><small>${esc(j.items.map(x => x.name).join(', '))}</small>${j.note ? `<small>${esc(j.note)}</small>` : ''}</span><span class="end">${money(S.total(j))}${payTag(j)}</span></a>`).join('')}</div>` : '<p class="none">אין היסטוריה</p>'}`;
  },
  clients() {
    return `${topBar('לקוחות', `<button class="round" data-act="newclient" aria-label="לקוח חדש">${icon('plus')}</button>`)}
    <div class="find">${icon('search')}<input id="q" type="search" placeholder="שם או טלפון" aria-label="חיפוש" value="${esc(ui.cliQ)}"></div><div class="${hasContacts ? 'row2' : 'stack'}" style="margin-bottom:12px">${hasContacts ? `<button class="btn" data-act="import">${icon('book')}אנשי קשר</button>` : ''}<button class="btn" data-act="vcf">${icon('card')}כרטיס</button></div><div id="res">${clientResults()}</div>`;
  },
  client(id) {
    const c = S.client(id); if (!c) return null;
    const jobs = S.jobsOf(id).slice().reverse(), d = S.clientDebt(id), got = r2(jobs.reduce((a, j) => a + S.paid(j), 0)), E = esc(id);
    return `${topBar(c.name, `<button class="round" data-act="editclient" data-id="${E}" aria-label="עריכה">${icon('edit')}</button>`, true)}
    <div class="card stack" style="--i:1">${c.phone ? `<div class="kv" style="padding:0;align-items:center"><span class="n" dir="ltr">${esc(showPhone(c.phone))}</span><a class="round" style="background:var(--bg)" href="tel:${esc(c.phone.replace(/[^\d+*#]/g, ''))}" aria-label="שיחה">${icon('phone')}</a></div>` : ''}${c.note ? `<p class="pre">${esc(c.note)}</p>` : ''}
    <div class="row2"><div class="tile rose"><b>${money(d)}</b><span>חוב</span></div><div class="tile mint"><b>${money(got)}</b><span>שולם</span></div></div>
    ${d ? `<button class="btn main" data-act="payclient" data-id="${E}">${icon('money')}קבלת תשלום</button>` : ''}
    <button class="btn wa-b" data-act="wacli" data-id="${E}">${icon('wa')}${d ? 'תזכורת בוואטסאפ' : 'הודעה בוואטסאפ'}</button></div>
    <div class="sec" style="--i:2"><h2>הפאות</h2></div><div class="rail">${S.wigsOf(id).map((w, i) => { const last = S.visits(w.id)[0]; return `<a class="wcard" href="#/wig/${esc(w.id)}" style="--i:${i}">${wigPic(w, S.wigPhoto(w.id))}<b>${esc(wigName(w))}</b><small>${last ? dayLabel(last.created) : 'חדשה'}</small></a>`; }).join('')}<button class="wcard new" data-act="addwig" data-id="${E}">${icon('plus')}<b>פאה חדשה</b></button></div>
    <button class="btn soft" data-act="newfor" data-id="${E}">${icon('plus')}קבלת פאה</button>
    ${jobs.length ? `<div class="sec"><h2>היסטוריה</h2></div><div class="list">${jobs.map(jobCard).join('')}</div>` : ''}`;
  },
  job(id) {
    const j = S.job(id); if (!j) return null;
    const c = S.client(j.clientId), k = ORDER.indexOf(j.status), p = S.paid(j), b = S.balance(j), E = esc(id);
    const steps = ORDER.map((s, i) => `<button data-act="status" data-id="${E}" data-v="${s}" class="${i <= k ? 'on' : ''} ${i === k ? 'now' : ''}" ${i === k ? 'aria-current="step"' : ''}><i>${icon('check')}</i>${STATUS[s]}</button>`).join('');
    const pays = j.payments.map(x => `<div class="kv" style="align-items:center;padding:2px 0"><span>${dayLabel(x.date)}${x.method ? ' · ' + esc(x.method) : ''}</span><span class="mid">${money(x.amount)}<button class="round" data-act="delpay" data-id="${E}" data-v="${esc(x.id)}" aria-label="מחיקת תשלום">${icon('trash')}</button></span></div>`).join('');
    return `${topBar(c.name, `<button class="round" data-act="share" data-id="${E}" aria-label="שיתוף סיכום">${icon('share')}</button><button class="round" data-act="editjob" data-id="${E}" aria-label="עריכה">${icon('edit')}</button>`, true)}
    <a class="show" href="#/wig/${esc(j.wigId)}" style="--i:1"><div class="wig-live" data-wig="${esc(JSON.stringify(j.wig))}"></div><h2>${esc(wigName(j.wig))}</h2><small>${[WAVES[j.wig.wave]?.[0], 'התקבלה ' + dayLabel(j.created), Plan.timeText(Plan.minutes(j))].filter(Boolean).join(' · ')}</small>${payTag(j)}</a>
    <div class="list gap" style="--i:2"><a class="item" href="#/client/${esc(c.id)}">${who(c)}${icon('next')}</a><button class="item" data-act="when" data-id="${E}"><span class="ava lilac">${icon('cal')}</span><span class="txt"><b>${j.due ? longDay(j.due) : 'בחירת תאריך'}</b></span><span class="link">שינוי</span></button></div>
    <div class="card gap" style="--i:2"><div class="steps" style="--p:${k / 3}">${steps}</div></div>
    <div class="row2 gap" style="--i:3"><button class="btn main" data-act="pay" data-id="${E}" ${b <= 0 ? 'disabled' : ''}>${icon('money')}תשלום</button><button class="btn wa-b" data-act="wajob" data-id="${E}">${icon('wa')}הודעה</button></div>
    <div class="card gap" style="--i:4">${j.items.map(i => kv(esc(i.name) + (i.qty > 1 ? ` <span class="n" dir="ltr">×${i.qty}</span>` : ''), money(i.price * i.qty))).join('')}${j.discount ? kv('הנחה', money(-j.discount)) : ''}${kv('סך הכל', money(S.total(j)), 't')}${p ? kv('שולם', money(p)) : ''}${b ? kv(b > 0 ? 'יתרה' : 'זיכוי', money(Math.abs(b)), 't ' + (b > 0 ? 'owe-t' : 'ok-t')) : ''}</div>
    ${pays ? `<div class="sec"><h2>תשלומים</h2></div><div class="card">${pays}</div>` : ''}
    ${j.note ? `<div class="sec"><h2>הערות</h2></div><div class="card pre">${esc(j.note)}</div>` : ''}
    <div class="sec"><h2>תמונות</h2></div><div class="card photos">${photoAdd(`data-job="${E}"`)}${j.photos.map(x => `<div class="ph"><button data-act="photo" data-id="${E}" data-v="${esc(x)}" aria-label="תמונה"><img data-photo="${esc(x)}" alt=""></button></div>`).join('')}</div>`;
  },
  debts() {
    const d = debtors(), sum = r2(d.reduce((a, x) => a + x.sum, 0));
    return `${topBar('חובות', '', true)}<div class="tile rose" style="padding:18px 20px"><b><span class="n" dir="ltr" data-roll="${sum}" data-key="debts" style="font-size:36px"></span></b><span>${d.length === 1 ? 'לקוח אחד' : d.length + ' לקוחות'}</span></div><div class="list gap">${d.map(debtRow).join('')}</div>${d.length ? '' : emptyBox('אין חובות')}`;
  },
  money() {
    const m = ui.month, all = S.cashflow(), now = today().slice(0, 7);
    const sum = (mm, t) => r2(all.filter(x => x.type === t && x.date.startsWith(mm)).reduce((a, x) => a + x.amount, 0));
    const inc = sum(m, 'in'), out = sum(m, 'out');
    /* six months that always include the chosen one, never past today */
    const end = addMonths(m, 2) < now ? addMonths(m, 2) : now, data = Array.from({ length: 6 }, (_, i) => addMonths(end, i - 5)).map(x => [x, sum(x, 'in'), sum(x, 'out')]);
    const top = Math.max(1, ...data.flatMap(d => d.slice(1)));
    const list = all.filter(x => x.date.startsWith(m)), svc = {};
    for (const j of S.state.jobs) if (j.created.startsWith(m)) for (const i of j.items) svc[i.name] = (svc[i.name] || 0) + i.price * i.qty;
    const best = Object.entries(svc).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const bars = data.map(([x, a, b]) => `<button data-act="setmonth" data-v="${x}" aria-pressed="${x === m}" aria-label="${monthLabel(x)}, הכנסות ${fmt(a)}, הוצאות ${fmt(b)}"><span class="pair"><i class="c-in" style="height:${a / top * 100}%"></i><i class="c-out" style="height:${b / top * 100}%"></i></span><span class="lab">${monthLabel(x, 'short')}</span></button>`).join('');
    const rows = list.map((x, i) => {
      const [tag, attr] = x.jobId ? ['a', `href="#/job/${esc(x.jobId)}"`] : ['button', `data-act="editmove" data-id="${esc(x.id)}"`];
      return `<${tag} ${attr} class="item" style="--i:${i};padding-inline-start:16px"><i class="key ${x.type === 'in' ? 'c-in' : 'c-out'}" style="margin:0"></i><span class="txt"><b>${esc(x.title)}</b><small>${dayLabel(x.date)}${x.cat && x.cat !== x.title ? ' · ' + esc(x.cat) : ''}</small></span>${money(x.type === 'in' ? x.amount : -x.amount)}</${tag}>`;
    }).join('');
    return `${topBar('כספים', `<button class="round" data-act="csv" aria-label="ייצוא לאקסל">${icon('down')}</button>`)}
    <div class="mbar"><button class="round" data-act="month" data-v="-1" aria-label="חודש קודם">${icon('back')}</button><b>${monthLabel(m)}</b><button class="round" data-act="month" data-v="1" aria-label="חודש הבא" ${m >= now ? 'disabled style="opacity:.35"' : ''}>${icon('next')}</button></div>
    <div class="card" style="--i:1">${kv('רווח', `<span class="n ${inc - out < 0 ? 'owe-t' : ''}" style="font-size:34px" dir="ltr" data-roll="${r2(inc - out)}" data-key="net"></span>`, 't')}${kv('<i class="key c-in"></i>הכנסות', money(inc))}${kv('<i class="key c-out"></i>הוצאות', money(out))}<div class="bars">${bars}</div></div>
    <div class="row2 gap" style="--i:2"><button class="btn soft" data-act="move" data-v="in">${icon('plus')}הכנסה</button><button class="btn soft" data-act="move" data-v="out">${icon('plus')}הוצאה</button></div>
    ${best.length ? `<div class="sec"><h2>שירותים מובילים</h2></div><div class="card" style="padding-bottom:6px">${best.map(([n, v]) => `<div class="kv" style="border:0;padding:0"><span>${esc(n)}</span>${money(v)}</div><div class="meter"><i style="width:${v / best[0][1] * 100}%"></i></div>`).join('')}</div>` : ''}
    ${rows ? `<div class="sec"><h2>תנועות</h2></div><div class="list">${rows}</div>` : ''}`;
  },
  prices() { return `${topBar('מחירון', '', true)}${svcEditor()}`; },
  settings() {
    const s = S.state.settings;
    const row = (act, ic, t, sub = '') => `<button class="item" data-act="${act}" style="padding-inline:16px">${icon(ic)}<span class="txt"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
    return `${topBar('הגדרות', '', true)}<div class="card stack" style="--i:1"><label class="f">שם העסק<input data-set="biz" maxlength="80" value="${esc(s.biz)}"></label><label class="f">קישור לתשלום<input data-set="payLink" type="url" dir="ltr" maxlength="300" value="${esc(s.payLink)}"></label><label class="f">ימים בין תזכורות<input data-set="remindDays" type="number" inputmode="numeric" min="1" value="${s.remindDays}"></label></div>
    <div class="list gap">${row('prices', 'tag', 'מחירון וזמנים')}${row('hours', 'cal', 'ימי עבודה', workText())}${row('alarm', 'msg', 'תזכורת יומית ביומן')}${row('templates', 'msg', 'נוסח הודעות')}${row('vcf', 'book', 'ייבוא קובץ אנשי קשר')}${row('sheet', 'cloud', 'גיבוי ל-Google Sheets', syncText())}${row('backup', 'share', 'גיבוי לקובץ', s.lastBackup ? 'גיבוי אחרון ' + dayLabel(s.lastBackup) : '')}${row('restore', 'down', 'שחזור מקובץ')}${row('welcome', 'home', 'הגדרה מההתחלה')}${installEvt ? row('install', 'plus', 'התקנה במסך הבית') : ''}</div>`;
  },
};
const workText = () => { const s = S.state.settings; return s.week.map((x, i) => x ? 'אבגדהוש'[i] + '׳' : '').filter(Boolean).join(' ') + ' · ' + Plan.timeText(s.hours * 60) + ' ביום'; };
const clock = t => { const d = new Date(t); return `${dayLabel(iso(d))} ${d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`; };
const SYNC_ERR = { net: 'אין חיבור לגיליון', code: 'קוד שגוי', device: 'הגיליון מחובר לטלפון אחר', script: 'שגיאה בגיליון' };
function syncText() {
  const i = Sync.info(); if (!i) return 'לא מחובר';
  return i.running ? 'מעדכן' : i.error ? SYNC_ERR[i.error] || SYNC_ERR.script : i.dirty ? 'ממתין לעדכון' : i.at ? 'עודכן ' + clock(i.at) : 'מחובר';
}
function jobResults() {
  const q = ui.jobQ.trim().toLowerCase(), f = ui.jobs;
  const inTab = j => f === 'all' || (f === 'active' ? j.status === 'received' || j.status === 'work' : f === 'owe' ? S.debt(j) > 0 : j.status === f);
  const l = S.state.jobs.filter(j => inTab(j) && (!q || [S.client(j.clientId)?.name, wigName(j.wig), ...j.items.map(i => i.name)].join(' ').toLowerCase().includes(q)));
  l.sort((a, b) => f === 'active' || f === 'ready' ? ((a.due || '9') < (b.due || '9') ? -1 : 1) : (a.created > b.created ? -1 : 1));
  return l.length ? `<div class="list">${l.map(jobCard).join('')}</div>` : emptyBox('אין פאות', 'new', 'קבלת פאה');
}
function findClients(q) {
  q = q.trim().toLowerCase(); const d = q.replace(/\D/g, '');
  const tel = c => d.length > 2 && (c.phone.replace(/\D/g, '').includes(d) || waPhone(c.phone).includes(d.replace(/^0/, '')));
  return S.state.clients.filter(c => !q || c.name.toLowerCase().includes(q) || tel(c)).sort((a, b) => a.name.localeCompare(b.name, 'he'));
}
const who = c => `${ava(c)}<span class="txt"><b>${esc(c.name)}</b><small><span dir="ltr">${esc(showPhone(c.phone))}</span></small></span>`;
function clientResults() {
  const l = findClients(ui.cliQ); if (!l.length) return emptyBox('אין לקוחות', 'newclient', 'לקוח חדש');
  return `<div class="list">${l.map((c, i) => { const d = S.clientDebt(c.id); return `<a class="item" href="#/client/${esc(c.id)}" style="--i:${i}">${who(c)}${d ? `<span class="owe-t">${money(d)}</span>` : ''}</a>`; }).join('')}</div>`;
}

/* ---------- drawing ---------- */
const TABS = [['home', '#/', 'בית', 'home'], ['calendar', '#/calendar', 'יומן', 'cal'], null, ['clients', '#/clients', 'לקוחות', 'people'], ['money', '#/money', 'כספים', 'money']];
const PARENT = { job: 'home', jobs: 'home', wig: 'clients', client: 'clients', debts: 'home', prices: 'home', settings: 'home' };
$('#nav').innerHTML = TABS.map(t => t ? `<a href="${t[1]}" data-tab="${t[0]}">${icon(t[3])}${t[2]}</a>` : `<button data-act="new" aria-label="קבלת פאה">${icon('plus')}</button>`).join('');
const scrolls = {}; let here = null, urls = [];
const where = () => { const [p, id] = location.hash.replace(/^#\/?/, '').split('/'); return [p || 'home', id && decodeURIComponent(id)]; };
function draw(entering) {
  let [p, id] = where();
  let html = Object.hasOwn(PAGES, p) ? PAGES[p](id) : null;
  if (html === null) { history.replaceState(history.state, '', '#/'); markSeen(); here = '#/'; p = 'home'; html = PAGES.home(); }
  urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
  view.classList.toggle('enter', !!entering);
  view.innerHTML = html; mount(view);
  $$('#nav a').forEach(a => (a.dataset.tab === (PARENT[p] || p)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
function route(isBack) {
  if (here !== null) scrolls[here] = scrollY;
  here = location.hash || '#/'; markSeen(); draw(true);
  scrollTo(0, isBack ? scrolls[here] || 0 : 0);
}
function mount(root) {
  $$('[data-roll]', root).forEach(e => roll(e, +e.dataset.roll, e.dataset.key));
  $$('[data-wig]', root).forEach(e => { liveWig(e, JSON.parse(e.dataset.wig)); });
  const l = $('#lock', root); if (l) lock(l, S.state.jobs.filter(j => j.status !== 'delivered').map(j => j.wig.color));
  loadPhotos(root, urls);
}
const loadPhotos = (root, bag) => $$('img[data-photo]', root).forEach(async im => {
  const b = await S.getPhoto(im.dataset.photo).catch(() => null);
  if (b && im.isConnected) { const u = URL.createObjectURL(b); bag.push(u); im.src = u; }
});
const undoable = (text, fn) => { const undo = S.commit(fn); toast(text, 'ביטול', undo, 5000, true); };

/* ---------- WhatsApp ---------- */
const nis = n => n > 0 ? fmt(n) + ' ₪' : '';
/* a line whose value is missing (no link, nothing owed) is left out */
function fill(tpl, v) {
  return tpl.split('\n').map(line => {
    let gone = false;
    const out = line.replace(/\{([^{}]+)\}/g, (m, k) => { if (!Object.hasOwn(v, k)) return m; if (!v[k]) gone = true; return v[k]; });
    return gone ? null : out;
  }).filter(l => l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const VARS = ['שם', 'פאה', 'שירותים', 'סכום', 'שולם', 'יתרה', 'תאריך', 'קישור', 'עסק'];
/* friends are called by first name; titles and short forms keep the whole name */
const firstName = n => { const [a, b] = n.trim().split(/\s+/); return !b || a.length < 2 || /[׳״'".]/.test(a) || ['בת', 'הרב', 'הרבנית', 'גברת', 'אמא', 'דודה', 'סבתא'].includes(a) ? n : a; };
function vars(c, jobs) {
  const s = S.state.settings, sum = f => r2(jobs.reduce((a, j) => a + f(j), 0)), bal = sum(S.debt);
  return {
    'שם': firstName(c.name), 'פאה': jobs.map(j => wigName(j.wig)).join(' + '),
    'שירותים': jobs.flatMap(j => j.items.map(i => `${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}: ${fmt(i.price * i.qty)} ₪`)).join('\n'),
    'סכום': nis(sum(S.total)), 'שולם': nis(sum(S.paid)), 'יתרה': nis(bal),
    'תאריך': jobs.length === 1 && jobs[0].due ? `יום ${parse(jobs[0].due).toLocaleDateString('he-IL', { weekday: 'long' }).replace('יום ', '')} ${dayMonth(jobs[0].due)}` : '', 'קישור': bal ? s.payLink : '', 'עסק': s.biz,
  };
}
function message(cid, jobIds, kind, picked = []) {
  const c = S.client(cid); if (!c) return;
  const jobs = jobIds.map(S.job).filter(Boolean), v = vars(c, jobs), T = S.state.settings.templates; let cur = kind;
  /* photos taken here are kept with the wig too */
  const home = [...(jobs.length ? jobs : S.jobsOf(cid))].sort((a, b) => a.created < b.created ? 1 : -1)[0]?.id, sel = new Set(picked), files = new Map(), bag = [];
  const text = k => k === 'free' ? `היי ${firstName(c.name)}, ` : fill(T[k], v);
  sheet({
    title: 'הודעה ל' + c.name,
    html: `<div class="chips wrapd" id="k">${opts([...(jobs.length ? Object.entries(MSG) : []), ['free', 'חופשי']], cur)}</div><textarea id="t" rows="8" aria-label="נוסח ההודעה">${esc(text(cur))}</textarea>${home ? '<div class="photos" id="ph"></div>' : ''}<button class="btn wa-b" id="go"></button>`,
    onClose: () => letGo(bag),
    onOpen(r) {
      const label = () => { $('#go', r).innerHTML = icon('wa') + (!sel.size ? 'פתיחה בוואטסאפ' : sel.size === 1 ? 'שליחה עם תמונה' : `שליחה עם ${sel.size} תמונות`); };
      /* files are read ahead, because the share menu must open right on the tap */
      const show = async () => {
        label(); if (!home) return;
        const l = [...new Set([...(S.job(home)?.photos || []), ...jobIds.flatMap(id => S.job(id)?.photos || [])])].reverse();
        $('#ph', r).innerHTML = photoAdd('') + l.map(p => `<button class="pk" data-p="${esc(p)}" aria-pressed="${sel.has(p)}" aria-label="צירוף התמונה"><img data-photo="${esc(p)}" alt=""><span class="tick">${icon('check')}</span></button>`).join('');
        loadPhotos($('#ph', r), bag);
        for (const p of l) if (!files.has(p)) { const b = await S.getPhoto(p).catch(() => null); if (b) files.set(p, new File([b], `wig-${files.size + 1}.jpg`, { type: b.type || 'image/jpeg' })); }
      };
      if (home) {
        $('#ph', r).onchange = async e => {
          const ids = await savePhotos([...e.target.files]); if (!ids.length) return;
          S.commit(s => { s.jobs.find(x => x.id === home)?.photos.push(...ids); }); ids.forEach(p => sel.add(p)); show();
        };
        $('#ph', r).onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const p = b.dataset.p; sel.delete(p) || sel.add(p); b.setAttribute('aria-pressed', sel.has(p)); label(); };
      }
      show();
      pick($('#k', r), k => { cur = k; $('#t', r).value = text(k); });
      $('#go', r).onclick = async () => {
        const body = $('#t', r).value.trim(); if (!body) return;
        const pics = [...sel].map(p => files.get(p)).filter(Boolean);
        /* a WhatsApp link carries text only, so photos go through the phone's share menu */
        if (pics.length && navigator.canShare?.({ files: pics })) {
          try { await navigator.share({ files: pics, text: body }); } catch (e) { if (e.name !== 'AbortError') toast('השיתוף נכשל'); return; }
        } else if (pics.length) { pics.forEach(f => download(f, f.name)); toast('התמונות נשמרו במכשיר'); }
        /* no phone: WhatsApp asks who to send to */
        if (!pics.length || !navigator.canShare?.({ files: pics })) window.open(`https://wa.me/${waPhone(c.phone)}?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
        const asks = cur === 'remind' || cur === 'ready';
        await closeSheets(1);
        if (asks && jobs.length) S.commit(s => { for (const j of s.jobs) if (jobIds.includes(j.id)) j.lastReminder = today(); });
      };
    },
  });
}
const kindFor = j => j.status === 'ready' ? 'ready' : j.status === 'delivered' ? (S.debt(j) ? 'remind' : 'paid') : 'received';
const remindClient = id => message(id, S.jobsOf(id).filter(j => S.debt(j) > 0).map(j => j.id), 'remind');

/* ---------- clients ---------- */
async function pickContacts(multiple) {
  try {
    const l = await navigator.contacts.select(['name', 'tel'], { multiple });
    return l.map(c => { const phone = bestTel(c.tel); return { name: ((c.name || []).find(Boolean) || phone).trim(), phone }; }).filter(c => c.name);
  } catch (e) { console.warn(e); return []; }
}
const byPhone = p => { const k = waPhone(p); return k && S.state.clients.find(c => waPhone(c.phone) === k); };
function addMany(list) {
  const seen = new Set(), add = [];
  for (const c of list) {
    const k = waPhone(c.phone) || c.name;
    if (seen.has(k) || byPhone(c.phone) || (!waPhone(c.phone) && S.state.clients.some(x => x.name === c.name))) continue;
    seen.add(k); add.push({ id: uid(), name: c.name.slice(0, 120), phone: c.phone, note: '', created: today() });
  }
  if (!add.length) return toast('הלקוחות כבר קיימים');
  undoable(add.length === 1 ? 'לקוח אחד נוסף' : `${add.length} לקוחות נוספו`, s => s.clients.push(...add));
}
const importContacts = async () => { const l = await pickContacts(true); if (l.length) addMany(l); };
function chooseFile(accept, fn) {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept, className: 'vh' }); document.body.append(i);
  i.onchange = () => { const f = i.files[0]; i.remove(); if (f) fn(f); }; i.oncancel = () => i.remove(); i.click();
}
const CARD = '.vcf,text/vcard,text/x-vcard';
const importVcf = () => chooseFile(CARD, async f => takeCards(parseVcf(await f.text())));
/* one card opens a filled form, several open a list to choose from */
function takeCards(l) {
  if (!l.length) return toast('לא נמצא איש קשר');
  if (l.length > 1) return chooseMany(l.sort((a, b) => a.name.localeCompare(b.name, 'he')));
  const old = byPhone(l[0].phone); if (old) { go('#/client/' + old.id); return toast('הלקוח כבר קיים'); }
  clientForm(null, l[0]);
}
function chooseMany(l) {
  const on = new Set();
  sheet({
    title: 'בחירת לקוחות', full: true, html: `<div class="find" style="margin:0">${icon('search')}<input id="cq" type="search" placeholder="חיפוש" aria-label="חיפוש"></div><div class="list" id="cl"></div><div class="foot"><button class="btn main" id="ok" disabled>הוספה</button></div>`,
    onOpen(r) {
      const show = () => {
        const q = $('#cq', r).value.trim().toLowerCase();
        $('#cl', r).innerHTML = l.map((c, i) => [c, i]).filter(([c]) => !q || c.name.toLowerCase().includes(q)).slice(0, 200).map(([c, i]) => `<button class="item svc" style="padding-inline:16px 44px" data-v="${i}" aria-pressed="${on.has(i)}"><span class="txt"><b>${esc(c.name)}</b><small><span dir="ltr">${esc(showPhone(c.phone))}</span></small></span><span class="tick">${icon('check')}</span></button>`).join('');
      };
      show(); $('#cq', r).oninput = show;
      $('#cl', r).onclick = e => {
        const b = e.target.closest('[data-v]'); if (!b) return; const i = +b.dataset.v;
        on.has(i) ? on.delete(i) : on.add(i); b.setAttribute('aria-pressed', on.has(i));
        $('#ok', r).disabled = !on.size; $('#ok', r).textContent = on.size ? `הוספה (${on.size})` : 'הוספה';
      };
      $('#ok', r).onclick = async () => { await closeSheets(1); addMany([...on].map(i => l[i])); };
    },
  });
}
function bad(el) {
  el.classList.remove('err'); void el.offsetWidth; el.classList.add('err'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  if (el.matches('input,textarea')) { el.focus({ preventScroll: true }); el.addEventListener('input', () => el.classList.remove('err'), { once: true }); }
}
function clientForm(id, preset = {}, done) {
  const c = id ? S.client(id) : { name: preset.name || '', phone: preset.phone || '', note: '' };
  sheet({
    title: id ? 'עריכת לקוח' : 'לקוח חדש',
    html: `${id ? '' : `<div class="${hasContacts ? 'row2' : 'stack'}">${hasContacts ? `<button class="btn" id="ct">${icon('book')}אנשי קשר</button>` : ''}<button class="btn" id="cd">${icon('card')}כרטיס</button></div>`}<label class="f">שם<input id="n" maxlength="120" autocomplete="off" value="${esc(c.name)}"></label><label class="f">טלפון<input id="p" type="tel" maxlength="40" autocomplete="off" value="${esc(c.phone)}"></label><label class="f">הערות<textarea id="o" rows="3" maxlength="2000">${esc(c.note)}</textarea></label><button class="btn main" id="ok">שמירה</button>${id ? '<button class="btn bad" id="del">מחיקה</button>' : ''}`,
    onOpen(r) {
      const put = x => { if (x) { $('#n', r).value = x.name; $('#p', r).value = x.phone; } };
      if (!id && hasContacts) $('#ct', r).onclick = async () => put((await pickContacts(false))[0]);
      if (!id) $('#cd', r).onclick = () => chooseFile(CARD, async f => { const [x] = parseVcf(await f.text()); x ? put(x) : toast('לא נמצא איש קשר'); });
      $('#ok', r).onclick = async () => {
        const v = { name: $('#n', r).value.trim(), phone: $('#p', r).value.trim(), note: $('#o', r).value.trim() };
        if (!v.name) return bad($('#n', r));
        if (v.phone && waPhone(v.phone).length < 8) return bad($('#p', r));
        const dup = byPhone(v.phone); if (dup && dup.id !== id) { bad($('#p', r)); return toast('הטלפון שמור אצל ' + dup.name); }
        const nid = id || uid(); await closeSheets(1);
        S.commit(s => id ? Object.assign(s.clients.find(x => x.id === id) || {}, v) : s.clients.push({ id: nid, ...v, created: today() }));
        if (done) done(nid); else if (!id) go('#/client/' + nid);
      };
      if (id) $('#del', r).onclick = async () => {
        if (S.jobsOf(id).length) return toast('אי אפשר למחוק לקוח עם פאות');
        await closeSheets(1); go('#/clients', { replace: true }); undoable('הלקוח נמחק', s => { s.clients = s.clients.filter(x => x.id !== id); s.wigs = s.wigs.filter(w => w.clientId !== id); });
      };
    },
  });
}
function clientPicker(fn) {
  sheet({
    title: 'לקוח', full: true,
    html: `<div class="find" style="margin:0">${icon('search')}<input id="cq" type="search" placeholder="שם או טלפון" aria-label="חיפוש"></div><div class="${hasContacts ? 'row2' : 'stack'}"><button class="btn" id="nw">${icon('plus')}לקוח חדש</button>${hasContacts ? `<button class="btn" id="ct">${icon('book')}אנשי קשר</button>` : ''}</div><div class="list" id="cl"></div>`,
    onOpen(r) {
      const show = () => { $('#cl', r).innerHTML = findClients($('#cq', r).value).slice(0, 100).map(c => `<button class="item" data-v="${esc(c.id)}">${who(c)}</button>`).join(''); };
      const choose = async id => { await closeSheets(1); fn(id); };
      show(); $('#cq', r).oninput = show;
      $('#cl', r).onclick = e => { const b = e.target.closest('[data-v]'); if (b) choose(b.dataset.v); };
      $('#nw', r).onclick = () => { const q = $('#cq', r).value.trim(), tel = /^[\d+\-\s()]+$/.test(q); clientForm(null, tel ? { phone: q } : { name: q }, choose); };
      if (hasContacts) $('#ct', r).onclick = async () => {
        const [x] = await pickContacts(false); if (!x) return;
        const old = byPhone(x.phone); if (old) return choose(old.id);
        const id = uid(); S.commit(s => s.clients.push({ id, name: x.name, phone: x.phone, note: '', created: today() })); choose(id);
      };
    },
  });
}

function wigForm(id, clientId) {
  const old = id && S.wig(id), w = old ? lookOf(old) : { color: 'chestnut', len: 'long', wave: 'straight', label: '' };
  sheet({
    title: old ? 'עריכת פאה' : 'פאה חדשה', html: `${lookHtml(w)}<button class="btn main" id="ok">שמירה</button>${old && !S.visits(id).length ? '<button class="btn bad" id="del">מחיקה</button>' : ''}`,
    onOpen(r) {
      wireLook(r, w);
      $('#ok', r).onclick = async () => {
        await closeSheets(1);
        S.commit(s => { if (!old) return s.wigs.push({ id: uid(), clientId, ...w, created: today() }); Object.assign(s.wigs.find(x => x.id === id) || {}, w); for (const j of s.jobs) if (j.wigId === id) j.wig = { ...w }; });
      };
      if ($('#del', r)) $('#del', r).onclick = async () => { await closeSheets(1); go('#/client/' + old.clientId, { replace: true }); undoable('הפאה נמחקה', s => { s.wigs = s.wigs.filter(x => x.id !== id); }); };
    },
  });
}

/* ---------- photos ---------- */
/* capture opens the camera itself; the other button opens the gallery */
const photoAdd = attr => [['cam', 'צילום', 'capture="environment"'], ['image', 'גלריה', 'multiple']].map(([ic, n, how]) => `<label class="add"><input class="vh" type="file" accept="image/*" ${how} data-photos ${attr}>${icon(ic)}${n}</label>`).join('');
async function shrink(file) {
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1280 / Math.max(im.width, im.height));
  const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close();
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('encode')), 'image/jpeg', .82));
}
async function savePhotos(files) {
  const ids = [];
  for (const f of files) try { const id = uid(); await S.putPhoto(id, await shrink(f)); ids.push(id); } catch (e) { console.error(e); toast('התמונה לא נשמרה'); }
  return ids;
}
const letGo = bag => setTimeout(() => bag.forEach(u => URL.revokeObjectURL(u)), 400);
function photoSheet(jid, pid) {
  const bag = [];
  sheet({
    title: 'תמונה', html: `<img class="bigph" data-photo="${esc(pid)}" alt=""><button class="btn wa-b" id="wa">${icon('wa')}שליחה בוואטסאפ</button><button class="btn bad" id="del">מחיקה</button>`, onClose: () => letGo(bag),
    onOpen(r) {
      loadPhotos(r, bag);
      $('#wa', r).onclick = async () => { const j = S.job(jid); await closeSheets(1); if (j) message(j.clientId, [jid], kindFor(j), [pid]); };
      $('#del', r).onclick = async () => { await closeSheets(1); undoable('התמונה נמחקה', s => { const j = s.jobs.find(x => x.id === jid); if (j) j.photos = j.photos.filter(x => x !== pid); }); };
    },
  });
}

/* ---------- taking in a wig ---------- */
/* a half-filled form is kept on the phone: Android may close the app while its camera is open */
const DRAFT = 'taltal.draft';
const keepDraft = (f, open) => { if (DEMO === null) try { f ? localStorage.setItem(DRAFT, JSON.stringify({ f, open, at: Date.now() })) : localStorage.removeItem(DRAFT); } catch (e) { console.warn(e); } };
function loadDraft() {
  if (DEMO !== null) return false;
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT)); if (!d || !Array.isArray(d.f?.items) || !Array.isArray(d.f.photos)) return false;
    draft = { ...blank(), ...d.f }; return d.open && Date.now() - d.at < 36e5;
  } catch { return false; }
}
const blank = () => ({ clientId: '', wigId: '', wig: { color: 'chestnut', len: 'long', wave: 'straight', label: '' }, items: [], discount: 0, due: '', auto: true, note: '', photos: [], pay: 'owe', part: '', method: METHODS[0] });
function jobForm(id, clientId, wigId) {
  const old = id && S.job(id); let f = old ? structuredClone(old) : draft || blank(); if (!old) draft = null;
  if (clientId) { if (f.clientId && f.clientId !== clientId) f = blank(); f.clientId = clientId; }
  if (wigId) f.wigId = wigId; if (!old && !S.wig(f.wigId)) f.wigId = '';
  if (f.clientId && !S.client(f.clientId)) f.clientId = '';
  const filled = () => f.clientId || f.items.length || f.photos.length || f.note, hold = () => { if (document.hidden && !old && filled()) keepDraft(f, true); };
  let saved = false; const bag = [], sum = () => S.total(f);
  const payHtml = old ? '' : `<h3>תשלום</h3><div class="chips wrapd" id="pay">${opts([['owe', 'חוב'], ['part', 'שולם חלקית'], ['full', 'שולם']], f.pay)}</div><div class="stack" id="paybox"><label class="f" id="partl">סכום ששולם<input id="part" type="number" inputmode="decimal" min="0" value="${esc(f.part)}"></label><div class="chips wrapd" id="met">${opts(METHODS.map(m => [m, m]), f.method)}</div></div>`;
  sheet({
    title: old ? 'עריכת פאה' : 'קבלת פאה', full: true,
    onClose() {
      letGo(bag); document.removeEventListener('visibilitychange', hold); if (old) return;
      if (!saved && filled()) { draft = f; keepDraft(f, false); toast('הטיוטה נשמרה', 'מחיקה', () => { draft = null; keepDraft(null); }); } else keepDraft(null);
    },
    html: `<button class="item" id="cli"></button>
    <div class="stack" id="wigbox"></div>
    <h3>מה עושים</h3><div id="again"></div><div class="svcs" id="svcs"></div><div class="stack" id="lines"></div>
    <h3>מתי תהיה מוכנה</h3><button class="item" id="when"></button>
    ${payHtml}<h3>תמונות</h3><div class="photos" id="ph"></div>
    <div class="stack"><label class="f">הנחה<input id="disc" type="number" inputmode="decimal" min="0" value="${f.discount || ''}"></label><label class="f">הערות<textarea id="note" rows="3" maxlength="2000">${esc(f.note)}</textarea></label></div>
    ${old ? '<button class="btn bad" id="del">מחיקת הפאה</button>' : ''}
    <div class="foot"><div class="sum"><small>סך הכל</small><span class="n" dir="ltr" id="sum" data-v="${sum()}"></span></div><button class="btn main" id="ok">שמירה</button></div>`,
    onOpen(r) {
      document.addEventListener('visibilitychange', hold);
      const q = s => $(s, r), refresh = () => { roll(q('#sum'), sum()); when(); };
      /* the first day with enough room, until another day is picked by hand */
      const when = () => {
        if (f.auto) f.due = f.items.length ? Plan.firstFree(Plan.minutes(f), id) : '';
        q('#when').innerHTML = `<span class="ava lilac">${icon('cal')}</span><span class="txt"><b>${f.due ? longDay(f.due) : f.items.length ? 'בחירת תאריך' : 'לפי השירותים'}</b>${f.items.length ? `<small>${Plan.timeText(Plan.minutes(f))} עבודה</small>` : ''}</span><span class="link">שינוי</span>`;
      };
      /* the customer's saved wigs; a new one opens the look editor */
      const wigs = () => {
        const mine = f.clientId ? S.wigsOf(f.clientId) : [], box = q('#wigbox');
        box.innerHTML = `${mine.length ? `<h3>איזו פאה</h3><div class="rail" id="mine">${mine.map(w => `<button class="wcard" data-w="${esc(w.id)}" aria-pressed="${w.id === f.wigId}">${wigPic(w, S.wigPhoto(w.id))}<b>${esc(wigName(w))}</b></button>`).join('')}<button class="wcard new" data-w="" aria-pressed="${!f.wigId}">${icon('plus')}<b>פאה חדשה</b></button></div>` : ''}${f.wigId ? '' : lookHtml(f.wig)}`;
        loadPhotos(box, bag); if (!f.wigId) wireLook(box, f.wig);
        if (mine.length) q('#mine').onclick = e => { const b = e.target.closest('[data-w]'); if (b && b.dataset.w !== f.wigId) { f.wigId = b.dataset.w; const x = $('#mine', r).scrollLeft; wigs(); $('#mine', r).scrollLeft = x; again(); } };
      };
      const again = () => {
        const last = !old && f.wigId && S.visits(f.wigId)[0]; q('#again').innerHTML = last && !f.items.length ? `<button class="btn">${icon('check')}כמו בפעם הקודמת: ${esc(last.items.map(i => i.name).join(', '))}</button>` : '';
        const b = $('#again button', r); if (!b) return;
        /* same services, today's prices and times */
        b.onclick = () => { f.items = last.items.map(i => { const s = S.state.services.find(x => x.id === i.sid); return { ...i, ...(s && { name: s.name, price: s.price, mins: s.mins }) }; }); svcs(); lines(); refresh(); again(); };
      };
      const cli = () => { const c = S.client(f.clientId); q('#cli').innerHTML = c ? who(c) : `<span class="ava lilac">${icon('people')}</span><span class="txt"><b>בחירת לקוח</b></span>`; q('#cli').classList.remove('err'); };
      const svcs = () => { q('#svcs').innerHTML = S.state.services.map(s => `<button class="svc" data-v="${esc(s.id)}" aria-pressed="${f.items.some(i => i.sid === s.id)}"><b>${esc(s.name)}</b>${s.price ? money(s.price) : ''}<span class="tick">${icon('check')}</span></button>`).join('') + `<button class="svc add" id="adds">${icon('plus')}שירות אחר</button>`; };
      const lines = () => { q('#lines').innerHTML = f.items.map((i, k) => `<div class="line"><b>${esc(i.name)}</b><span class="qty"><button data-q="1" data-k="${k}" aria-label="עוד ${esc(i.name)}">+</button><span>${i.qty}</span><button data-q="-1" data-k="${k}" aria-label="פחות ${esc(i.name)}">−</button></span><input type="number" inputmode="decimal" min="0" data-k="${k}" aria-label="מחיר ${esc(i.name)}" placeholder="מחיר" value="${i.price || ''}"></div>`).join(''); };
      const photos = () => { q('#ph').innerHTML = photoAdd('') + f.photos.map(p => `<div class="ph"><img data-photo="${esc(p)}" alt=""><button class="round" data-rm="${esc(p)}" aria-label="הסרת תמונה">${icon('x')}</button></div>`).join(''); loadPhotos(q('#ph'), bag); };
      const pay = () => { if (old) return; q('#paybox').style.display = f.pay === 'owe' ? 'none' : ''; q('#partl').style.display = f.pay === 'part' ? '' : 'none'; };
      if (!old && f.clientId && !f.wigId) f.wigId = S.jobsOf(f.clientId).at(-1)?.wigId || '';
      cli(); wigs(); again(); svcs(); lines(); photos(); pay(); refresh();
      q('#cli').onclick = () => clientPicker(cid => { if (cid !== f.clientId) { f.clientId = cid; f.wigId = S.jobsOf(cid).at(-1)?.wigId || S.wigsOf(cid)[0]?.id || ''; } cli(); wigs(); again(); });
      q('#note').oninput = e => { f.note = e.target.value.trim(); };
      q('#disc').oninput = e => { f.discount = num(e.target.value); refresh(); };
      q('#svcs').onclick = e => {
        if (e.target.closest('#adds')) return freeItem(i => { f.items.push(i); svcs(); lines(); refresh(); });
        const b = e.target.closest('[data-v]'); if (!b) return;
        const s = S.state.services.find(x => x.id === b.dataset.v), k = f.items.findIndex(i => i.sid === s.id);
        k >= 0 ? f.items.splice(k, 1) : f.items.push({ sid: s.id, name: s.name, price: s.price, mins: s.mins, qty: 1 });
        b.setAttribute('aria-pressed', k < 0); navigator.vibrate?.(8); lines(); refresh(); again();
      };
      q('#lines').onclick = e => {
        const b = e.target.closest('[data-q]'); if (!b) return; const i = f.items[b.dataset.k]; i.qty = Math.min(99, i.qty + +b.dataset.q);
        if (i.qty < 1) { f.items.splice(b.dataset.k, 1); svcs(); } lines(); refresh();
      };
      q('#lines').oninput = e => { f.items[e.target.dataset.k].price = num(e.target.value); refresh(); };
      q('#when').onclick = () => datePicker(Plan.minutes(f), id, f.due, d => { f.auto = false; f.due = d; when(); });
      q('#ph').onchange = async e => { f.photos.push(...await savePhotos([...e.target.files])); photos(); };
      q('#ph').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { f.photos = f.photos.filter(p => p !== b.dataset.rm); photos(); } };
      if (!old) { pick(q('#pay'), v => { f.pay = v; pay(); }); pick(q('#met'), v => { f.method = v; }); q('#part').oninput = e => { f.part = e.target.value; }; }
      q('#ok').onclick = async () => {
        if (!f.clientId) return bad(q('#cli'));
        if (!f.items.length) { toast('לא נבחרו שירותים'); return bad(q('#svcs')); }
        const t = sum(), part = num(f.part); if (!old && f.pay === 'part' && (!part || part > t)) return bad(q('#part'));
        const known = S.wig(f.wigId), fresh = known ? null : { id: uid(), clientId: f.clientId, ...f.wig, created: today() };
        const base = { clientId: f.clientId, wigId: known ? known.id : fresh.id, wig: lookOf(known || f.wig), items: f.items, discount: f.discount, due: f.due, note: f.note, photos: f.photos };
        saved = true; await closeSheets(1);
        if (old) return S.commit(s => { if (fresh) s.wigs.push(fresh); Object.assign(s.jobs.find(x => x.id === id) || {}, base); });
        const nid = uid(), amount = f.pay === 'full' ? t : f.pay === 'part' ? part : 0;
        S.commit(s => { if (fresh) s.wigs.push(fresh); s.jobs.push({ id: nid, ...base, status: 'received', statusAt: today(), created: today(), lastReminder: '', payments: amount ? [{ id: uid(), amount, method: f.method, date: today() }] : [] }); });
        go('#/job/' + nid); toast('הפאה נשמרה', 'הודעה בוואטסאפ', () => message(f.clientId, [nid], 'received'));
        if (f.pay === 'full' && t) curls();
      };
      if (old) q('#del').onclick = async () => { saved = true; await closeSheets(1); go('#/jobs', { replace: true }); undoable('הפאה נמחקה', s => { s.jobs = s.jobs.filter(x => x.id !== id); }); };
    },
  });
}
function datePicker(mins, except, cur, fn) {
  let m = (cur || today()).slice(0, 7); if (m < today().slice(0, 7)) m = today().slice(0, 7);
  sheet({
    title: 'מתי תהיה מוכנה', html: '<div id="g"></div><button class="btn" id="near">היום הפנוי הקרוב</button>',
    onOpen(r) {
      const map = Plan.booked(except), show = () => { $('#g', r).innerHTML = monthGrid(m, cur, map, 'pk', true); }, done = async d => { await closeSheets(1); fn(d); };
      show();
      $('#g', r).onclick = async e => {
        const b = e.target.closest('[data-v]'); if (!b || b.disabled) return;
        if (b.dataset.act === 'pkm') { m = addMonths(m, +b.dataset.v); return show(); }
        const s = dayState(b.dataset.v, map); await done(b.dataset.v); if (!s.c || s.m + mins > s.c) toast(s.c ? 'אין מספיק זמן ביום הזה' : 'זה לא יום עבודה');
      };
      $('#near', r).onclick = () => { const d = Plan.firstFree(mins, except); d ? done(d) : toast('אין יום פנוי'); };
    },
  });
}
function freeItem(fn) {
  sheet({
    title: 'שירות אחר', html: `<label class="f">שם<input id="n" maxlength="80" autocomplete="off"></label><label class="f">מחיר<input id="p" type="number" inputmode="decimal" min="0"></label><label class="f">זמן עבודה${timeSelect('id="t"', 60)}</label><label class="kv tickrow"><span>שמירה במחירון</span><input id="s" type="checkbox" checked></label><button class="btn main" id="ok">הוספה</button>`,
    onOpen(r) {
      $('#ok', r).onclick = async () => {
        const mins = +$('#t', r).value, name = $('#n', r).value.trim(), price = num($('#p', r).value); if (!name) return bad($('#n', r));
        const svc = $('#s', r).checked ? newSvc(name, price, mins) : null, sid = svc?.id || ''; await closeSheets(1);
        if (svc) S.commit(s => s.services.push(svc)); fn({ sid, name, price, mins, qty: 1 });
      };
    },
  });
}

/* ---------- money ---------- */
const amountField = v => `<label class="f">סכום<input id="a" class="bigin" type="number" inputmode="decimal" min="0" value="${v}"></label>`;
function payForm({ title, max, save }) {
  let method = METHODS[0];
  sheet({
    title, html: `${amountField(max)}<div class="chips wrapd" id="m">${opts(METHODS.map(m => [m, m]), method)}</div><label class="f">תאריך<input id="d" type="date" value="${today()}" max="${today()}"></label><button class="btn main" id="ok">שמירה</button>`,
    onOpen(r) {
      pick($('#m', r), v => { method = v; });
      $('#ok', r).onclick = async () => {
        const a = num($('#a', r).value); if (!a || a > max) return bad($('#a', r));
        const date = $('#d', r).value || today(); await closeSheets(1); save({ amount: a, method, date }); if (a === max) curls();
      };
    },
  });
}
function moveForm(type, id) {
  const o = id && S.state.moves.find(m => m.id === id), t = o ? o.type : type, cats = t === 'in' ? IN_CATS : OUT_CATS; let cat = o?.cat || cats[0];
  sheet({
    title: t === 'in' ? 'הכנסה' : 'הוצאה', html: `${amountField(o?.amount || '')}<div class="chips wrapd" id="c">${opts(cats.map(c => [c, c]), cat)}</div><label class="f">פירוט<input id="n" maxlength="300" autocomplete="off" value="${esc(o?.note)}"></label><label class="f">תאריך<input id="d" type="date" max="${today()}" value="${o?.date || today()}"></label><button class="btn main" id="ok">שמירה</button>${o ? '<button class="btn bad" id="del">מחיקה</button>' : ''}`,
    onOpen(r) {
      pick($('#c', r), v => { cat = v; });
      $('#ok', r).onclick = async () => {
        const amount = num($('#a', r).value), date = $('#d', r).value || today(); if (!amount) return bad($('#a', r)); if (date > today()) return bad($('#d', r));
        const v = { type: t, amount, cat, note: $('#n', r).value.trim(), date }; await closeSheets(1); ui.month = date.slice(0, 7);
        undoable('נשמר', s => o ? Object.assign(s.moves.find(m => m.id === id) || {}, v) : s.moves.push({ id: uid(), ...v }));
      };
      if (o) $('#del', r).onclick = async () => { await closeSheets(1); undoable('נמחק', s => { s.moves = s.moves.filter(m => m.id !== id); }); };
    },
  });
}
function serviceForm(id) {
  const o = id ? S.state.services.find(s => s.id === id) : { name: '', price: '' };
  sheet({
    title: id ? 'עריכת שירות' : 'שירות חדש', html: `<label class="f">שם<input id="n" maxlength="80" autocomplete="off" value="${esc(o.name)}"></label><label class="f">מחיר<input id="p" type="number" inputmode="decimal" min="0" value="${o.price || ''}"></label><label class="f">זמן עבודה${timeSelect('id="t"', o.mins ?? 60)}</label><button class="btn main" id="ok">שמירה</button>${id ? '<button class="btn bad" id="del">מחיקה</button>' : ''}`,
    onOpen(r) {
      $('#ok', r).onclick = async () => {
        const v = { name: $('#n', r).value.trim(), price: num($('#p', r).value), mins: +$('#t', r).value }; if (!v.name) return bad($('#n', r));
        await closeSheets(1); S.commit(s => id ? Object.assign(s.services.find(x => x.id === id) || {}, v) : s.services.push(newSvc(v.name, v.price, v.mins)));
      };
      if (id) $('#del', r).onclick = async () => { await closeSheets(1); undoable('השירות נמחק', s => { s.services = s.services.filter(x => x.id !== id); }); };
    },
  });
}
/* working days and hours: used in the first run and in settings */
const hoursEditor = () => { const s = S.state.settings; return `<div class="wd">${[...'אבגדהוש'].map((x, i) => `<button data-wd="${i}" aria-pressed="${s.week[i]}">${x}׳</button>`).join('')}</div><div class="stepper"><button data-hr=".5" aria-label="עוד">+</button><b>${Plan.timeText(s.hours * 60)}<small>ביום</small></b><button data-hr="-.5" aria-label="פחות">−</button></div>`; };
function wireHours(box) {
  const show = () => { box.innerHTML = hoursEditor(); }; show();
  box.onclick = e => {
    const b = e.target.closest('[data-wd],[data-hr]'); if (!b) return;
    S.commit(s => { const x = s.settings; if (b.dataset.wd) x.week[b.dataset.wd] = !x.week[b.dataset.wd]; else x.hours = Math.min(16, Math.max(.5, x.hours + +b.dataset.hr)); }, true); show();
  };
}
function hoursForm() {
  sheet({ title: 'ימי עבודה', html: '<div class="stack" id="h"></div><button class="btn main" id="ok">שמירה</button>', onClose: () => setTimeout(draw), onOpen(r) { wireHours($('#h', r)); $('#ok', r).onclick = () => closeSheets(1); } });
}
/* the phone's own calendar rings every working day; a closed web app cannot */
function alarmForm() {
  sheet({ title: 'תזכורת יומית', html: '<label class="f">שעה<input id="h" type="time" value="10:00" class="bigin"></label><button class="btn main" id="ok">הוספה ליומן Google</button>', onOpen(r) { $('#ok', r).onclick = async () => { const h = $('#h', r).value || '10:00'; alarm(h); await closeSheets(1); }; } });
}
function alarm(h) {
  const s = S.state.settings, on = s.week.map((x, i) => x && ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][i]).filter(Boolean); if (!on.length) return toast('אין ימי עבודה');
  let d = addDays(today(), 1); while (!s.week[parse(d).getDay()]) d = addDays(d, 1);
  const at = d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00', q = new URLSearchParams({ action: 'TEMPLATE', text: 'תלתל: הפאות והתזכורות של היום', dates: `${at}/${at}`, ctz: 'Asia/Jerusalem', recur: 'RRULE:FREQ=WEEKLY;BYDAY=' + on.join(','), details: location.origin + location.pathname });
  window.open('https://calendar.google.com/calendar/render?' + q, '_blank', 'noopener');
}
/* first run: one question on each screen */
function welcome() {
  let k = 0, t = 0; const EVERY = [[1, 'כל יום'], [3, 'כל 3 ימים'], [7, 'כל שבוע'], [14, 'כל שבועיים']], halo = '<div class="halo"><div class="wig-live"></div></div>';
  const STEPS = [
    {
      html: () => `<div class="hello">${halo}<h2>איך קוראים לסלון?</h2><input id="b" maxlength="80" autocomplete="organization" aria-label="שם הסלון" value="${esc(S.state.settings.biz)}"></div>`,
      on(r) {
        const w = liveWig($('.wig-live', r), { color: 'honey', len: 'long', wave: 'wavy' }), looks = [['chestnut', 'bob', 'straight'], ['black', 'long', 'curly'], ['blonde', 'mid', 'wavy'], ['red', 'long', 'straight'], ['honey', 'long', 'wavy']]; let n = 0;
        t = setInterval(() => { const [color, len, wave] = looks[n++ % looks.length]; w.set({ color, len, wave }); }, 2200);
      },
      off(r) { const b = $('#b', r).value.trim(); S.commit(s => { s.settings.biz = b; }, true); },
    },
    { html: () => `<h2>מה עושים בסלון?</h2>${svcEditor()}`, live: true },
    { html: () => '<h2>מתי עובדים?</h2><div class="stack" id="h"></div>', on: r => wireHours($('#h', r)) },
    { html: () => `<h2>לקוחות</h2><div class="stack">${hasContacts ? `<button class="btn" data-act="import">${icon('book')}הוספה מאנשי הקשר</button>` : ''}<button class="btn soft" data-act="newclient">${icon('plus')}הוספה ידנית</button></div><div class="list">${S.state.clients.slice(-30).reverse().map(c => `<div class="item">${who(c)}</div>`).join('')}</div>`, live: true },
    { html: () => `<h2>תזכורת למי שלא שילם</h2><div class="stack" id="ev">${EVERY.map(([v, x]) => `<button class="svc" data-v="${v}" aria-pressed="${v === S.state.settings.remindDays}"><b>${x}</b><span class="tick">${icon('check')}</span></button>`).join('')}</div><button class="btn" data-act="alarm">${icon('cal')}תזכורת יומית ביומן</button>`, on(r) { pick($('#ev', r), v => S.commit(s => { s.settings.remindDays = +v; }, true)); } },
    { html: () => `<div class="hello">${halo}<h2>הכל מוכן</h2></div>`, on(r) { liveWig($('.wig-live', r), { color: 'chestnut', len: 'long', wave: 'curly' }); curls(); } },
  ], end = STEPS.length - 1;
  sheet({
    title: 'הגדרה', full: true, html: `<div class="dots">${STEPS.map(() => '<i></i>').join('')}</div><div class="step"></div><div class="foot"><button class="btn" id="bk"></button><button class="btn main" id="nx"></button></div>`,
    onClose() { clearInterval(t); ui.refresh = null; if (!S.state.settings.welcomed) S.commit(s => { s.settings.welcomed = true; }, true); setTimeout(draw); },
    onOpen(r, s) {
      s.wrap.classList.add('first');
      const box = $('.step', r), paint = () => { box.innerHTML = STEPS[k].html(); STEPS[k].on?.(r); };
      const show = () => {
        clearInterval(t); box.classList.remove('slide'); void box.offsetWidth; box.classList.add('slide'); paint(); r.scrollTop = 0; $$('.dots i', r).forEach((d, i) => d.classList.toggle('on', i <= k));
        $('#nx', r).textContent = k === end ? 'קבלת פאה' : 'המשך'; $('#bk', r).textContent = k === end ? 'למסך הבית' : k ? 'חזרה' : 'יש לי גיבוי';
      };
      ui.refresh = () => { if (STEPS[k].live) paint(); };
      const leave = async () => { await closeSheets(1); go('#/', { replace: true }); };
      $('#nx', r).onclick = async () => { STEPS[k].off?.(r); if (k < end) { k++; return show(); } await leave(); jobForm(); };
      $('#bk', r).onclick = async () => { if (k === end) return leave(); if (k) { k--; return show(); } await leave(); go('#/settings'); };
      show();
    },
  });
}

/* ---------- files out ---------- */
function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
}
async function deliver(blob, name, title) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file], title }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  return download(blob, name);
}
const toURL = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
/* sharing needs a fresh tap and photos take a moment to pack: pack first, then offer the buttons */
async function backup() {
  try {
    const photos = {}; for (const p of new Set(S.state.jobs.flatMap(j => j.photos))) { const b = await S.getPhoto(p); if (b) photos[p] = await toURL(b); }
    const blob = new Blob([JSON.stringify({ app: 'taltal', v: 1, date: today(), state: S.state, photos })], { type: 'text/plain' }), name = `taltal-${today()}.txt`;
    const send = async fn => { if (await fn()) { await closeSheets(1); S.commit(s => { s.settings.lastBackup = today(); }); toast('הגיבוי נשמר'); } };
    sheet({
      title: 'גיבוי', html: `<button class="btn main" id="sh">${icon('share')}שיתוף הקובץ</button><button class="btn" id="dl">${icon('down')}שמירה בטלפון</button>`,
      onOpen(r) { $('#sh', r).onclick = () => send(() => deliver(blob, name, 'גיבוי תלתל')); $('#dl', r).onclick = () => send(() => download(blob, name)); },
    });
  } catch (e) { console.error(e); toast('הגיבוי נכשל'); }
}
const restore = () => chooseFile('.txt,.json,text/plain,application/json', async f => {
  let d; try { d = JSON.parse(await f.text()); } catch { /* reported below */ }
  if (d?.app !== 'taltal' || !d.state) return toast('הקובץ אינו גיבוי של תלתל');
  const n = d.state.clients?.length || 0, k = d.state.jobs?.length || 0, when = /^\d{4}-\d\d-\d\d$/.test(d.date) ? fullDate(d.date) : '';
  sheet({
    title: 'שחזור מגיבוי', html: `<div>${kv('תאריך הגיבוי', `<b>${when}</b>`)}${kv('לקוחות', `<b>${esc(n)}</b>`)}${kv('פאות', `<b>${esc(k)}</b>`)}</div><p style="font-weight:700">הנתונים הקיימים יוחלפו</p><button class="btn bad" id="ok">שחזור</button>`,
    onOpen(r) {
      $('#ok', r).onclick = async () => {
        $('#ok', r).disabled = true;
        try {
          for (const [id, u] of Object.entries(d.photos || {})) if (/^data:image\/(jpeg|png|webp);base64,/.test(u)) {
            const bin = atob(u.slice(u.indexOf(',') + 1));
            await S.putPhoto(id, new Blob([Uint8Array.from(bin, c => c.charCodeAt(0))], { type: u.slice(5, u.indexOf(';')) }));
          }
          S.replaceState(d.state); await closeSheets(1); toast('הנתונים שוחזרו');
        } catch (e) { console.error(e); $('#ok', r).disabled = false; toast('השחזור נכשל'); }
      };
    },
  });
});
const STEPS = ['במחשב, לפתוח גיליון חדש בכתובת sheets.new', 'בתפריט: תוספים, Apps Script', 'למחוק את מה שכתוב שם, להדביק את הקוד ולשמור', 'Deploy, New deployment, סוג Web app', 'Execute as: Me, Who has access: Anyone', 'Deploy, ולאשר את ההרשאות', 'להעתיק את כתובת ה-Web app לכאן'];
function sheetForm() {
  if (Sync.info()) return sheetStatus();
  sheet({
    title: 'גיבוי ל-Google Sheets', html: `<label class="f">כתובת Web app<input id="u" type="url" dir="ltr" autocomplete="off"></label><label class="f" id="cl" style="display:none">קוד<input id="c" dir="ltr" autocomplete="off" autocapitalize="characters"></label><button class="btn main" id="ok">חיבור</button><button class="btn" id="cp">${icon('down')}העתקת הקוד לגיליון</button><h3>הוראות חיבור</h3><ol class="how">${STEPS.map(s => `<li>${s}</li>`).join('')}</ol>`,
    onOpen(r) {
      $('#cp', r).onclick = async () => { try { await navigator.clipboard.writeText(await (await fetch('js/sheet-script.txt')).text()); toast('הקוד הועתק'); } catch (e) { console.warn(e); toast('ההעתקה נכשלה'); } };
      $('#ok', r).onclick = async () => {
        const u = $('#u', r).value.trim(), b = $('#ok', r); if (!Sync.goodUrl(u)) return bad($('#u', r));
        b.disabled = true; b.textContent = 'מתחבר';
        try {
          const v = await Sync.connect(u, $('#c', r).value.trim().toUpperCase()), empty = !S.state.clients.length && !S.state.jobs.length;
          await closeSheets(1); draw(); toast('הגיליון מחובר'); if (empty && v.length) versionList(v); else Sync.run();
        } catch (e) {
          b.disabled = false; b.textContent = 'חיבור'; toast(SYNC_ERR[e.message] || SYNC_ERR.script);
          if (e.message === 'code') { $('#cl', r).style.display = ''; bad($('#c', r)); }
        }
      };
    },
  });
}
function sheetStatus() {
  const i = Sync.info();
  sheet({
    title: 'גיבוי ל-Google Sheets', html: `<div>${kv('מצב', `<b id="sy">${syncText()}</b>`)}${kv('קוד', `<b dir="ltr">${esc(i.code)}</b>`)}</div><button class="btn main" id="now">${icon('cloud')}גיבוי עכשיו</button><button class="btn" id="ln">${icon('share')}קישור לחיבור טלפון</button><button class="btn" id="rs">שחזור מהגיליון</button><button class="btn bad" id="off">ניתוק</button>`,
    onOpen(r) {
      $('#now', r).onclick = () => { if (!navigator.onLine) return toast('אין אינטרנט'); Sync.changed(); Sync.run(); };
      $('#ln', r).onclick = async () => {
        const url = Sync.link();
        try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } } catch (e) { if (e.name !== 'AbortError') toast('השיתוף נכשל'); }
      };
      $('#rs', r).onclick = async () => { try { const v = await Sync.list(); await closeSheets(1); v.length ? versionList(v) : toast('אין גיבויים'); } catch (e) { toast(SYNC_ERR[e.message] || SYNC_ERR.script); } };
      $('#off', r).onclick = async () => { Sync.disconnect(); await closeSheets(1); draw(); toast('הגיליון נותק'); };
    },
  });
}
function versionList(v) {
  sheet({
    title: 'שחזור מהגיליון', html: `<p style="font-weight:700">הנתונים הקיימים יוחלפו</p><div class="list">${v.map((x, i) => `<button class="item" style="padding-inline:18px" data-v="${i}"><span class="txt"><b>${esc(clock(x.at.slice(1)))}</b><small>${esc(x.clients)} לקוחות · ${esc(x.jobs)} פאות</small></span></button>`).join('')}</div>`,
    onOpen(r) {
      r.onclick = async e => {
        const b = e.target.closest('[data-v]'); if (!b || r.dataset.busy) return; r.dataset.busy = 1; b.style.opacity = .5;
        try { await Sync.restore(v[b.dataset.v].key); await closeSheets(1); toast('הנתונים שוחזרו'); } catch (x) { console.error(x); delete r.dataset.busy; b.style.opacity = ''; toast('השחזור נכשל'); }
      };
    },
  });
}
function csv() {
  const cell = v => { let s = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = [['תאריך', 'סוג', 'סכום', 'קטגוריה', 'פירוט'], ...S.cashflow().filter(x => x.date.startsWith(ui.month)).map(x => [x.date, x.type === 'in' ? 'הכנסה' : 'הוצאה', x.amount, x.cat, x.title])];
  deliver(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }), `taltal-${ui.month}.csv`, 'כספים ' + monthLabel(ui.month));
}
/* a picture of the job, made to be shared */
async function summary(id) {
  const j = S.job(id), c = S.client(j.clientId), b = S.balance(j), W = 1080, H = 930 + (j.items.length + (j.discount ? 1 : 0)) * 78 + (b > 0 ? 80 : 0);
  await Promise.all(['600 40px Rubik', '400 40px Rubik'].map(f => document.fonts.load(f, 'אa₪')));
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d'), soft = '#75657d';
  const box = (y, h, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(50, y, W - 100, h, 60); x.fill(); };
  const T = (s, px, py, size, { f = 'Rubik', c: col = '#3c2a44', w = 600, a = 'right', ltr = false, max = 600 } = {}) => {
    x.font = `${w} ${size}px ${f}`; x.fillStyle = col; x.textAlign = a; x.direction = ltr ? 'ltr' : 'rtl'; s = String(s);
    if (x.measureText(s).width > max) { while (s && x.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; }
    x.fillText(s, px, py);
  };
  x.fillStyle = '#f8f4f6'; x.fillRect(0, 0, W, H); const silk = x.createLinearGradient(1030, 50, 50, 530); silk.addColorStop(0, '#eadff3'); silk.addColorStop(.52, '#f6dde4'); silk.addColorStop(1, '#fbe8da'); box(50, 480, silk);
  const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(wigSVG(j.wig).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="315" height="430" ')); await im.decode(); x.drawImage(im, 95, 76, 315, 430);
  T(S.state.settings.biz || 'סיכום', 970, 170, 64, { max: 540 }); T(c.name, 970, 270, 48, { max: 540 });
  T(wigName(j.wig), 970, 345, 38, { max: 540, w: 400, c: soft }); T(fullDate(j.created), 970, 410, 38, { w: 400, c: soft });
  box(560, H - 610, '#ffffff'); let y = 650;
  const row = (a, n, big, col) => { T(a, 970, y, big ? 54 : 42, { w: big ? 600 : 400, c: col }); T((n < 0 ? '-' : '') + '₪' + fmt(Math.abs(n)), 110, y, big ? 60 : 44, { a: 'left', ltr: true, c: col }); y += big ? 92 : 78; };
  j.items.forEach(i => row(i.name + (i.qty > 1 ? ' ×' + i.qty : ''), i.price * i.qty)); if (j.discount) row('הנחה', -j.discount);
  x.fillStyle = '#e9e0ec'; x.fillRect(110, y - 36, W - 220, 3); y += 42; row('סך הכל', S.total(j), true); row('שולם', S.paid(j)); if (b > 0) row('יתרה לתשלום', b, true, '#a03259');
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}
async function shareJob(id) {
  const blob = await summary(id), u = URL.createObjectURL(blob);
  sheet({ title: 'סיכום', html: `<img class="bigph" src="${u}" alt="סיכום הפאה"><button class="btn main" id="ok">${icon('share')}שיתוף</button>`, onClose: () => letGo([u]), onOpen(r) { $('#ok', r).onclick = () => deliver(blob, 'summary.png', 'סיכום'); } });
}
function templates() {
  sheet({
    title: 'נוסח הודעות', full: true, html: `${Object.entries(MSG).map(([k, t]) => `<label class="f">${t}<textarea data-k="${k}" rows="6" maxlength="2000">${esc(S.state.settings.templates[k])}</textarea></label>`).join('')}<button class="btn" id="rst">חזרה לנוסח המקורי</button><div class="foot col"><div class="chips">${VARS.map(v => `<button class="chip" data-var="${v}">${v}</button>`).join('')}</div><button class="btn main" id="ok">שמירה</button></div>`,
    onOpen(r) {
      const all = $$('textarea', r); let last = all[0]; all.forEach(t => { t.onfocus = () => { last = t; }; });
      $$('[data-var]', r).forEach(b => { b.onpointerdown = b.onmousedown = e => e.preventDefault(); b.onclick = () => { last.setRangeText(`{${b.dataset.var}}`, last.selectionStart, last.selectionEnd, 'end'); last.focus(); }; });
      $('#rst', r).onclick = () => all.forEach(t => { t.value = S.TEMPLATES[t.dataset.k]; });
      $('#ok', r).onclick = async () => { const v = Object.fromEntries(all.map(t => [t.dataset.k, t.value.trim() || S.TEMPLATES[t.dataset.k]])); await closeSheets(1); S.commit(s => { s.settings.templates = v; }); toast('נשמר'); };
    },
  });
}

/* ---------- taps ---------- */
const ACTS = {
  day: d => { ui.day = d.v; draw(); }, 
  cal: d => { ui.day = d.v; draw(); }, calm: d => { ui.calM = addMonths(ui.calM, +d.v); draw(); }, hours: hoursForm, alarm: alarmForm, welcome,
  addwig: d => wigForm(null, d.id), editwig: d => wigForm(d.id), newwig: d => jobForm(null, S.wig(d.id).clientId, d.id),
  dayoff: d => undoable(Plan.capacity(d.v) ? 'יום חופש' : 'היום פתוח', s => { s.settings.days[d.v] = Plan.capacity(d.v) ? 'off' : 'on'; }),
  movejobs: d => undoable('הפאות הועברו', s => { for (const j of s.jobs) if (j.due === d.v && Plan.open(j)) j.due = Plan.firstFree(Plan.minutes(j), j.id) || j.due; }),
  when: d => { const j = S.job(d.id); datePicker(Plan.minutes(j), j.id, j.due, v => undoable('התאריך עודכן', s => { s.jobs.find(x => x.id === d.id).due = v; })); },
  suggest: d => { const x = newSvc(d.v); S.commit(s => s.services.push(x)); ($(`.wrap:not(.bye) [data-price="${x.id}"]`) || $(`[data-price="${x.id}"]`))?.focus(); },
  back, new: () => jobForm(), newfor: d => jobForm(null, d.id), editjob: d => jobForm(d.id), newclient: () => clientForm(), editclient: d => clientForm(d.id), import: importContacts, vcf: importVcf,
  search: () => { ui.cliQ = ''; go('#/clients'); $('#q')?.focus(); }, tile: d => { ui.jobs = d.v; ui.jobQ = ''; go('#/jobs'); }, prices: () => go('#/prices'),
  jobfilter: d => { ui.jobs = d.v; $$('[data-act=jobfilter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v)); results(jobResults()); },
  remind: d => remindClient(d.id), wacli: d => S.clientDebt(d.id) ? remindClient(d.id) : message(d.id, [], 'free'), wajob: d => { const j = S.job(d.id); message(j.clientId, [j.id], kindFor(j)); },
  status(d) {
    const j = S.job(d.id); if (j.status === d.v) return; navigator.vibrate?.(12);
    undoable(STATUS[d.v], s => { const x = s.jobs.find(y => y.id === d.id); x.status = d.v; x.statusAt = today(); });
    if (d.v === 'ready') toast('הפאה מוכנה', 'הודעה בוואטסאפ', () => message(j.clientId, [j.id], 'ready'));
  },
  pay: d => { const j = S.job(d.id); payForm({ title: 'תשלום', max: S.debt(j), save: p => { S.commit(s => s.jobs.find(x => x.id === d.id).payments.push({ id: uid(), ...p })); toast('התשלום נשמר', 'הודעה בוואטסאפ', () => message(j.clientId, [j.id], 'paid')); } }); },
  /* one payment from a customer covers the oldest wigs first */
  payclient: d => payForm({
    title: 'קבלת תשלום', max: S.clientDebt(d.id),
    save: p => undoable('התשלום נשמר', s => { let left = p.amount; for (const j of s.jobs.filter(x => x.clientId === d.id)) { const a = Math.min(left, S.debt(j)); if (a > 0) { j.payments.push({ ...p, id: uid(), amount: r2(a) }); left = r2(left - a); } } }),
  }),
  delpay: d => undoable('התשלום נמחק', s => { const j = s.jobs.find(x => x.id === d.id); j.payments = j.payments.filter(p => p.id !== d.v); }),
  photo: d => photoSheet(d.id, d.v), share: d => shareJob(d.id), move: d => moveForm(d.v), editmove: d => moveForm(null, d.id), svc: d => serviceForm(d.id),
  month: d => { const m = addMonths(ui.month, +d.v); if (m <= today().slice(0, 7)) { ui.month = m; draw(); } }, setmonth: d => { ui.month = d.v; draw(); }, csv, backup, restore, sheet: sheetForm, templates,
  install: async () => { installEvt?.prompt(); await installEvt?.userChoice; installEvt = null; draw(); },
};
const results = html => { const r = $('#res'); r.innerHTML = html; mount(r); };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]');
  if (a) {
    e.preventDefault(); const h = a.getAttribute('href'), pic = $('.pic', a);
    /* the tapped wig grows into its page */
    if (pic && /^#\/(job|wig)\//.test(h) && document.startViewTransition && !still()) { pic.style.viewTransitionName = 'wig'; document.startViewTransition(() => go(h)); return; }
    return go(a.getAttribute('href'), { replace: !!a.dataset.tab && ['calendar', 'clients', 'money'].includes(where()[0]) });
  }
  const b = e.target.closest('[data-act]'); if (b && !b.disabled && Object.hasOwn(ACTS, b.dataset.act)) ACTS[b.dataset.act](b.dataset);
});
view.addEventListener('input', e => { if (e.target.id !== 'q') return; const jobs = where()[0] === 'jobs'; ui[jobs ? 'jobQ' : 'cliQ'] = e.target.value; results(jobs ? jobResults() : clientResults()); });
view.addEventListener('change', async e => {
  const t = e.target, k = t.dataset.set;
  if (k) S.commit(s => { s.settings[k] = k === 'remindDays' ? Math.max(1, Math.round(num(t.value)) || 3) : t.value.trim(); });
  if (t.matches('[data-photos]')) { const id = t.dataset.job, ids = await savePhotos([...t.files]); if (ids.length) S.commit(s => s.jobs.find(x => x.id === id)?.photos.push(...ids)); }
});

document.addEventListener('change', e => {
  const { price, mins } = e.target.dataset; if (!price && !mins) return;
  S.commit(s => { const x = s.services.find(y => y.id === (price || mins)); if (!x) return; if (price) x.price = num(e.target.value); else x.mins = +e.target.value; }, true);
});

/* ---------- start ---------- */
/* a private link from another device: one tap connects this phone's backup */
function connectForm(l) {
  sheet({
    title: 'חיבור הגיבוי', html: `<button class="btn main" id="ok">${icon('cloud')}חיבור</button>`,
    onOpen(r) {
      $('#ok', r).onclick = async () => {
        const b = $('#ok', r); b.disabled = true;
        try {
          const v = await Sync.connect(l.u, l.c), empty = !S.state.clients.length && !S.state.jobs.length; await closeSheets(1); draw(); toast('הגיבוי מחובר');
          if (empty && v.length) versionList(v); else { Sync.run(); if (empty) welcome(); }
        } catch (e) { b.disabled = false; toast(SYNC_ERR[e.message] || SYNC_ERR.script); }
      };
    },
  });
}
/* a contact card shared from the phone; sw.js leaves it in this cache */
async function takeShared() {
  const c = await caches.open('share-taltal'), hit = await c.match('shared'); if (!hit) return;
  const d = await hit.json(); await c.delete('shared');
  const cards = d.cards.flatMap(parseVcf); takeCards(cards.length ? cards : /BEGIN:VCARD/i.test(d.text) ? parseVcf(d.text) : parseText(d.title, d.text));
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (where()[0] === 'settings') draw(); });
S.onStore({
  dirty: Sync.changed,
  /* an undo brings back the whole earlier state, so it goes away once anything else changes */
  change: () => { $('.toast.undo')?.remove(); const y = scrollY; draw(); scrollTo(0, y); ui.refresh?.(); },
  error: () => toast('השמירה נכשלה', '', null, 0),
});
let day = today(); document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== today()) { day = ui.day = today(); ui.calM = day.slice(0, 7); draw(); } });
(async () => {
  const [start, arg] = where(); if (['new', 'expense', 'share', 'connect'].includes(start)) history.replaceState(null, '', '#/');
  const resume = loadDraft(); let ok = true; try { await S.init(draft?.photos); } catch (e) { console.error(e); ok = false; }
  initNav(route); route(false); if (!ok) toast('אין גישה לאחסון, הנתונים לא יישמרו', '', null, 0);
  const first = !S.state.settings.welcomed && !S.state.clients.length && !S.state.jobs.length && start === 'home'; if (first) welcome(); else if (resume && !['new', 'expense', 'share', 'connect'].includes(start)) jobForm();
  if (start === 'new') jobForm(); if (start === 'expense') moveForm('out'); const l = start === 'connect' && DEMO === null && Sync.readLink(arg || ''); if (l) connectForm(l); if (start === 'share') takeShared().catch(e => { console.error(e); toast('לא נמצא איש קשר'); });
  navigator.storage?.persist?.().catch(() => {});
  if (ok) Sync.start(photos => { const e = $('#sy'); if (e) e.textContent = syncText(); const row = $('[data-act=sheet] small'); if (row) row.textContent = syncText(); if (photos) draw(); });
  if (!('serviceWorker' in navigator) || DEMO !== null) return;
  let asked = false; const offer = w => toast('גרסה חדשה', 'עדכון', () => { asked = true; w.postMessage('update'); }, 0);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  try {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch (e) { console.warn(e); }
})();
