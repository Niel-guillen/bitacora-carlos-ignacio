import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { makeServer } from './server.mjs';
const html=process.argv[2]; const css='';
const S=makeServer({ carlos_ignacio_guillen:{ babyProfile:{name:'Carlos Ignacio',birthDate:'2026-11-20',family:[{name:'Carlos Daniel Guillén',email:'a@x.com'},{name:'Claudia Cuartin',email:'b@x.com'}]}, memberEmails:['a@x.com','b@x.com'], events:[],growth:[],meds:[],deleted:{} } });
const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function device(dev){ const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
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
 await p.goto('file://'+html); await wait(2000); return p; }
const A=await device('a'); const B=await device('b'); await wait(1200);
console.log('1 folders on server:',(S.docs.carlos_ignacio_guillen.folders||[]).map(f=>f.name).join(', '));
await A.evaluate(()=>{switchTab('meds'); openDocsFolder('f-recipes'); openUploadSheet();});
const inp=await A.$('#uploadGallery'); await inp.uploadFile('./fixtures/recipe1.jpg','./fixtures/recipe2.jpg'); await wait(500);
await A.evaluate(()=>{document.getElementById('uploadTitle').value='Récipe antibiótico'; document.getElementById('uploadNote').value='Dr. Pérez, control de 1 mes';});
await A.evaluate(()=>document.querySelector('#uploadSheet > div:last-child').scrollTo(0,0)); await A.screenshot({path:'/tmp/d_upload.png'});
await A.evaluate(()=>saveUpload()); await wait(4000);
const metas=Object.entries(S.store).filter(([p])=>p.split('/').length===4);
const chunks=Object.keys(S.store).filter(p=>p.includes('/chunks/'));
const orig=fs.statSync('./fixtures/recipe1.jpg').size+fs.statSync('./fixtures/recipe2.jpg').size;
console.log('2 uploaded:',metas.map(([p,d])=>`${d.title} | ${d.pages} pág | ${(d.size/1024).toFixed(0)} KB (fotos originales ${(orig/1024).toFixed(0)} KB) | folder ${d.folderId} | chunks ${d.chunks} | thumb ${d.thumb?Math.round(d.thumb.length/1024)+'KB':'no'}`), '| chunk docs:',chunks.length,'| errors',await A.$eval('#uploadError',e=>e.classList.contains('hidden')?'none':e.textContent));
// verify PDF header
const allChunks=chunks.sort().map(p=>S.store[p].data).join(''); const pdfBytes=Buffer.from(allChunks,'base64'); fs.writeFileSync('/tmp/d_out.pdf',pdfBytes); console.log('   pdf header:',pdfBytes.slice(0,5).toString());
await A.screenshot({path:'/tmp/d_folder.png'});
// Claudia sees it
await B.evaluate(()=>{switchTab('meds'); openDocsFolder('f-recipes');}); await wait(1500);
console.log('3 Claudia sees files:',await B.$$eval('#docsFiles button',els=>els.map(e=>e.innerText.split('\n')[0])));
await B.evaluate(id=>openDoc(id), metas[0][0].split('/').pop()); await wait(1500);
console.log('   Claudia viewer loaded:',await B.evaluate(()=>!!document.querySelector('#docViewerBody object')), 'blob size', await B.evaluate(()=>window.currentDoc===undefined?'n/a':'') );
await B.screenshot({path:'/tmp/d_viewer.png'}); await B.evaluate(()=>closeDocViewer());
// folders + subfolder + pdf
await A.evaluate(()=>{openDocsFolder('f-informes'); openFolderSheet(); document.getElementById('folderName').value='Consulta 1 mes'; document.getElementById('folderDate').value='2026-12-20'; saveFolder();}); await wait(1200);
const sub=(S.docs.carlos_ignacio_guillen.folders||[]).find(f=>f.name==='Consulta 1 mes');
console.log('4 subfolder on server:',sub&&sub.parentId,sub&&sub.date);
await A.evaluate(id=>{openDocsFolder(id); openUploadSheet();},sub.id);
const pin=await A.$('#uploadPdf'); await pin.uploadFile('./fixtures/informe.pdf'); await wait(300);
await A.evaluate(()=>saveUpload()); await wait(2500);
console.log('   files in subfolder:',Object.entries(S.store).filter(([p,d])=>p.split('/').length===4 && d.folderId===sub.id).map(([p,d])=>d.title+' '+(d.size/1024).toFixed(0)+'KB'));
await B.evaluate(id=>openDocsFolder(id),sub.id); await wait(1500);
console.log('   Claudia breadcrumb:',await B.$eval('#docsBreadcrumb',e=>e.innerText.replace(/\n/g,' ')));
// delete pdf
const pid=Object.entries(S.store).find(([p,d])=>p.split('/').length===4 && d.folderId===sub.id)[0].split('/').pop();
await A.evaluate(id=>openDoc(id),pid); await wait(1200); await A.evaluate(()=>deleteCurrentDoc()); await wait(1200);
console.log('5 after delete, docs left:',Object.keys(S.store).filter(p=>p.split('/').length===4).length,'chunks left:',Object.keys(S.store).filter(p=>p.includes('/chunks/')).length);
await A.evaluate(()=>{openDocsFolder(null); window.scrollTo(0,0); document.getElementById('docsCard').scrollIntoView();}); await wait(500); await A.screenshot({path:'/tmp/d_root.png'});
console.log('errors',A.errs,B.errs); await b.close();
