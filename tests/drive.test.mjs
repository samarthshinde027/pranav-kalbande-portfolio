import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {parseDriveLink,importDriveImage,mediaPath} from '../server/drive-images.mjs';
const share='https://drive.google.com/file/d/demo-image-123456789/view?usp=sharing&resourcekey=abc-123';
const image=await fs.readFile(new URL('../public/images/project-1.webp',import.meta.url));
test('Drive share links normalize without using untrusted hosts',()=>{
 const u=parseDriveLink(share);assert.equal(u.hostname,'drive.usercontent.google.com');assert.equal(u.searchParams.get('id'),'demo-image-123456789');assert.equal(u.searchParams.get('resourcekey'),'abc-123');
 assert.equal(parseDriveLink('https://drive.google.com/open?id=demo-image-123456789').searchParams.get('id'),'demo-image-123456789');
 assert.throws(()=>parseDriveLink('https://drive.google.com.evil.example/file/d/demo-image-123456789/view'));
 assert.throws(()=>parseDriveLink('https://drive.google.com/drive/folders/demo-image-123456789'));
});
test('Down­loader caches public image bytes; rejects HTML and foreign redirects',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pk-drive-'));try{
  const url=await importDriveImage(share,dir,async()=>new Response(image,{headers:{'Content-Type':'image/webp'}}));
  assert.match(url,mediaPath);assert.deepEqual(await fs.readFile(path.join(dir,path.basename(url))),image);
  await assert.rejects(importDriveImage(share,dir,async()=>new Response('<html>Sign in</html>')),/supported image/);
  await assert.rejects(importDriveImage(share,dir,async()=>new Response(null,{status:302,headers:{location:'http://127.0.0.1/private'}})),/unsupported location/);
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});
