import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2]; const css='';
const now=Date.now(); const iso=ms=>new Date(ms).toISOString();
const X=t=>`<img src=x onerror="window.__xss=(window.__xss||[]).concat('${t}')">${t}`;
// 90 días de datos reales
const ev=[]; let n=0;
for(let d=0;d<90;d++){ for(let k=0;k<10;k++){const t=now-d*864e5-k*2.4*36e5; ev.push({id:'ev-f'+(n++),kind:'feed',timestamp:iso(t),ounces:2+((k+d)%4)*0.5,feedType:k%3?'Fórmula':'Materna',intervalHours:3,note:'',caregiver:'Carlos Daniel Guillén'});}
 for(let k=0;k<8;k++) ev.push({id:'ev-d'+(n++),kind:'diaper',timestamp:iso(now-d*864e5-k*3*36e5-600e3),diaperType:['Pipí','Popó','Ambos'][k%3],caregiver:'Claudia'});
 for(let k=0;k<4;k++){const s=now-d*864e5-k*5*36e5-1800e3; ev.push({id:'sl-'+(n++),kind:'sleep',timestamp:iso(s),endTimestamp:iso(s+90*6e4),durationMinutes:90,note:'',caregiver:'Claudia'});}}
ev.push({id:'ev-x',kind:'feed',timestamp:iso(now-60e3),ounces:3,feedType:X('FT'),intervalHours:3,note:X('NOTE'),caregiver:X('CARE')});
const S=makeServer({ carlos_ignacio_guillen:{ babyProfile:{name:'Carlos Ignacio',birthDate:iso(now-95*864e5).slice(0,10),family:[{name:'Carlos Daniel Guillén',email:'a@x.com'},{name:'Claudia',email:'b@x.com'}]}, memberEmails:['a@x.com','b@x.com'],
 events:ev, growth:[{id:'gr1',date:iso(now-30*864e5).slice(0,10),weightKg:4.1,heightCm:54,note:X('GROW'),caregiver:'C'}],
 meds:[{id:'m1',name:X('MED'),dose:X('DOSE'),frequencyHours:8,lastDoseAt:iso(now-2*36e5),startedAt:iso(now-2*864e5),durationDays:7,endsAt:iso(now+5*864e5),durationChanges:[{from:5,to:7,reason:X('REASON'),by:X('BY'),at:iso(now)}]}],
 health:[{id:'h1',timestamp:iso(now-36e5),temperatureC:38.2,symptoms:['Tos'],note:X('HEALTH'),caregiver:X('HC')}],
 folders:[{id:'fx',name:X('FOLDER'),parentId:null,createdAt:now}], deleted:{} } });
S.msgs.carlos_ignacio_guillen=[{id:'m1',text:X('MSG'),authorEmail:'b@x.com',authorName:X('AUTH'),createdAt:now-5e3}];
S.store['bitacoras/carlos_ignacio_guillen/tasks/tk1']={type:'checklist',title:X('TASK'),assigneeEmail:'a@x.com',dueAt:now+30*6e4,done:false,items:[{id:'i1',text:X('ITEM'),done:false}],createdAt:now-1e4,createdBy:'b@x.com',createdByName:X('TBY')};
S.store['bitacoras/carlos_ignacio_guillen/files/f1']={title:X('FILE'),date:'2026-11-30',note:X('FNOTE'),folderId:'fx',size:1000,chunks:0,createdAt:now,createdBy:'b@x.com',createdByName:X('FBY'),mime:'application/pdf'};
const docBytes=Buffer.byteLength(JSON.stringify(S.docs.carlos_ignacio_guillen)); console.log('DOC SIZE 90 días:',(docBytes/1024).toFixed(0),'KB  -> por día',(docBytes/90/1024).toFixed(1),'KB  -> días hasta 1 MiB:',Math.floor(1048576/(docBytes/90)));
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
async function run(w,mode){
const p=await (await b.createBrowserContext()).newPage(); await p.setViewport({width:w,height:740,deviceScaleFactor:2,isMobile:true});
await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
await p.setRequestInterception(true);
p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
 if(u.includes('firebasejs')) return js(fs.readFileSync('mockmulti.js','utf8'));
 if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
 if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
 if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await p.evaluateOnNewDocument(m=>{window.__DEV='a'; localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:m,until:Date.now()+3600e3}))},mode);
const t0=Date.now(); await p.goto('file://'+html); await p.waitForFunction(()=>document.getElementById('insRecentActivityList')?.children.length>0,{timeout:15000}).catch(()=>{}); await new Promise(r=>setTimeout(r,2500));
const load=Date.now()-t0;
const overflow=[]; const timing={};
for(const tab of ['insights','feeding','growth','meds','reports']){ const s=Date.now(); await p.evaluate(t=>switchTab(t),tab); await new Promise(r=>setTimeout(r,700)); timing[tab]=Date.now()-s-700;
 const o=await p.evaluate(()=>{const W=document.documentElement.clientWidth; return {sw:document.documentElement.scrollWidth>W, els:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0&&r.right>W+1&&getComputedStyle(e).position!=='fixed'&&!e.closest('.overflow-x-auto,.overflow-auto,[class*=overflow-x],[aria-hidden=true]')}).slice(0,4).map(e=>(e.id||e.tagName)+'.'+(e.className+'').slice(0,40))}}); if(o.sw||o.els.length) overflow.push(tab+':'+JSON.stringify(o));
 await p.screenshot({path:`/tmp/qa_${w}_${mode}_${tab}.png`,fullPage:true});}
for(const fn of ['openChat()','openNotifications()','openProfileModal()','openHealthSheet()','openQuickActionSheet()','openDurSheet("m1")','openTaskSheet("checklist")','openUpgrade("members")']){ try{await p.evaluate(f=>{document.querySelectorAll('.fixed.inset-0:not(.hidden)').forEach(e=>e.id&&e.classList.add('hidden')); eval(f)},fn);}catch(e){errs.push(fn+': '+e.message)} await new Promise(r=>setTimeout(r,600)); await p.screenshot({path:`/tmp/qa_${w}_${mode}_${fn.replace(/\W/g,'')}.png`}); }
const rep=await p.evaluate(()=>{ try{ return typeof buildReportText==='function'?'fn':'none' }catch(e){return e.message}});
const xss=await p.evaluate(()=>window.__xss||[]);
const a11y=await p.evaluate(()=>({iconBtnsNoLabel:[...document.querySelectorAll('button')].filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')&&!b.title).length, inputsNoLabel:[...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(i=>!i.labels?.length&&!i.getAttribute('aria-label')&&!i.placeholder).length, smallTap:[...document.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&(r.height<32||r.width<32)}).length, mem:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null, ls:Math.round(JSON.stringify(localStorage).length/1024)}));
console.log(`\n[${w}px ${mode}] load ${load}ms | tabs ${JSON.stringify(timing)}\n overflow: ${overflow.join(' || ')||'ninguno'}\n XSS ejecutados: ${JSON.stringify(xss)}\n a11y: ${JSON.stringify(a11y)}\n errors: ${JSON.stringify(errs)}`);
await p.close();}
await run(390,'light'); await run(320,'dark');
await b.close();
