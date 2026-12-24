/* double taps, a form that survives the phone closing the app, pickup reminders, real photos on cards */
import { boot, W } from './lib.mjs'; import path from 'path';
const T = await boot(8107); const { ok } = T; const x = await T.open(); const { g, click, shot, st, txt } = x;
await g.goto(T.U, { waitUntil: 'networkidle0' }); await click('[data-x]'); await x.seed();
const pic = path.resolve('shots/safety-src.png'); await g.screenshot({ path: pic });
const twice = async s => { await g.evaluate(s => { const b = [...document.querySelectorAll('.wrap:not(.bye)')].at(-1).querySelector(s); b.click(); b.click(); }, s); await W(700); };
const hide = v => g.evaluate(v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);

let n = (await st()).jobs.length;
await click('!#nav button'); await click('#cli'); await click('#cl [data-v]', 'חנה'); await click('#svcs [data-v]', 'פן'); await twice('#ok');
ok((await st()).jobs.length === n + 1, 'double tap saves one wig: ' + ((await st()).jobs.length - n));
const id = (await st()).jobs.at(-1).id;
await click('[data-act=pay]'); await twice('#ok'); ok((await st()).jobs.at(-1).payments.length === 1, 'double tap saves one payment');

/* the camera is open and Android closes the app */
n = (await st()).jobs.length;
await click('!#nav button'); await click('#cli'); await click('#cl [data-v]', 'לאה'); await click('#svcs [data-v]', 'צביעה'); await x.set('#note', 'טיוטה');
await (await g.$('#ph [capture=environment]')).uploadFile(pic); await W(900);
await hide(true); await g.reload({ waitUntil: 'networkidle0' }); await W(600);
ok(await x.sheets() === 1 && (await txt('#cli')).includes('לאה') && (await txt('.line b')).includes('צביעה') && await x.val('#note') === 'טיוטה' && !!await g.$('#ph .ph img[src]'), 'the half-filled form comes back with its photo');
await shot('32-resumed'); await click('#ok'); await W(400);
let s = await st(); ok(s.jobs.length === n + 1 && s.jobs.at(-1).photos.length === 1, 'and can be saved');
await g.reload({ waitUntil: 'networkidle0' }); await W(500); ok(await x.sheets() === 0, 'a saved form does not come back');
await click('!#nav button'); await click('#svcs [data-v]', 'פן'); await click('[data-x]'); await g.reload({ waitUntil: 'networkidle0' }); await W(500);
ok(await x.sheets() === 0, 'a form closed by hand does not open by itself'); await click('!#nav button'); ok((await txt('.line b')).includes('פן'), 'but its draft is there'); await click('[data-x]'); await click('.toast button');
await g.reload({ waitUntil: 'networkidle0' }); await W(400); ok(await g.evaluate(() => localStorage.getItem('taltal.draft')) === null, 'a deleted draft is gone');

/* a real photo replaces the drawing */
const lea = s.jobs.at(-1); await click('!#nav a', 'לקוחות'); await click('a.item', 'לאה'); await W(500);
ok(await g.evaluate(w => !!document.querySelector(`a[href="#/wig/${w}"] .pic img[src]`), lea.wigId), 'real photo on the saved wig'); await shot('33-client');
await click('!#nav button'); await click('#cli'); await click('#cl [data-v]', 'לאה'); await W(400); ok(!!await g.$('#mine .pic img[src]'), 'real photo when picking a wig'); await shot('34-pick'); await click('[data-x]'); await click('.toast button');

/* ready, paid, still here */
await g.evaluate(async id => { const S = await import(new URL('js/store.js', document.baseURI).href); S.commit(s => { for (const j of s.jobs) j.lastReminder = ''; const j = s.jobs.find(x => x.id === id); j.status = 'ready'; j.statusAt = '2026-01-05'; }); }, id);
await click('!#nav a', 'בית'); const rows = await g.$$(`[data-act=wajob][data-id="${id}"]`); ok(rows.length === 1, 'paid wig waiting for pickup is listed');
await rows[0]?.scrollIntoView(); await shot('35-pickup');
await click(`[data-act=wajob][data-id="${id}"]`); ok((await x.val('#t')).includes('הפאה מוכנה'), 'pickup message'); await click('#go'); await W(400); ok(!await g.$(`[data-act=wajob][data-id="${id}"]`), 'gone from the list after the message');
await T.end();
