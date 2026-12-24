/* after a push: the new version is served, installs and opens offline */
import p from 'puppeteer-core'; import fs from 'fs';
const U = 'https://meir-goldshmid.github.io/taltal/', V = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/VERSION = '([\d.]+)'/)[1]; let up = false;
for (let i = 0; i < 25 && !up; i++) { up = (await fetch(U + 'sw.js?' + Date.now()).then(r => r.text()).catch(() => '')).includes(`'${V}'`); if (!up) await new Promise(r => setTimeout(r, 3000)); }
console.log(V, 'live', up);
const b = await p.launch({ channel: 'chrome', headless: true }), g = await b.newPage(), e = []; await g.setViewport({ width: 360, height: 780, isMobile: true, hasTouch: true });
g.on('pageerror', x => e.push(x.message)); g.on('console', m => m.type() === 'error' && e.push(m.text()));
await g.goto(U, { waitUntil: 'networkidle0' }); await g.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
console.log('install errors', JSON.stringify((await (await g.createCDPSession()).send('Page.getInstallabilityErrors')).installabilityErrors));
await g.setOfflineMode(true); await g.reload({ waitUntil: 'load' }); await new Promise(r => setTimeout(r, 800));
console.log('offline:', (await g.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 100), 'errors', e); await b.close(); process.exit(up && !e.length ? 0 : 1);
