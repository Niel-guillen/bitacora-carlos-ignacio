import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2];
const S=makeServer({ carlos_ignacio_guillen:{ babyProfile:{name:'Carlos Ignacio',birthDate:'2026-11-20',family:[{name:'Carlos Daniel Guillén',email:'a@x.com'},{name:'Claudia Cuartin',email:'b@x.com'}]}, memberEmails:['a@x.com','b@x.com'], events:[],growth:[],meds:[],deleted:{} } });
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function device(dev,preTimer){ const ctx=await b.createBrowserContext(); const p=await ctx.newPage();
 await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
 await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
  if(u.includes('firebasejs')) return js(fs.readFileSync('mockmulti.js','utf8'));
  if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
  if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
 p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
 await p.evaluateOnNewDocument((d,pt)=>{window.__DEV=d; if(pt && !localStorage.getItem('x')){localStorage.setItem('x','1');localStorage.setItem('sproutly_sleep_timer_v1',pt);}},dev,preTimer);
 await p.goto('file://'+html); await wait(1800); return p; }
const txt=p=>p.$eval('#heroSleepText',e=>e.textContent);
// Carlos already had a timer running locally before the update
const A=await device('a', new Date(Date.now()-50*60000).toISOString());
const B=await device('b');
await wait(1500);
console.log('1 existing local timer shared -> Carlos:',await txt(A),'| Claudia:',await txt(B));
await B.evaluate(()=>toggleSleepQuick()); await wait(1500);
console.log('2 Claudia stops -> Carlos:',await txt(A),'| Claudia:',await txt(B),'| sleeps on server:',S.docs.carlos_ignacio_guillen.events.filter(e=>e.kind==='sleep').length);
await A.evaluate(()=>toggleSleepQuick()); await wait(1500);
console.log('3 Carlos starts -> Claudia:',await txt(B),'|',await B.$eval('#heroSleepAction',e=>e.textContent));
await A.evaluate(()=>toggleSleepQuick()); await wait(1500);
console.log('4 Carlos stops -> Claudia:',await txt(B),'| sleeps on server:',S.docs.carlos_ignacio_guillen.events.filter(e=>e.kind==='sleep').length);
console.log('errors',A.errs,B.errs); await b.close();
