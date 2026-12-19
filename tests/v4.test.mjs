import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
test('4.0 CMS: media, draft privacy, content, analytics and backup restore',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pk4-api-')),port=19286;
 const child=spawn(process.execPath,['--import','./tests/mock-drive.mjs','server.mjs'],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',DATA_DIR:dir,ADMIN_PASSWORD:'test-password-123',SITE_URL:'https://example.com'},stdio:'ignore'});
 const base='http://127.0.0.1:'+port;
 const req=(u,method='GET',data,cookie)=>fetch(base+u,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});
 try{
  for(let i=0;i<100;i++){try{await req('/api/projects');break}catch{await new Promise(r=>setTimeout(r,100))}}
  const login=await req('/api/admin/login','POST',{password:'test-password-123'});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
  const originals=await (await req('/api/projects')).json();assert.equal(originals.length,5);
  const p=originals[0],id='new-draft',img='https://drive.google.com/file/d/demo-image-123456789/view',pdf='https://drive.google.com/file/d/demo-pdf-123456789/view',video='https://drive.google.com/file/d/demo-video-123456789/view';
  const item=(input,caption,kind='image')=>({input,caption,kind});
  const payload={...p,id,title:'Private draft',status:'draft',image:img,gallery:[item(img,'First'),item('/images/project-2.webp','Second')],materials:[item(img,'Mood board')],plans:[item(img,'Plan'),item(pdf,'PDF plan','pdf')],documents:[item(pdf,'Document')],videos:[item(video,'Walkthrough','video')],day:[item(img,'Day')],night:[item('/images/hero.webp','Night')]};
  const result=await req('/api/admin/projects','POST',payload,cookie);assert.equal(result.status,201,await result.clone().text());const saved=await result.json();
  assert.equal(saved.gallery.length,2);assert.equal(saved.documents[0].kind,'pdf');assert.match(saved.videos[0].src,/\/preview$/);
  assert.equal((await (await req('/api/projects')).json()).length,5);assert.equal((await (await req('/api/admin/projects','GET',undefined,cookie)).json()).length,6);
  assert.equal((await req(saved.image)).status,404);assert.equal((await req(saved.image,'GET',undefined,cookie)).status,200);assert.equal((await req('/projects/'+id)).status,404);
  assert.doesNotMatch(await (await req('/sitemap.xml')).text(),/new-draft/);
  const publish=await req('/api/admin/projects/'+id,'PUT',{...saved,status:'published',gallery:[saved.gallery[1],saved.gallery[0]]},cookie);assert.equal(publish.status,200,await publish.clone().text());assert.equal((await publish.json()).gallery[0].caption,'Second');
  assert.equal((await req(saved.image)).status,200);assert.equal((await req(saved.documents[0].src)).headers.get('content-type'),'application/pdf');
  const c=await (await req('/api/content')).json();const update=await req('/api/admin/content','PUT',{...c,heroTitle:'New title',cv:pdf,cvLabel:'Updated CV'},cookie);assert.equal(update.status,200,await update.clone().text());const updated=await update.json();assert.equal(updated.heroTitle,'New title');assert.match(updated.cv,/\/media\/.*\.pdf$/);
  assert.equal((await req(updated.cv)).status,200);await req('/api/view','POST',{page:'/projects/'+id});const a=await (await req('/api/admin/analytics','GET',undefined,cookie)).json();assert.equal(Object.values(a.days)[0]['/projects/'+id],1);
  const backup=await (await req('/api/admin/backup','GET',undefined,cookie)).json();assert.equal(backup.format,'pk-portfolio-4');assert.ok(backup.media.length>=2);
  await req('/api/admin/projects/'+id,'DELETE',undefined,cookie);assert.equal((await (await req('/api/projects')).json()).length,5);
  const wrong=structuredClone(backup);wrong.media[0].data='broken';assert.equal((await req('/api/admin/restore','POST',wrong,cookie)).status,400);
  const restore=await req('/api/admin/restore','POST',backup,cookie);assert.equal(restore.status,200,await restore.clone().text());assert.equal((await (await req('/api/projects')).json()).length,6);assert.equal((await req(saved.image)).status,200);assert.equal((await (await req('/api/content')).json()).heroTitle,'New title');
 }finally{child.kill();await fs.rm(dir,{recursive:true,force:true})}
});
