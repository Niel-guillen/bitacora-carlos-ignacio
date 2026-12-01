import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2]; const css='';
const loc=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); const d=n=>{const x=new Date(); x.setDate(x.getDate()-n); return loc(x)};
const m=n=>{const x=new Date(); x.setMonth(x.getMonth()-n); return loc(x)};
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
for (const [label,bd,shot] of [['9 días',d(9)],['15 días',d(15),'/tmp/c15.png'],['1 mes',m(1)],['6 meses',m(6),'/tmp/c6.png'],['12 meses',m(12)]]) {
 const S=makeServer({ carlos_ignacio_guillen:{ babyProfile:{name:'Carlos Ignacio',birthDate:bd,family:[{name:'A',email:'a@x.com'}]}, memberEmails:['a@x.com'], events:[],growth:[],meds:[],deleted:{} } });
 const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
 await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
  if(u.includes('firebasejs')) return js(fs.readFileSync('mockmulti.js','utf8'));
  if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
  if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
  if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.evaluateOnNewDocument(()=>{window.__DEV='a'; localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:'light',until:Date.now()+3600e3}))});
 await p.goto('file://'+html); await new Promise(r=>setTimeout(r,2000));
 const vis=await p.$eval('#milestoneBanner',e=>!e.classList.contains('hidden'));
 console.log(label.padEnd(9),'banner:',vis, vis? '| '+await p.$eval('#milestoneTitle',e=>e.textContent)+' | '+await p.$eval('#milestoneTip p',e=>e.textContent):'', errs);
 if (label==='9 días') { await p.evaluate(()=>{openMilestoneModal(); toggleMilestoneSimulation(true);}); await new Promise(r=>setTimeout(r,300)); console.log('   preview next:',await p.$eval('#modalMilestoneHeading',e=>e.textContent)); await p.screenshot({path:'/tmp/c_modal.png'}); }
 if (shot) await p.screenshot({path:shot});
 await ctx.close();
}
await b.close();
