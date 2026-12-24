import p from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const T={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.html':'text/html'};
export const ROOT=process.env.TALTAL_ROOT||path.resolve(import.meta.dirname,'..');
export const W=ms=>new Promise(r=>setTimeout(r,ms));
export async function boot(port,{w=360,h=780,mobile=true}={}){
 const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0].replace('/taltal/','')||'index.html';fs.readFile(path.join(ROOT,u),(e,d)=>{if(e||q.method!=='GET'){r.writeHead(405);return r.end()}r.writeHead(200,{'content-type':T[path.extname(u)]||'text/plain'});r.end(d)})}).listen(port);
 const b=await p.launch({channel:'chrome',headless:true});const U=`http://localhost:${port}/taltal/`;const errs=[];let bad=0;
 const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)bad++};
 const open=async()=>{const ctx=await b.createBrowserContext();const g=await ctx.newPage();await g.setViewport({width:w,height:h,deviceScaleFactor:2,isMobile:mobile,hasTouch:mobile});g.on('pageerror',e=>errs.push('PAGE '+e.message));g.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await g.evaluateOnNewDocument(()=>{window.opened=[];window.open=u=>{opened.push(u)};Object.defineProperty(navigator,'contacts',{value:{select:async(_,o)=>o.multiple?[{name:['רותי כהן'],tel:['03-6112233','052-765 4321']},{name:['<img src=x onerror=alert(1)>'],tel:['+17185550100']},{name:['כפול'],tel:['+972527654321']}]:[{name:['שרה לוי'],tel:['+972 54-123-4567']}]}})});
 const root=`const w=[...document.querySelectorAll('.wrap:not(.bye)')].at(-1)||document;`;
 const x={g,U,
  click:async(s,t)=>{const d=await g.evaluate((s,t)=>{const top=[...document.querySelectorAll('.wrap:not(.bye)')].at(-1);const r=s[0]==='!'?document:top||document;const e=[...r.querySelectorAll(s.replace('!',''))].find(x=>!t||x.textContent.includes(t));if(!e)return 0;e.click();return 1},s,t);if(!d)ok(false,'missing '+s+' '+(t||''));await W(400)},
  set:async(s,v)=>{await g.evaluate((s,v)=>{const w=[...document.querySelectorAll('.wrap:not(.bye)')].at(-1)||document;const e=w.querySelector(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},s,v);await W(60)},
  val:s=>g.evaluate(s=>([...document.querySelectorAll('.wrap:not(.bye)')].at(-1)||document).querySelector(s)?.value,s),
  txt:s=>g.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.innerText).join(' | '),s),
  st:()=>g.evaluate(async()=>structuredClone((await import(new URL('js/store.js',document.baseURI).href)).state)),
  sheets:()=>g.evaluate(()=>document.querySelectorAll('.wrap:not(.bye)').length),
  shot:async n=>{await W(950);await g.screenshot({path:'shots/'+n+'.png'});const o=await g.evaluate(w=>{const l=[...document.querySelectorAll('.item,.card,.sw,.stage,.show,.stats,.week,.hero,.cal,.wd,.stepper,.sv2')].map(e=>e.getBoundingClientRect()).filter(r=>r.width);return Math.max(document.documentElement.scrollWidth-w,innerWidth-w,...l.map(r=>r.right-w),...l.map(r=>-r.left))},w);if(o>1)ok(false,n+' overflows '+o)},
  seed:()=>g.evaluate(async()=>{const S=await import(new URL('js/store.js',document.baseURI).href),D=await import(new URL('js/demo.js',document.baseURI).href);S.commit(s=>{D.fill(s);s.settings.payLink='https://bit.example/pay'})})};
 return x};
 return {open,ok,errs,srv,b,U,end:async()=>{console.log('errors',errs,bad?bad+' FAILED':'PART OK');await b.close();process.exit(bad||errs.some(e=>e.startsWith('PAGE'))?1:0)}};
}
