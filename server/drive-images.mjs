import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const MAX_BYTES=15*1024*1024;
const ID=/^[A-Za-z0-9_-]{10,200}$/;
export const mediaPath=/^\/media\/[a-f0-9]{64}\.(?:jpg|png|webp|gif|pdf)$/;
export function parseDriveLink(input){
 let u;try{u=new URL(input)}catch{throw Error('Paste a valid Google Drive file share link.')}
 if(u.protocol!=='https:'||u.hostname!=='drive.google.com'||u.username||u.password||u.port)throw Error('Use an HTTPS Google Drive file share link (drive.google.com).');
 const m=u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)(?:\/[^/]*)?\/?$/);
 const id=m?.[1]||((u.pathname==='/open'||u.pathname==='/uc')?u.searchParams.get('id'):null);
 if(!id||!ID.test(id))throw Error('Use an individual Google Drive image file link, not a folder.');
 const resourcekey=u.searchParams.get('resourcekey');
 if(resourcekey&&!/^[A-Za-z0-9_-]{1,250}$/.test(resourcekey))throw Error('Invalid Drive resource key.');
 const target=new URL('https://drive.usercontent.google.com/download');
 target.searchParams.set('id',id);target.searchParams.set('export','download');target.searchParams.set('authuser','0');target.searchParams.set('confirm','t');
 if(resourcekey)target.searchParams.set('resourcekey',resourcekey);
 return target;
}
function allowed(u){return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname==='drive.google.com'||u.hostname==='drive.usercontent.google.com'||u.hostname==='googleusercontent.com'||u.hostname.endsWith('.googleusercontent.com'))}
export function imageFormat(bytes){
 if(bytes.length>=12&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpg';
 if(bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png';
 if(bytes.length>=16&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return 'webp';
 if(bytes.length>=13&&['GIF87a','GIF89a'].includes(bytes.toString('ascii',0,6)))return 'gif';
 throw Error('Drive did not return a supported image. Use a publicly shared JPG, PNG, WebP or GIF, and allow downloads.');
}
export async function importDriveImage(input,dir,fetcher=fetch,kind="image"){
 let url=parseDriveLink(input),response;const signal=AbortSignal.timeout(25000);
 try{
  for(let redirects=0;redirects<=5;redirects++){
   if(!allowed(url))throw Error('Drive redirected to an unsupported location. Check sharing permissions.');
   response=await fetcher(url,{redirect:'manual',signal,headers:{Accept:'image/*,application/octet-stream'}});
   if([301,302,303,307,308].includes(response.status)){
    const next=response.headers.get('location');await response.body?.cancel();if(!next)throw Error('Invalid Drive redirect.');url=new URL(next,url);continue;
   }
   break;
  }
  if(!response?.ok||!response.body)throw Error('Cannot download this Drive image. Set General access to Anyone with the link (Viewer) and allow downloads.');
  const size=Number(response.headers.get('content-length')||0);
  if(size>MAX_BYTES){await response.body.cancel();throw Error('Image exceeds the 15 MB limit.')}
  const chunks=[];let total=0;const reader=response.body.getReader();
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_BYTES){await reader.cancel();throw Error('Image exceeds the 15 MB limit.')}chunks.push(Buffer.from(value));}}finally{reader.releaseLock()}
  const bytes=Buffer.concat(chunks);const ext=kind==='pdf'?(bytes.subarray(0,5).toString()==='%PDF-'?'pdf':(()=>{throw Error('Drive did not return a PDF file. Check sharing and download permissions.')})()):imageFormat(bytes);const hash=crypto.createHash('sha256').update(bytes).digest('hex');
  const name=hash+'.'+ext;await fs.mkdir(dir,{recursive:true});const tmp=path.join(dir,name+'.'+crypto.randomUUID()+'.tmp');await fs.writeFile(tmp,bytes,{mode:0o600});await fs.rename(tmp,path.join(dir,name));
  return '/media/'+name;
 }catch(e){if(e.name==='TimeoutError'||e.name==='AbortError')throw Error('Drive download timed out. Please try again.');if(e instanceof TypeError)throw Error('Unable to reach Google Drive from the website server. Check its internet access.');throw e}
}
