import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
test('production HTTP API and admin CRUD',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pk-api-'));const port=19284;
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',DATA_DIR:dir,ADMIN_PASSWORD:'test-password-123',SITE_URL:'https://example.com'},stdio:'ignore'});
 const base='http://127.0.0.1:'+port;
 try{
  for(let i=0;i<50;i++){try{await fetch(base+'/api/projects');break}catch{await new Promise(r=>setTimeout(r,100))}}
  const request=(url,method='GET',body,cookie)=>fetch(base+url,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  assert.equal((await request('/api/admin/messages')).status,401);
  assert.equal((await request('/api/admin/login','POST',{password:'bad'})).status,401);
  const login=await request('/api/admin/login','POST',{password:'test-password-123'});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await request('/api/contact','POST',{name:'Test',email:'test@example.com',subject:'Test',message:'Testing persistent inquiry.'})).status,201);
  assert.equal((await (await request('/api/admin/messages','GET',undefined,cookie)).json()).length,1);
  let projects=await (await request('/api/projects')).json();assert.equal(projects.length,5);
  const newProject={...projects[0],id:'test-project',title:'Test project'};
  assert.equal((await request('/api/admin/projects','POST',newProject,cookie)).status,201);
  assert.equal((await request('/api/admin/projects/test-project','PUT',{...newProject,title:'Changed'},cookie)).status,200);
  assert.equal((await request('/api/admin/projects/test-project','DELETE',undefined,cookie)).status,200);
  assert.match(await (await request('/projects/art-cultural-centre')).text(),/<title>Art &amp; Cultural Interaction Centre/);
  assert.match(await (await request('/sitemap.xml')).text(),/art-cultural-centre/);
  assert.equal((await request('/api/admin/logout','POST',{},cookie)).status,200);
  assert.equal((await request('/api/admin/messages','GET',undefined,cookie)).status,401);
 }finally{child.kill();await fs.rm(dir,{recursive:true,force:true})}
});
