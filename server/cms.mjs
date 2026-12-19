import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {defaultContent,imageKeys,docKeys,isPublished} from '../src/content.mjs';
import {importDriveImage,parseDriveLink,mediaPath,imageFormat} from './drive-images.mjs';
const localImage=/^\/images\/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp|gif)$/i;
const localPdf=/^\/downloads\/[a-zA-Z0-9_.-]+\.pdf$/i;
const text=(v,max=5000)=>typeof v==='string'?v.trim().slice(0,max):'';
const imageRef=v=>localImage.test(v)||(mediaPath.test(v)&&!v.endsWith('.pdf'));
const pdfRef=v=>localPdf.test(v)||(mediaPath.test(v)&&v.endsWith('.pdf'));
export const mediaFields=['gallery','materials','plans','documents','day','night'];
export function publicProjects(data){return data.projects.filter(isPublished)}
export function contentOf(data){return {...defaultContent,...data.content}}
export function refs(data,all=false){const out=new Set();for(const p of all?data.projects:publicProjects(data)){out.add(p.image);for(const k of mediaFields){const a=Array.isArray(p[k])?p[k]:p[k]?[p[k]]:[];for(const x of a)out.add(x.src)}}const c=contentOf(data);for(const k of [...imageKeys,...docKeys])out.add(c[k]);return out}
export function videoLink(input){const target=parseDriveLink(input);const u=new URL('https://drive.google.com/file/d/'+target.searchParams.get('id')+'/preview');if(target.searchParams.has('resourcekey'))u.searchParams.set('resourcekey',target.searchParams.get('resourcekey'));return {source:input,src:u.href}}
export function validHttps(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
export function createMediaManager(root,mediaDir){
 async function asset(input,kind='image',old,refresh=false){
  const value=text(input,1000);const valid=kind==='pdf'?pdfRef:imageRef;
  if(!value)throw Error('Enter a media link.');
  if(value.startsWith('https://')){
   parseDriveLink(value);
   if(!refresh&&old?.source===value&&valid(old.src)){try{await check(old.src);return old}catch{}}
   return {src:await importDriveImage(value,mediaDir,fetch,kind),source:value}
  }
  if(!valid(value))throw Error('Use a public Google Drive share link or a valid local '+kind+' path.');
  await check(value);return {src:value,...(old?.src===value&&old.source?{source:old.source}:{})}
 }
 async function check(src){if(mediaPath.test(src))await fs.access(path.join(mediaDir,path.basename(src)));else await fs.access(path.join(root,'public',src))}
 async function list(raw,old,kind,max){
  if(!Array.isArray(raw))return [];
  if(raw.length>max)throw Error('Too many media items (maximum '+max+').');
  return await Promise.all(raw.map(async (entry,i)=>{
   const input=text(entry?.input||entry?.source||entry?.src,1000);
   if(!input)return null;
   const previous=old?.find(x=>x.source===input||x.src===input);
   const type=kind==='plan'?(entry.kind==='pdf'?'pdf':'image'):kind;
   const a=await asset(input,type,previous,entry.refresh===true);return {...a,caption:text(entry.caption,200),kind:type};
  })).then(a=>a.filter(Boolean))
 }
 async function projectMedia(raw,previous){
  const out={status:(raw.status??previous?.status)==='draft'?'draft':'published'};
  for(const [key,kind,max] of [['gallery','image',12],['materials','image',8],['plans','plan',8],['documents','pdf',8],['day','image',1],['night','image',1]]){
   const value=raw[key]===undefined?previous?.[key]||[]:raw[key];
   out[key]=await list(value,previous?.[key],kind,max)
  }
  const vids=raw.videos===undefined?(previous?.videos||[]):raw.videos;
  if(!Array.isArray(vids)||vids.length>4)throw Error('Maximum four Drive videos.');
  out.videos=vids.map(v=>{const value=text(v.input||v.source,1000);return value?{...videoLink(value),caption:text(v.caption,200)}:null}).filter(Boolean);
  return out
 }
 async function saveContent(raw,previous){
  const out={...defaultContent};const sources={};
  for(const key of Object.keys(defaultContent)){
   if(imageKeys.includes(key)||docKeys.includes(key)){
    const old={src:previous[key],source:previous.sources?.[key]};const a=await asset(raw[key]??previous[key],docKeys.includes(key)?'pdf':'image',old,raw.refreshMedia===true);
    out[key]=a.src;if(a.source)sources[key]=a.source;
   }else{
    out[key]=text(raw[key]??previous[key]);if(['instagram','linkedin','heroCreditUrl'].includes(key)&&out[key]&&!validHttps(out[key]))throw Error('Social and credit links must use HTTPS.');
   }
  }
  if(!/^\S+@\S+\.\S+$/.test(out.email)||!out.name||!out.heroFirst)throw Error('Enter a valid name and email.');
  return {...out,sources}
 }
 return {asset,projectMedia,saveContent,check}
}
export function validateBackup(raw){
 if(raw?.format!=='pk-portfolio-4'||!raw.data||!Array.isArray(raw.data.projects)||!Array.isArray(raw.data.messages)||!Array.isArray(raw.media))throw Error('Invalid portfolio backup.');
 if(raw.data.projects.length>500||raw.data.messages.length>100000||raw.media.length>500)throw Error('Backup contains too many records.');
 const ids=new Set();for(const p of raw.data.projects){
  if(!p||!(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id))||ids.has(p.id)||!imageRef(p.image)||!['title','type','subtitle','description'].every(k=>typeof p[k]==='string')||!Array.isArray(p.focus)||!p.focus.every(x=>typeof x==='string'))throw Error('Invalid project in backup.');ids.add(p.id);
  for(const k of mediaFields){if(p[k]===undefined)continue;if(!Array.isArray(p[k])||p[k].length>12)throw Error('Invalid media list.');for(const x of p[k])if(!x||!(k==='documents'?pdfRef(x.src):k==='plans'?(x.kind==='pdf'?pdfRef(x.src):imageRef(x.src)):imageRef(x.src)))throw Error('Invalid backup media path.')}
  for(const v of p.videos||[]){if(videoLink(v.source).src!==v.src)throw Error('Invalid video link.')}
 }
 const c=contentOf(raw.data);
 for(const k of Object.keys(defaultContent))if(typeof c[k]!=='string')throw Error('Invalid website content.');
 for(const k of imageKeys)if(!imageRef(c[k]))throw Error('Invalid content image.');
 for(const k of docKeys)if(!pdfRef(c[k]))throw Error('Invalid CV or portfolio PDF.');
 for(const k of ['instagram','linkedin','heroCreditUrl'])if(c[k]&&!validHttps(c[k]))throw Error('Invalid content URL.');
 if(!/^\S+@\S+\.\S+$/.test(c.email))throw Error('Invalid email.');
 for(const m of raw.data.messages)if(!m||!['id','name','email','subject','message','createdAt'].every(k=>typeof m[k]==='string'))throw Error('Invalid inquiry record.');
 const a=raw.data.analytics||{};for(const [day,counts] of Object.entries(a)){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!counts||typeof counts!=='object'||Array.isArray(counts)||Object.entries(counts).some(([k,v])=>!(k==='/'||/^\/projects\/[a-z0-9-]+$/.test(k))||!Number.isSafeInteger(v)||v<0))throw Error('Invalid analytics record.')}
 const files=new Map();let total=0;
 for(const f of raw.media){
  if(!f||typeof f.name!=='string'||!mediaPath.test('/media/'+f.name)||typeof f.data!=='string'||files.has(f.name))throw Error('Invalid backup file.');
  const bytes=Buffer.from(f.data,'base64');total+=bytes.length;if(total>75*1024*1024||bytes.length>15*1024*1024)throw Error('Backup media exceeds limit.');
  const ext=f.name.split('.').pop();if(crypto.createHash('sha256').update(bytes).digest('hex')!==f.name.split('.')[0]||(ext==='pdf'?bytes.subarray(0,5).toString()!=='%PDF-':imageFormat(bytes)!==ext))throw Error('Backup media integrity check failed.');
  files.set(f.name,bytes);
 }
 for(const ref of refs(raw.data,true))if(mediaPath.test(ref)&&!files.has(path.basename(ref)))throw Error('Backup is missing referenced media.');
 return {data:{projects:raw.data.projects,messages:raw.data.messages,content:c,analytics:a},files}
}
