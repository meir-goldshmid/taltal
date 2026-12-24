/* npm i, then: node run.mjs        all parts in parallel, each with its own server and browser
                 node run.mjs pages  one part */
import { spawn } from 'child_process'; import fs from 'fs';
process.chdir(import.meta.dirname); fs.mkdirSync('shots', { recursive: true });
const all = ['first-run', 'pages', 'sheet-backup', 'tablet', 'photos', 'calendar', 'safety'], pick = process.argv.slice(2);
const run = n => new Promise(ok => {
  let out = ''; const p = spawn(process.execPath, [n + '.mjs']), t = setTimeout(() => { out += '\nFAIL timeout'; p.kill(); }, 100000);
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  p.on('close', code => { clearTimeout(t); ok({ n, code, out }); });
});
const done = await Promise.all((pick.length ? pick : all).map(run)); let bad = 0, good = 0;
for (const { n, code, out } of done) {
  const pass = code === 0 && out.includes('PART OK'); good += (out.match(/^ok /gm) || []).length; if (!pass) bad++;
  console.log(pass ? 'ok  ' : 'FAIL', n); if (!pass || pick.length) console.log(out);
}
console.log(good, 'checks passed'); process.exit(bad ? 1 : 0);
