import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2]; const css='';
const S=makeServer({ carlos_ignacio_guillen:{ babyName:'Carlos Ignacio', babyProfile:{name:'Carlos Ignacio',birthDate:'2026-11-20',family:[{name:'Dev A',email:'a@x.com'},{name:'Dev B',email:'b@x.com'}]}, memberEmails:['a@x.com','b@x.com'], events:[], growth:[], meds:[], deleted:{} } });
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function device(dev){ const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
 await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
  if(u.includes('firebasejs')) return js(fs.readFileSync('mockmulti.js','utf8'));
  if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
  if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
  if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
 p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.evaluateOnNewDocument(d=>{window.__DEV=d; localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:'light',until:Date.now()+3600e3}))},dev);
 await p.goto('file://'+html); await wait(1800); return p; }
const up=async p=>p.$eval('#upgradeSheet',e=>!e.classList.contains('hidden'));
const A=await device('a');
console.log('WHO card (Carlos):',JSON.stringify(await A.$eval('#whoCard',e=>[...e.querySelectorAll('p.text-sm')].map(x=>x.textContent))));
await A.evaluate(()=>{document.getElementById('whoCard').querySelector('button')?.click()}); await wait(300);
console.log('  expanded:',JSON.stringify(await A.$eval('#whoCard',e=>[...e.querySelectorAll('p.text-sm')].map(x=>x.textContent))));
await A.evaluate(()=>window.scrollTo(0,0)); await A.evaluate(()=>document.getElementById('whoCard').scrollIntoView()); await wait(300); await A.screenshot({path:'/tmp/p_who.png'});
// members limit
for (const e of ['c1@x.com','c2@x.com','c3@x.com']) { await A.evaluate(em=>{openProfileModal();document.getElementById('profileNewEmail').value=em;addFamilyEmail('profileNewEmail');},e); await wait(300); console.log('add',e,'-> upgrade shown?',await up(A)); if(await up(A)) { await A.screenshot({path:'/tmp/p_up.png'}); await A.evaluate(()=>closeUpgrade()); } }
console.log('plan line:',await A.$eval('#profilePlanLine',e=>e.textContent)); await A.evaluate(()=>closeProfileModal());
// babies limit for Carlos
await A.evaluate(()=>openBitacoraSwitcher()); await wait(600);
await A.evaluate(()=>{document.getElementById('newBabyName').value='Otro';document.getElementById('newBabyBirth').value='2027-01-01';createBitacora();}); await wait(800);
console.log('Carlos creates 2nd baby -> upgrade?',await up(A),'| docs on server:',Object.keys(S.docs).length);
await A.evaluate(()=>registerPlusInterest()); await wait(1200);
console.log('plusInterest on server:',JSON.stringify(S.docs.carlos_ignacio_guillen.plusInterest));
// health WHO threshold
await A.evaluate(()=>{hideBitacoraPicker();switchTab('meds');openHealthSheet();document.getElementById('healthTempOn').checked=true;renderHealthTemp();for(let i=0;i<8;i++)stepTemp(0.1);saveHealthEntry();}); await wait(500);
console.log('37.6 °C alert:',await A.$eval('#healthAlert',e=>e.innerText.slice(0,80)));
// cuñada first baby ok, second blocked
const C=await device('c');
await C.evaluate(()=>{document.getElementById('newBabyName').value='Sofía';document.getElementById('newBabyBirth').value='2026-12-15';createBitacora();});
await C.waitForNavigation({timeout:10000}).catch(()=>{}); await wait(1800);
console.log('Cuñada 1st baby header:',await C.$eval('#headerBabyName',e=>e.textContent),'| WHO stage:',await C.$eval('#whoCard span',e=>e.textContent));
await C.evaluate(()=>openBitacoraSwitcher()); await wait(600);
await C.evaluate(()=>{document.getElementById('newBabyName').value='Gemelo';document.getElementById('newBabyBirth').value='2026-12-15';createBitacora();}); await wait(800);
console.log('Cuñada 2nd baby -> upgrade?',await up(C),'| docs:',Object.keys(S.docs).length);
console.log('errors',A.errs,C.errs); await b.close();
