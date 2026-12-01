import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2]; const css='';
const now=Date.now(); const iso=h=>new Date(now-h*3600e3).toISOString();
const S=makeServer({ carlos_ignacio_guillen:{ babyName:'Carlos Ignacio', babyProfile:{name:'Carlos Ignacio',birthDate:'2026-11-20',family:[{name:'Dev A',email:'a@x.com'},{name:'Dev B',email:'b@x.com'}]}, memberEmails:['a@x.com','b@x.com'],
 events:[{id:'ev-1',kind:'feed',timestamp:iso(1),ounces:3,feedType:'Fórmula',intervalHours:3},{id:'dp-1',kind:'diaper',timestamp:iso(2),diaperType:'Pipí'}], growth:[], meds:[], deleted:{} } });
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function device(dev){ const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
 await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
  if(u.includes('firebasejs')) return js(fs.readFileSync('mockmulti.js','utf8'));
  if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
  if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
  if(u.includes('jspdf')) return js(fs.readFileSync('node_modules/jspdf/dist/jspdf.umd.min.js','utf8'));
  if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
 p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.evaluateOnNewDocument(d=>{window.__DEV=d; localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:'light',until:Date.now()+3600e3}))},dev);
 await p.goto('file://'+html); await wait(1800); return p; }
const vis=async(p,id)=>p.$eval('#'+id,e=>!e.classList.contains('hidden'));
const hdr=async p=>p.$eval('#headerBabyName',e=>e.textContent);
// 1. Carlos
const A=await device('a');
console.log('1 Carlos: picker?',await vis(A,'bitacoraPicker'),'| header:',await hdr(A),'| feeds:',await A.evaluate(()=>JSON.parse(localStorage.getItem('bitacora_ci_events_v4')||'[]').length));
// 2. Cuñada nueva
const C=await device('c');
console.log('2 Cuñada: picker?',await vis(C,'bitacoraPicker'),'| title:',await C.$eval('#pickerTitle',e=>e.textContent));
await C.screenshot({path:'/tmp/m_create.png'});
await C.evaluate(()=>{document.getElementById('newBabyName').value='Sofía';document.getElementById('newBabyBirth').value='2026-12-15';createBitacora();});
await C.waitForNavigation({timeout:10000}).catch(()=>{}); await wait(1800);
console.log('   after create: picker?',await vis(C,'bitacoraPicker'),'| header:',await hdr(C),'| age:',await C.$eval('#headerBabyAge',e=>e.textContent),'| sees Carlos data?',(await C.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('events')).map(k=>k+':'+JSON.parse(localStorage.getItem(k)).length))));
await C.evaluate(()=>quickLogDiaper('Popó')); await wait(1200);
const sofiaId=Object.keys(S.docs).find(k=>k.startsWith('sofia-'));
console.log('   server Sofía events:',S.docs[sofiaId].events.length,'| Carlos events still:',S.docs.carlos_ignacio_guillen.events.length);
// 3. Cuñada invita a Carlos
await C.evaluate(()=>{openProfileModal();document.getElementById('profileNewEmail').value='a@x.com';addFamilyEmail('profileNewEmail');closeProfileModal();}); await wait(1500);
console.log('3 Sofía members:',S.docs[sofiaId].memberEmails);
// 4. Carlos cambia de bitácora
await A.evaluate(()=>openBitacoraSwitcher()); await wait(800);
console.log('4 Carlos switcher list:',await A.$$eval('#pickerList button',els=>els.map(e=>e.innerText.split('\n')[1]+'/'+e.innerText.split('\n')[2])));
await A.screenshot({path:'/tmp/m_switch.png'});
await A.evaluate(id=>switchToBitacora(id),sofiaId); await A.waitForNavigation({timeout:10000}).catch(()=>{}); await wait(1800);
console.log('   in Sofía: header',await hdr(A),'| diapers today KPI',await A.$eval('#kpiDiapersToday',e=>e.textContent));
// 5. Chat
await A.evaluate(()=>{openChat();document.getElementById('chatInput').value='¿Cómo está Sofía hoy?';sendChatMessage(new Event('submit'));}); await wait(1500);
console.log('5 Cuñada chat badge:',await C.$eval('#chatBadge',e=>e.classList.contains('hidden')?'hidden':e.textContent));
await C.evaluate(()=>{openChat();document.getElementById('chatInput').value='¡Bien! Comió 2 oz';sendChatMessage(new Event('submit'));}); await wait(1200);
await A.screenshot({path:'/tmp/m_chat.png'});
console.log('   msgs on server:',(S.msgs[sofiaId]||[]).map(m=>m.authorEmail+': '+m.text));
// back to Carlos
await A.evaluate(()=>closeChat()); await A.evaluate(()=>switchToBitacora('carlos_ignacio_guillen')); await A.waitForNavigation({timeout:10000}).catch(()=>{}); await wait(1800);
console.log('   back in Carlos: header',await hdr(A),'| feeds local',await A.evaluate(()=>JSON.parse(localStorage.getItem('bitacora_ci_events_v4')).length),'| Carlos server events',S.docs.carlos_ignacio_guillen.events.length);
// 6. Health
await A.evaluate(()=>{switchTab('meds');openHealthSheet();document.getElementById('healthTempOn').checked=true;renderHealthTemp();for(let i=0;i<14;i++)stepTemp(0.1);toggleSymptom(document.querySelector('[data-sym="Tos"]'));toggleSymptom(document.querySelector('[data-sym="Irritable"]'));document.getElementById('healthNote').value='Amaneció decaído';saveHealthEntry();}); await wait(1500);
console.log('6 health alert:',await A.$eval('#healthAlert',e=>e.innerText.slice(0,70)),'| server health:',JSON.stringify((S.docs.carlos_ignacio_guillen.health||[]).map(h=>[h.temperatureC,h.symptoms])));
await A.evaluate(()=>{setReportRange('today')}); 
console.log('   report:',JSON.stringify(await A.$eval('#reportPreviewBox',e=>e.textContent.split('\n').slice(-4))));
await A.evaluate(()=>window.scrollTo(0,0)); await A.screenshot({path:'/tmp/m_health.png'});
console.log('errors A',A.errs,'C',C.errs);
await b.close();
