import puppeteer from 'puppeteer-core'; import fs from 'fs';
const html=process.argv[2];
let server=null;
const now=Date.now(); const iso=h=>new Date(now-h*3600e3).toISOString();
server=JSON.stringify({events:[
 {id:'ev-1',kind:'feed',timestamp:iso(3),ounces:3,feedType:'Fórmula',intervalHours:3},
 {id:'ev-2',kind:'feed',timestamp:iso(6),ounces:2,feedType:'Pecho',intervalHours:3},
 {id:'dp-1',kind:'diaper',timestamp:iso(2),diaperType:'Pipí'}],growth:[{id:'gr-1',date:'2026-11-20',weightKg:3.3,heightCm:50}],meds:[],
 babyProfile:{name:'Carlos Ignacio',birthDate:'2026-06-28'},updatedAt:now});
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
async function device(name, legacy){
 const ctx=await b.createBrowserContext(); const p=await ctx.newPage();
 await p.exposeFunction('__srvGet',()=>server); await p.exposeFunction('__srvSet',s=>{server=s});
 await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
  if(u.includes('firebasejs')) return js(fs.readFileSync('mockshared.js','utf8'));
  if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
  if(u.includes('jspdf')) return js(fs.readFileSync('node_modules/jspdf/dist/jspdf.umd.min.js','utf8'));
  if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.evaluateOnNewDocument((n,leg)=>{window.__DEV=n; if(leg && !localStorage.getItem('seed')){localStorage.setItem('seed','1');localStorage.setItem('bitacora_ci_events_v3',JSON.stringify([{id:'ev-old',kind:'feed',timestamp:'2026-11-25T08:00:00Z',ounces:2,feedType:'Fórmula'}]));}},name,legacy);
 await p.goto('file://'+html); await new Promise(r=>setTimeout(r,1500)); p.errs=errs; return p;
}
const ids=s=>JSON.parse(s).events.map(e=>e.id).sort().join(',');
const local=async p=>JSON.parse(await p.evaluate(()=>localStorage.getItem('bitacora_ci_events_v4'))).map(e=>e.id).sort().join(',');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const A=await device('A',true); const B=await device('B',false);
await wait(1200);
console.log('1 start server:',ids(server),'| birth',JSON.parse(server).babyProfile.birthDate);
// both offline add a diaper simultaneously
await A.evaluate(()=>{window.__OFFLINE=true}); await B.evaluate(()=>{window.__OFFLINE=true});
await A.evaluate(()=>quickLogDiaper('Popó')); await wait(5); await B.evaluate(()=>quickLogDiaper('Pipí'));
await A.evaluate(()=>{window.__OFFLINE=false; syncPendingQueue()}); await B.evaluate(()=>{window.__OFFLINE=false; syncPendingQueue()});
await wait(2500);
console.log('2 after concurrent adds  server:',ids(server)); console.log('   A:',await local(A)); console.log('   B:',await local(B));
// A deletes ev-2
await A.evaluate(()=>deleteEvent('ev-2')); await wait(2500);
console.log('3 after A deletes ev-2  server:',ids(server)); console.log('   B:',await local(B));
// old client overwrites server with stale arrays (no tombstones), missing new diapers
const s=JSON.parse(server); s.events=s.events.filter(e=>!e.id.startsWith('ev-17')); s.events.push({id:'ev-2',kind:'feed',timestamp:iso(6),ounces:2}); delete s.deleted; server=JSON.stringify(s);
await wait(2500);
console.log('4 after stale overwrite server:',ids(server)); console.log('   A:',await local(A)); console.log('   B:',await local(B));
console.log('   tombstones:',Object.keys(JSON.parse(server).deleted||{}));
console.log('5 birth date on server:',JSON.parse(server).babyProfile.birthDate);
console.log('errors',A.errs,B.errs);
await b.close();
