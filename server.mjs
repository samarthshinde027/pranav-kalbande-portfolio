import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createStore,clean,validateProject,validateMessage} from './server/store.mjs';
import {answer} from './server/assistant.mjs';
import {importDriveImage,mediaPath} from './server/drive-images.mjs';
import {createMediaManager,publicProjects,contentOf,refs,validateBackup} from './server/cms.mjs';
const root=path.dirname(fileURLToPath(import.meta.url)), dev=process.argv.includes('--dev');
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||5173);
const password=process.env.ADMIN_PASSWORD||(dev&&host==='127.0.0.1'?'portfolio-demo':null);
const dataDir=process.env.DATA_DIR||path.join(root,'data');
const mediaDir=path.join(dataDir,'media');
const store=createStore(dataDir);
const cms=createMediaManager(root,mediaDir);
const tokens=new Map(),rate=new Map();
let app=null;
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
function limit(req,key,max,ms=60000){const id=key+':'+req.socket.remoteAddress,now=Date.now();let v=rate.get(id);if(!v||v.until<now)v={n:0,until:now+ms};v.n++;rate.set(id,v);return v.n<=max}
function auth(req){const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('pk_session='))?.split('=')[1];const expiry=tokens.get(token);return expiry>Date.now()?token:null}
async function body(req,max=65536){let n=0,parts=[];for await(const chunk of req){n+=chunk.length;if(n>max)throw Error('Request too large');parts.push(chunk)}return JSON.parse(Buffer.concat(parts).toString('utf8')||'{}')}
const cookie=(token,max)=>'pk_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+max+(process.env.COOKIE_SECURE==='true'?'; Secure':'');
const equal=(a,b)=>{const hash=s=>crypto.createHash('sha256').update(s).digest();return crypto.timingSafeEqual(hash(a),hash(b))};
async function prepareProject(raw,previous){
 const v=validateProject(raw);
 if(v.image.startsWith('https://')){
  const link=v.image;
  if(previous?.imageSource===link&&mediaPath.test(previous.image)&&!raw.refreshImage){
   await fs.access(path.join(mediaDir,path.basename(previous.image)));
   v.image=previous.image;
  }else v.image=await importDriveImage(link,mediaDir);
  v.imageSource=link;
 }else if(mediaPath.test(v.image)){
  await fs.access(path.join(mediaDir,path.basename(v.image))).catch(()=>{throw Error('Saved image missing. Paste the Drive link again.')});
  if(previous?.image===v.image)v.imageSource=previous.imageSource;
 }else await fs.access(path.join(root,'public',v.image)).catch(()=>{throw Error('Image file does not exist in public/images.')});
 return {...v,...await cms.projectMedia(raw,previous)};
}
async function api(req,res,url){
 const p=url.pathname,m=req.method; const mut=['POST','PUT','DELETE'].includes(m);
 if(mut&&req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return json(res,403,{error:'Cross-origin request rejected'});
 if(p==='/api/projects'&&m==='GET')return json(res,200,publicProjects(await store.read()));
 if(p==='/api/content'&&m==='GET')return json(res,200,contentOf(await store.read()));
 if(p==='/api/view'&&m==='POST'){
  if(!limit(req,'view',120))return json(res,429,{error:'Rate limited'});
  const page=clean((await body(req)).page,100),data=await store.read();
  if(page!=='/'&&!publicProjects(data).some(x=>page==='/projects/'+x.id))return json(res,400,{error:'Invalid page'});
  await store.change(d=>{d.analytics??={};const day=new Date().toISOString().slice(0,10);d.analytics[day]??={};d.analytics[day][page]=(d.analytics[day][page]||0)+1;for(const k of Object.keys(d.analytics).sort().slice(0,-366))delete d.analytics[k]});
  return json(res,200,{ok:true})
 }
 if(p==='/api/contact'&&m==='POST'){if(!limit(req,'contact',5,600000))return json(res,429,{error:'Please wait before sending another inquiry.'});const v=validateMessage(await body(req));await store.change(d=>d.messages.unshift({...v,id:crypto.randomUUID(),createdAt:new Date().toISOString(),read:false}));return json(res,201,{ok:true})}
 if(p==='/api/assistant'&&m==='POST'){if(!limit(req,'assistant',30))return json(res,429,{error:'Please try again in a minute.'});const q=clean((await body(req)).question,500);if(!q)return json(res,400,{error:'Enter a question.'});return json(res,200,await (async()=>{const d=await store.read();return answer(q,publicProjects(d),contentOf(d))})())}
 if(p==='/api/admin/login'&&m==='POST'){if(!limit(req,'login',8,900000))return json(res,429,{error:'Too many attempts. Try later.'});if(!password)return json(res,503,{error:'Admin disabled until ADMIN_PASSWORD is configured.'});const provided=clean((await body(req)).password,500);if(!equal(provided,password))return json(res,401,{error:'Incorrect password'});const t=crypto.randomBytes(32).toString('hex');tokens.set(t,Date.now()+28800000);res.setHeader('Set-Cookie',cookie(t,28800));return json(res,200,{ok:true})}
 if(p.startsWith('/api/admin/')){
  const t=auth(req);if(!t)return json(res,401,{error:'Sign in required'});
  if(p==='/api/admin/session'&&m==='GET')return json(res,200,{ok:true});
  if(p==='/api/admin/logout'&&m==='POST'){tokens.delete(t);res.setHeader('Set-Cookie',cookie('',0));return json(res,200,{ok:true})}
  if(p==='/api/admin/projects'&&m==='GET')return json(res,200,(await store.read()).projects);
  if(p==='/api/admin/content'&&m==='PUT'){const raw=await body(req);const c=await cms.saveContent(raw,contentOf(await store.read()));await store.change(d=>{d.content=c});return json(res,200,c)}
  if(p==='/api/admin/analytics'&&m==='GET'){const d=await store.read();return json(res,200,{days:d.analytics||{},inquiries:d.messages.length,projects:d.projects.map(p=>({id:p.id,title:p.title,status:p.status||'published'}))})}
  if(p==='/api/admin/backup'&&m==='GET'){
   const d=await store.read(),media=[];let total=0;
   for(const ref of refs(d,true))if(mediaPath.test(ref)){const name=path.basename(ref),bytes=await fs.readFile(path.join(mediaDir,name));total+=bytes.length;if(total>75*1024*1024)throw Error('Backup exceeds 75 MB media limit. Back up DATA_DIR manually.');media.push({name,data:bytes.toString('base64')})}
   res.setHeader('Content-Disposition','attachment; filename="portfolio-backup.json"');return json(res,200,{format:'pk-portfolio-4',createdAt:new Date().toISOString(),data:d,media})
  }
  if(p==='/api/admin/restore'&&m==='POST'){
   const {data,files}=validateBackup(await body(req,110*1024*1024));
   // Verify local assets before altering the live state. Content-addressed files can be staged without changing the active database.
   for(const ref of refs(data,true))if(!mediaPath.test(ref))await cms.check(ref);
   await fs.mkdir(mediaDir,{recursive:true});for(const [name,bytes] of files){const tmp=path.join(mediaDir,name+'.'+crypto.randomUUID()+'.tmp');await fs.writeFile(tmp,bytes,{mode:0o600});await fs.rename(tmp,path.join(mediaDir,name))}
   await store.change(d=>{for(const k of Object.keys(d))delete d[k];Object.assign(d,data)});return json(res,200,{ok:true})
  }
  if(p==='/api/admin/messages'&&m==='GET')return json(res,200,(await store.read()).messages);
  if(p==='/api/admin/projects'&&m==='POST'){const raw=await body(req);const initial=validateProject(raw);if((await store.read()).projects.some(p=>p.id===initial.id))throw Error('Slug already exists');const v=await prepareProject(raw);await store.change(d=>{if(d.projects.some(p=>p.id===v.id))throw Error('Slug already exists');d.projects.push(v)});return json(res,201,v)}
  const project=p.match(/^\/api\/admin\/projects\/([a-z0-9-]+)$/);
  if(project&&m==='PUT'){const raw=await body(req);if(raw.id!==project[1])throw Error('Slug cannot change while editing');const previous=(await store.read()).projects.find(p=>p.id===project[1]);if(!previous)throw Error('Project not found');const v=await prepareProject(raw,previous);await store.change(d=>{const i=d.projects.findIndex(p=>p.id===v.id);if(i<0)throw Error('Project not found');d.projects[i]=v});return json(res,200,v)}
  if(project&&m==='DELETE'){await store.change(d=>{d.projects=d.projects.filter(p=>p.id!==project[1])});return json(res,200,{ok:true})}
 }
 return json(res,404,{error:'Not found'});
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.pdf':'application/pdf','.svg':'image/svg+xml','.txt':'text/plain','.xml':'application/xml','.woff2':'font/woff2'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function serve(req,res,url){
 if(url.pathname.startsWith('/media/')){
  if(!mediaPath.test(url.pathname))return json(res,404,{error:'Image not found'});
  const name=path.basename(url.pathname);
  // Only images referenced by a currently published project are publicly accessible.
  if(!refs(await store.read(),!!auth(req)).has(url.pathname))return json(res,404,{error:'Image not found'});
  try{const bytes=await fs.readFile(path.join(mediaDir,name));const ext=path.extname(name);res.writeHead(200,{'Content-Type':ext==='.pdf'?'application/pdf':ext==='.jpg'?'image/jpeg':'image/'+ext.slice(1),'Cache-Control':'private,no-store',...(ext==='.pdf'?{'Content-Disposition':'inline'}:{})});return res.end(req.method==='HEAD'?undefined:bytes)}catch{return json(res,404,{error:'Image not found'})}
 }

 if(url.pathname==='/robots.txt'){res.setHeader('Content-Type','text/plain');return res.end('User-agent: *\nDisallow: /admin\nDisallow: /api/\n'+(process.env.SITE_URL?'Sitemap: '+process.env.SITE_URL.replace(/\/$/,'')+'/sitemap.xml\n':''))}
 if(url.pathname==='/sitemap.xml'){const base=process.env.SITE_URL?.replace(/\/$/,'');if(!base)return json(res,404,{error:'Configure SITE_URL'});const ps=publicProjects(await store.read());res.setHeader('Content-Type','application/xml');return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...ps.map(p=>'/projects/'+p.id)].map(p=>'<url><loc>'+esc(base+p)+'</loc></url>').join('')+'</urlset>')}
 if(app)return app.middlewares(req,res);
 const dist=path.join(root,'dist');let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(dist+path.sep)&&file!==dist)return json(res,403,{error:'Forbidden'});
 let content;try{if((await fs.stat(file)).isFile())content=await fs.readFile(file)}catch{}
 if(!content){
  if(!['/','/admin'].includes(url.pathname)&&!/^\/projects\/[a-z0-9-]+\/?$/.test(url.pathname))return json(res,404,{error:'Not found'});
  file=path.join(dist,'index.html');let html=await fs.readFile(file,'utf8');
  if(url.pathname.startsWith('/projects/')){const project=publicProjects(await store.read()).find(p=>p.id===url.pathname.split('/')[2]);if(project){html=html.replace(/<title>.*?<\/title>/, '<title>'+esc(project.title)+' | Pranav Kalbande</title>').replace(/<meta name="description" content="[^"]*"\s*\/?>(\s*)/, '<meta name="description" content="'+esc(project.description)+'">');}else res.statusCode=404;}
  if(url.pathname==='/admin')html=html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>');
  if(process.env.SITE_URL&&url.pathname!='/admin')html=html.replace('</head>','<link rel="canonical" href="'+esc(process.env.SITE_URL.replace(/\/$/,'')+url.pathname)+'"></head>');
  content=Buffer.from(html);
 }
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.setHeader('Cache-Control',file.includes('/assets/')?'public,max-age=31536000,immutable':'no-cache');res.end(content);
}
const server=http.createServer(async(req,res)=>{try{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');
 const url=new URL(req.url,'http://localhost');
 if(url.pathname.startsWith('/api/'))await api(req,res,url);else await serve(req,res,url)
 }catch(e){if(!res.headersSent)json(res,400,{error:e.message||'Request failed'});else res.end()}});
if(dev)app=await (await import('vite')).createServer({server:{middlewareMode:true,hmr:{server}},appType:'spa'});
server.on('error',async e=>{if(e.code==='EADDRINUSE'){console.error('Port '+port+' is already in use. Stop the previous server or run PORT='+ (port+1)+' npm run dev.');await app?.close();process.exit(1)}throw e});
server.listen(port,host,()=>{console.log('Portfolio 4.0: http://'+host+':'+port);if(dev&&password==='portfolio-demo')console.log('Local demo admin password: portfolio-demo (set ADMIN_PASSWORD before deploying)')});
