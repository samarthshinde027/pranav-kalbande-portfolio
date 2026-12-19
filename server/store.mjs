import fs from 'node:fs/promises';
import path from 'node:path';
import { projects } from '../src/projects.mjs';
import { mediaPath,parseDriveLink } from './drive-images.mjs';
export function createStore(dir){
 let queue=Promise.resolve();
 const file=path.join(dir,'portfolio.json');
 async function read(){try{return JSON.parse(await fs.readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;return {projects:structuredClone(projects),messages:[]}}}
 function change(fn){
  const work=queue.then(async()=>{const data=await read();const result=fn(data);await fs.mkdir(dir,{recursive:true});const tmp=file+'.tmp';await fs.writeFile(tmp,JSON.stringify(data,null,2),{mode:0o600});await fs.rename(tmp,file);return result});
  queue=work.catch(()=>{});return work;
 }
 return {read,change};
}
export const clean=(v,n=200)=>typeof v==='string'?v.trim().slice(0,n):'';
export function validateProject(v){
 const title=clean(v.title),id=clean(v.id,80),type=clean(v.type,40),subtitle=clean(v.subtitle),description=clean(v.description,3000),image=clean(v.image,500);
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)||!title||!type||!subtitle||!description)throw Error('Enter a valid slug, title, category, summary and description.');
 if(image.startsWith('https://'))parseDriveLink(image);else if(!/^\/images\/[a-zA-Z0-9_.-]+$/.test(image)&&!(mediaPath.test(image)&&!image.endsWith(".pdf")))throw Error('Use a Google Drive image share link or an existing local /images/ filename.');
 return {id,title,type,subtitle,description,image,imageOriginal:v.imageOriginal===true,number:clean(v.number,5)||'—',focus:(Array.isArray(v.focus)?v.focus:[]).map(x=>clean(x,80)).filter(Boolean).slice(0,8)};
}
export function validateMessage(v){
 const name=clean(v.name,100),email=clean(v.email,200),subject=clean(v.subject,120),message=clean(v.message,5000);
 if(!name||!/^\S+@\S+\.\S+$/.test(email)||!subject||message.length<10)throw Error('Enter your name, valid email, subject and message (at least 10 characters).');
 return {name,email,subject,message};
}
