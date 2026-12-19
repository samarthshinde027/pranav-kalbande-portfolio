// Test-only fixture: never load in a real server.
import fs from 'node:fs/promises';
const image=await fs.readFile(new URL('../public/images/project-1.webp',import.meta.url));
const pdf=await fs.readFile(new URL("../public/downloads/profile-draft.pdf",import.meta.url));
const realFetch=globalThis.fetch;
globalThis.fetch=async(input,options)=>{
 if(String(input).startsWith('https://drive.usercontent.google.com/download?'))return String(input).includes('demo-pdf')?new Response(pdf,{headers:{'Content-Type':'application/pdf'}}):new Response(image,{headers:{'Content-Type':'image/webp'}});
 return realFetch(input,options);
};
