import puppeteer from 'puppeteer-core'; import fs from 'fs';
const html=process.argv[2]; let server=null;
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const css='';
async function dev(name){ const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 await p.exposeFunction('__srvGet',()=>server); await p.exposeFunction('__srvSet',s=>{server=s});
 await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
  if(u.includes('firebasejs')) return js(fs.readFileSync('mockshared.js','utf8'));
  if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
  if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
  if(u.includes('calendar.google.com')) { p.lastNav=u; return r.respond({status:200,contentType:'text/html',body:'<h1>gcal</h1>'}); }
  if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
 p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
 await p.evaluateOnNewDocument(n=>{window.__DEV=n;localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:'light',until:Date.now()+3600e3}))},name);
 await p.goto('file://'+html); await new Promise(r=>setTimeout(r,1800)); return p; }
server=JSON.stringify({events:[{id:'ev-1',kind:'feed',timestamp:new Date(Date.now()-3600e3).toISOString(),ounces:3,feedType:'Fórmula',intervalHours:3}],growth:[],meds:[],babyProfile:{name:'Carlos Ignacio',birthDate:'2026-11-20'}});
const A=await dev('A'); const B=await dev('B'); await new Promise(r=>setTimeout(r,2500));
console.log('family on server:',JSON.stringify(JSON.parse(server).babyProfile.family));
await A.evaluate(()=>scheduleNextFeedCalendar()); await new Promise(r=>setTimeout(r,400));
await A.screenshot({path:'/tmp/cal.png'});
console.log('invitees shown to A:',await A.$$eval('.cal-invitee',els=>els.map(e=>e.value+':'+e.checked)));
await A.evaluate(()=>calOpenGoogle()); await new Promise(r=>setTimeout(r,800));
console.log('nav:',JSON.stringify(decodeURIComponent(A.url())));
console.log('pages in A ctx:',(await A.browserContext().pages()).length);
// ICS content
await B.evaluate(()=>{window.__ics=null; const o=URL.createObjectURL; URL.createObjectURL=function(bl){bl.text().then(t=>window.__ics=t); return o.call(URL,bl)}; scheduleNextFeedCalendar(); calDownloadIcs();}); await new Promise(r=>setTimeout(r,500));
console.log('ICS alarms:',(await B.evaluate(()=>window.__ics||'')).match(/TRIGGER:[^\r\n]+/g));
console.log('errors',A.errs,B.errs); await b.close();
