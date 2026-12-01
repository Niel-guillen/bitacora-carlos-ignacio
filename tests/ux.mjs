import puppeteer from 'puppeteer-core'; import fs from 'fs';
const [,,html]=process.argv;
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const css='';
async function page(theme){
const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.setRequestInterception(true);
p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
 if(u.includes('firebasejs')) return js(fs.readFileSync('mockv.js','utf8'));
 if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
 if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
 if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
await p.evaluateOnNewDocument(t=>{localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:t,until:Date.now()+3600e3}))},theme);
await p.goto('file://'+html); await new Promise(r=>setTimeout(r,2000)); return p;}
const p=await page('light');
await p.screenshot({path:'/tmp/u_home.png'});
await p.evaluate(()=>openQuickActionSheet()); await new Promise(r=>setTimeout(r,300)); await p.screenshot({path:'/tmp/u_menu.png'});
await p.evaluate(()=>qsShow('feed')); await new Promise(r=>setTimeout(r,300)); await p.screenshot({path:'/tmp/u_feed.png'});
// save a feed: +0.5 oz, 'Leche Materna', -15m
const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('bitacora_ci_events_v4')).filter(e=>e.kind==='feed').length);
await p.evaluate(()=>{qsStep(0.5);qsPick('type','Leche Materna');qsPick('ago','15');qsSaveFeed();}); await new Promise(r=>setTimeout(r,600));
const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('bitacora_ci_events_v4')).filter(e=>e.kind==='feed').sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp)));
console.log('feeds',before,'->',after.length,'newest:',after.find(f=>f.feedType==='Leche Materna'&&f.ounces===3.5)?'3.5 oz Materna OK':'MISSING');
console.log('hero:',await p.$eval('#heroNextCountdown',e=>e.textContent),'|',await p.$eval('#heroNextDetail',e=>e.textContent));
await p.evaluate(()=>toggleSleepQuick()); await new Promise(r=>setTimeout(r,1200));
console.log('sleep:',await p.$eval('#heroSleepText',e=>e.textContent));
await p.evaluate(()=>toggleSleepQuick()); await new Promise(r=>setTimeout(r,500));
console.log('sleep after stop:',await p.$eval('#heroSleepText',e=>e.textContent),'| sleeps:',await p.evaluate(()=>JSON.parse(localStorage.getItem('bitacora_ci_events_v4')).filter(e=>e.kind==='sleep').length));
await p.evaluate(()=>openQuickActionSheet('diaper')); await p.evaluate(()=>quickLogDiaper('Popó')); await new Promise(r=>setTimeout(r,400));
console.log('diaper hero:',await p.$eval('#heroDiaperText',e=>e.textContent));
await p.evaluate(()=>toggleDarkMode()); console.log('toggle -> dark:',await p.evaluate(()=>document.documentElement.classList.contains('dark')));
console.log('errors light',p.errs);
const d=await page('dark'); await d.screenshot({path:'/tmp/u_dark.png'}); await d.evaluate(()=>openQuickActionSheet()); await new Promise(r=>setTimeout(r,300)); await d.screenshot({path:'/tmp/u_dark_menu.png'});
console.log('errors dark',d.errs);
// auto mode check: no override -> follows hour
const a=await b.newPage(); await a.goto('file://'+html).catch(()=>{});
await b.close();
