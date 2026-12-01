import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2]; const css='';
const now=Date.now(); const iso=ms=>new Date(ms).toISOString(); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=[]; let n=0;
for(let d=0;d<100;d++){ for(let k=0;k<12;k++) ev.push({id:'e'+(n++),kind:k%2?'feed':'diaper',timestamp:iso(now-d*864e5-k*2*36e5),ounces:3,feedType:'Fórmula',diaperType:'Pipí',intervalHours:3,note:'',caregiver:'Claudia'}); }
const health=[{id:'h-old',timestamp:iso(now-80*864e5),temperatureC:38,symptoms:['Tos'],note:'vieja',caregiver:'C'},{id:'h-new',timestamp:iso(now-2*864e5),temperatureC:37,symptoms:[],note:'nueva',caregiver:'C'}];
const S=makeServer({ carlos_ignacio_guillen:{ babyProfile:{name:'Carlos Ignacio',birthDate:'2026-08-20',family:[{name:'Carlos',email:'a@x.com'},{name:'Claudia',email:'b@x.com'}]}, memberEmails:['a@x.com','b@x.com'], events:ev, growth:[], meds:[], health, folders:[], deleted:{} } });
const total=ev.length; const ids=new Set(ev.map(e=>e.id));
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const errs={};
async function open(dev){
const p=await (await b.createBrowserContext()).newPage(); await p.setViewport({width:390,height:740});
await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
await p.setRequestInterception(true);
p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
 if(u.includes('firebasejs')) return js(fs.readFileSync('mockmulti.js','utf8'));
 if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
 if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
 if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
errs[dev]=[]; p.on('pageerror',e=>errs[dev].push(e.message)); p.on('dialog',d=>d.accept());
p.on('console',m=>{ if(m.type()==='error' && !m.text().includes('Failed to load')) errs[dev].push('console: '+m.text()); });
await p.evaluateOnNewDocument(d=>{window.__DEV=d},dev);
await p.goto('file://'+html); await sleep(3500); return p; }
const arch=()=>Object.entries(S.store).filter(([k])=>k.startsWith('bitacoras/carlos_ignacio_guillen/archive/'));
const archIds=()=>new Set(arch().flatMap(([,d])=>[...(d.events||[]),...(d.health||[])].map(x=>x.id)));
const main=()=>S.docs.carlos_ignacio_guillen;
const ok=(c,msg)=>{ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; };
const A=await open('a'); await sleep(2000);
const mainIds=new Set(main().events.map(e=>e.id)); const aIds=archIds();
ok(arch().length>=2, `meses archivados: ${arch().map(([k])=>k.split('/').pop()).join(', ')}`);
ok([...ids].every(i=>mainIds.has(i)||aIds.has(i)), `ningún registro perdido (${mainIds.size} recientes + ${aIds.size} archivados = ${total+1} con salud)`);
ok([...mainIds].every(i=>!aIds.has(i)), 'sin duplicados entre principal y archivo');
const kb=Buffer.byteLength(JSON.stringify(main()))/1024; ok(kb<300, `documento principal ${kb.toFixed(0)} KB`);
ok(main().ownerEmail==='a@x.com', 'Carlos queda como dueño de la bitácora antigua');
ok(aIds.has('h-old') && main().health.some(h=>h.id==='h-new'), 'salud vieja archivada, reciente en principal');
ok(await A.evaluate(()=>__S().events.length)===total, 'el teléfono A conserva todos los registros');
const B=await open('b'); await sleep(2500);
ok(await B.evaluate(()=>__S().events.length)===total, 'un teléfono nuevo (B) recibe también los registros archivados');
await B.evaluate(()=>{switchTab('feeding')}); await sleep(500);
ok(await B.evaluate(()=>/Ver más/.test(document.getElementById('timelineList').innerText)), 'historial con "Ver más"');
// B borra un registro viejo y edita otro
const oldDel='e900', oldEd='e1000';
await B.evaluate((d,e)=>{ __S().events=__S().events.filter(x=>x.id!==d); const it=__S().events.find(x=>x.id===e); it.note='editada en B'; __save(); },oldDel,oldEd); await sleep(2500);
const aAfter=archIds(); const edited=arch().flatMap(([,d])=>d.events||[]).find(x=>x.id===oldEd);
ok(!aAfter.has(oldDel), 'borrado viejo desaparece del archivo');
ok(edited && edited.note==='editada en B', 'edición vieja llega al archivo');
ok(await A.evaluate((d,e)=>!__S().events.some(x=>x.id===d) && __S().events.find(x=>x.id===e)?.note==='editada en B',oldDel,oldEd), 'A ve el borrado y la edición de B');
// A agrega un registro con fecha de hace 70 días
await A.evaluate(()=>{ __S().events.unshift({id:'back70',kind:'feed',timestamp:new Date(Date.now()-70*864e5).toISOString(),ounces:2,feedType:'Materna',intervalHours:3,note:'tardío',caregiver:'Carlos'}); __save(); }); await sleep(2500);
ok(archIds().has('back70') && !main().events.some(x=>x.id==='back70'), 'registro con fecha vieja va directo al archivo');
ok(await B.evaluate(()=>__S().events.some(x=>x.id==='back70')), 'B lo recibe');
// recargar B no resucita el borrado
await B.reload(); await sleep(4000);
ok(await B.evaluate(d=>!__S().events.some(x=>x.id===d),oldDel), 'al recargar, lo borrado sigue borrado');
// Claudia (no dueña) no puede quitar a nadie
ok(await B.evaluate(()=>!document.querySelector('[onclick^="removeFamilyMember"]')), 'Claudia no ve botones de Quitar');
await A.evaluate(()=>{openProfileModal()}); await sleep(500);
ok(await A.evaluate(()=>!!document.querySelector('[onclick="removeFamilyMember(\'b@x.com\')"]')), 'Carlos ve Quitar junto a Claudia');
await A.screenshot({path:'/tmp/arch_profile.png'});
await A.evaluate(()=>removeFamilyMember('b@x.com')); await sleep(2500);
ok(!main().memberEmails.includes('b@x.com'), `quitada del servidor: ${JSON.stringify(main().memberEmails)}`);
await sleep(1500);
ok(await B.evaluate(()=>!document.getElementById('bitacoraPicker')?.classList.contains('hidden') || !__resolved()), 'B pierde acceso');
ok(await A.evaluate(()=>!__fam().some(m=>m.email==='b@x.com')), 'A ya no la tiene en la familia');
await sleep(1500); ok(!main().memberEmails.includes('b@x.com'), 'no reaparece después');
console.log('errors A',JSON.stringify(errs.a),'B',JSON.stringify(errs.b));
await b.close();
