// Capturas de Bitácora, Crecer y Salud (claro y oscuro) para revisión visual
import puppeteer from 'puppeteer-core'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { makeServer } from './server.mjs';
const root=path.resolve('..'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const now=Date.now(); const iso=ms=>new Date(ms).toISOString();
const ev=[]; let n=0; for(let d=0;d<5;d++){ for(let k=0;k<7;k++) ev.push({id:'f'+(n++),kind:'feed',timestamp:iso(now-d*864e5-k*3*36e5-80*6e4),ounces:3,feedType:k%3?'Fórmula':'Materna',intervalHours:3,caregiver:'Claudia Pérez'}); for(let k=0;k<5;k++) ev.push({id:'d'+(n++),kind:'diaper',timestamp:iso(now-d*864e5-k*4*36e5-30*6e4),diaperType:['Pipí','Popó','Ambos'][k%3],caregiver:'Carlos'}); ev.push({id:'s'+(n++),kind:'sleep',timestamp:iso(now-d*864e5-5*36e5),durationMinutes:90,caregiver:'Claudia'}); }
const S=makeServer({ carlos_ignacio_guillen:{ babyProfile:{name:'Carlos Ignacio',birthDate:iso(now-12*864e5).slice(0,10),family:[{name:'Carlos',email:'a@x.com'}]}, memberEmails:['a@x.com'], events:ev, growth:[{id:'g1',date:iso(now-12*864e5).slice(0,10),weightKg:3.25,heightCm:49,note:'Al nacer'},{id:'g2',date:iso(now-5*864e5).slice(0,10),weightKg:3.41,heightCm:50},{id:'g3',date:iso(now-864e5).slice(0,10),weightKg:3.62,heightCm:51,note:'Control 15 días'}], meds:[{id:'m1',name:'Vitamina D',dose:'400 UI',frequencyHours:24,lastDoseAt:iso(now-5*36e5),startedAt:iso(now-3*864e5)}], health:[], folders:[], questions:[], deleted:{} } });
const srv=http.createServer((q,s)=>{ let f=path.join(root,decodeURIComponent(q.url.split('?')[0])); if(f.endsWith('/')) f+='index.html'; if(!fs.existsSync(f)){s.writeHead(404);return s.end();} const t={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.png':'image/png'}[path.extname(f)]||'application/octet-stream'; s.writeHead(200,{'Content-Type':t}); fs.createReadStream(f).pipe(s); }).listen(8125);
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const errs=[];
for (const dark of [false,true]) {
const p=await (await b.createBrowserContext()).newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
await p.setRequestInterception(true);
p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
 if(u.includes('firebasejs')) return js(fs.readFileSync('mockmulti.js','utf8'));
 if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
 if(u.startsWith('http://localhost:8125')) return r.continue();
 if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
p.on('pageerror',e=>errs.push(e.message));
await p.evaluateOnNewDocument(d=>{window.__DEV='a'; Object.defineProperty(navigator,'serviceWorker',{value:{register:()=>Promise.resolve()}}); localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:d?'dark':'light',until:Date.now()+3600e3}))},dark);
await p.goto('http://localhost:8125/'); await sleep(3500);
await p.evaluate(()=>hideWelcomeBanner&&hideWelcomeBanner());
for (const t of ['feeding','growth','meds']) { await p.evaluate(x=>{switchTab(x); window.scrollTo(0,0)},t); await sleep(1500); await p.screenshot({path:`/tmp/look_${t}_${dark?'dark':'light'}.png`,fullPage:true}); }
await p.evaluate(()=>toggleMedForm(true)); await sleep(500); await p.screenshot({path:`/tmp/look_medform_${dark?'dark':'light'}.png`});
await p.close(); }
console.log('errors',JSON.stringify(errs));
await b.close(); srv.close();
