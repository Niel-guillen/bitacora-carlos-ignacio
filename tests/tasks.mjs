import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2]; const css='';
const now=Date.now();
const S=makeServer({ carlos_ignacio_guillen:{ babyProfile:{name:'Carlos Ignacio',birthDate:'2026-11-20',family:[{name:'Carlos Daniel Guillén',email:'a@x.com'},{name:'Claudia Cuartin',email:'b@x.com'}]}, memberEmails:['a@x.com','b@x.com'],
 events:[{id:'ev-1',kind:'feed',timestamp:new Date(now-2.8*3600e3).toISOString(),ounces:3,feedType:'Leche Materna',intervalHours:3}], growth:[], meds:[{id:'med-1',name:'Vitamina D',dose:'1 gota',frequencyHours:8,lastDoseAt:new Date(now-(8*60-10)*60000).toISOString()}], deleted:{} } });
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function device(dev,name){ const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.exposeFunction('__srv',(op,args)=>JSON.stringify(S.handle(op,JSON.parse(args))??null));
 await p.setRequestInterception(true);
 const mock=fs.readFileSync('mockmulti.js','utf8').replace("displayName: 'Dev ' + DEV.toUpperCase()",`displayName: ${JSON.stringify(name)}`);
 p.on('request',r=>{const u=r.url(); const js=body=>r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
  if(u.includes('firebasejs')) return js(mock);
  if(u.includes('fonts.googleapis.com/css')) return r.respond({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:''});
  if(u.includes('chart.js')) return js(fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8'));
  if(u.startsWith('http')) return r.respond({status:404,body:''}); r.continue();});
 p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.evaluateOnNewDocument(d=>{window.__DEV=d; localStorage.setItem('sproutly_theme_override_v1',JSON.stringify({mode:'light',until:Date.now()+3600e3}))},dev);
 await p.goto('file://'+html); await wait(2000); return p; }
const A=await device('a','Carlos Daniel Guillén'); const B=await device('b','Claudia Cuartin'); await wait(1000);
// Claudia: task for Carlos + checklist
await B.evaluate(()=>{openChat(); openTaskSheet('task'); document.getElementById('taskTitle').value='Esterilizar los biberones'; document.getElementById('taskAssignee').value='a@x.com';}); 
await B.evaluate(()=>saveTask()); await wait(800);
await B.evaluate(()=>{openTaskSheet('checklist'); document.getElementById('taskTitle').value='Compras para el bebé'; const ins=[...document.querySelectorAll('.cl-item')]; ins[0].value='Pañales talla RN'; ins[1].value='Toallitas húmedas'; ins[2].value='Crema para pañalitis'; document.getElementById('taskAssignee').value='a@x.com';});
await B.screenshot({path:'/tmp/t_sheet.png'});
await B.evaluate(()=>saveTask()); await wait(1500);
const tasks=Object.entries(S.store).filter(([p])=>p.includes('/tasks/')).map(([p,d])=>[p.split('/').pop(),d]);
console.log('1 tasks on server:',tasks.map(([id,d])=>`${d.type}:${d.title} -> ${d.assigneeEmail} items=${(d.items||[]).length}`), '| chat msgs:',(S.msgs.carlos_ignacio_guillen||[]).map(m=>m.kind+':'+m.text));
// Carlos notifications
await wait(1000);
console.log('2 Carlos bell badge:',await A.$eval('#notifBadge',e=>e.classList.contains('hidden')?'hidden':e.textContent));
await A.evaluate(()=>openNotifications()); await wait(300);
console.log('   notifications:',await A.$$eval('#notifList button',els=>els.map(e=>e.innerText.split('\n').slice(0,2).join(' | '))));
await A.screenshot({path:'/tmp/t_notif.png'}); await A.evaluate(()=>closeNotifications());
// Carlos opens chat & marks task done + 1 item
await A.evaluate(()=>openChat()); await wait(500); await A.screenshot({path:'/tmp/t_chat.png'});
const taskId=tasks.find(([id,d])=>d.type==='task')[0]; const cl=tasks.find(([id,d])=>d.type==='checklist');
await A.evaluate(id=>toggleTaskDone(id),taskId); await wait(600);
await A.evaluate((id,it)=>toggleChecklistItem(id,it),cl[0],cl[1].items[0].id); await wait(300);
await B.evaluate((id,it)=>toggleChecklistItem(id,it),cl[0],cl[1].items[1].id); await wait(1200);
const cl2=S.store[`bitacoras/carlos_ignacio_guillen/tasks/${cl[0]}`];
console.log('3 task done by:',S.store[`bitacoras/carlos_ignacio_guillen/tasks/${taskId}`].doneBy,'| checklist done:',cl2.items.map(i=>i.text+':'+(i.done?i.doneBy:'-')).join(', '));
await A.evaluate(()=>setChatTab('tasks')); await wait(400); await A.screenshot({path:'/tmp/t_tasks.png'});
await B.evaluate(()=>{closeChat(); openNotifications();}); await wait(400);
console.log('4 Claudia notifications:',await B.$$eval('#notifList button',els=>els.map(e=>e.innerText.split('\n').slice(0,2).join(' | '))));
console.log('errors',A.errs,B.errs); await b.close();
