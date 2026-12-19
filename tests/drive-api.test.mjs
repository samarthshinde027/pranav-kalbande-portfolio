import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
test('Admin import publishes an image to unauthenticated viewers (mock Drive download)',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pk-drive-api-'));const port=19285;
 const child=spawn(process.execPath,['--import','./tests/mock-drive.mjs','server.mjs'],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',DATA_DIR:dir,ADMIN_PASSWORD:'test-password-123'},stdio:'ignore'});
 const base='http://127.0.0.1:'+port;
 try{
  for(let i=0;i<50;i++){try{await fetch(base+'/api/projects');break}catch{await new Promise(r=>setTimeout(r,100))}}
  const request=(url,method='GET',body,cookie)=>fetch(base+url,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  const p=(await (await request('/api/projects')).json())[0];const id=p.id;
  const login=await request('/api/admin/login','POST',{password:'test-password-123'});const cookie=login.headers.get('set-cookie').split(';')[0];
  const newLink='https://drive.google.com/file/d/demo-image-123456789/view';
  assert.equal((await request('/api/admin/projects/'+id,'PUT',{...p,image:newLink})).status,401);
  const response=await request('/api/admin/projects/'+id,'PUT',{...p,image:newLink,imageOriginal:true},cookie);
  assert.equal(response.status,200);const saved=await response.json();assert.match(saved.image,/^\/media\//);
  assert.equal(saved.imageOriginal,true);assert.equal(saved.imageSource,newLink);
  const all=await (await request('/api/projects')).json();assert.equal(all[0].image,saved.image);
  const visible=await request(saved.image);assert.equal(visible.status,200);assert.equal(visible.headers.get('content-type'),'image/webp');
  assert.deepEqual(Buffer.from(await visible.arrayBuffer()),await fs.readFile('public/images/project-1.webp'));
  assert.equal((await request('/api/admin/projects/'+id,'DELETE',undefined,cookie)).status,200);
  assert.equal((await request(saved.image)).status,404);
 }finally{child.kill();await fs.rm(dir,{recursive:true,force:true})}
});
