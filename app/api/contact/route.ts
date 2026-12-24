import { NextResponse } from 'next/server';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { isLocale } from '@/lib/content';
export const runtime='nodejs';
let db:DatabaseSync|undefined;
function database(){
 if(!db){const dir=resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR||'./data');mkdirSync(dir,{recursive:true,mode:0o700});
  db=new DatabaseSync(join(dir,'contact.sqlite'));
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS inquiries(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, company TEXT NOT NULL, message TEXT NOT NULL, locale TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);');}
 return db;
}
const reply=(status:number,error?:string)=>NextResponse.json(error?{ok:false,error}:{ok:true},{status,headers:{'Cache-Control':'no-store'}});
const attempts=new Map<string,{count:number,expires:number}>();
function rateLimit(key:string){const now=Date.now();for(const [k,v] of attempts)if(v.expires<=now)attempts.delete(k);
 if(attempts.size>=10000&&!attempts.has(key))return false;
 const entry=attempts.get(key)||{count:0,expires:now+60_000};entry.count++;attempts.set(key,entry);return entry.count<=8;
}
async function boundedJson(request:Request){
 const length=Number(request.headers.get('content-length')||0);if(length>15000)throw Error('too_large');
 if(!request.body)throw Error('bad_json');const reader=request.body.getReader();let n=0;const decoder=new TextDecoder();let content='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>15000){await reader.cancel();throw Error('too_large')}content+=decoder.decode(value,{stream:true});}content+=decoder.decode();}
 finally{reader.releaseLock();}
 return JSON.parse(content);
}
export async function POST(request:Request){
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return reply(415,'json_required');
 const source=request.headers.get('origin');const expected=new URL(process.env.SITE_URL||request.url);
 // Next may report localhost even when the browser uses 127.0.0.1. Permit
 // only equivalent loopback origins in dev; production requires configured origin.
 if(source){
  try{const actual=new URL(source);const loop=(h:string)=>['localhost','127.0.0.1','[::1]'].includes(h);
   const localEquivalent=loop(actual.hostname)&&loop(expected.hostname)&&actual.port===expected.port&&actual.protocol===expected.protocol;
   if(actual.origin!==expected.origin&&!localEquivalent)return reply(403,'origin_denied');
  }catch{return reply(403,'origin_denied');}
 }
 const ip=process.env.TRUST_PROXY_IP==='true'?(request.headers.get('x-real-ip')||'unknown'):'local';
 if(!rateLimit(ip))return reply(429,'rate_limited');
 let b:unknown;try{b=await boundedJson(request)}catch(e){return reply((e as Error).message==='too_large'?413:400,'invalid_body')}
 if(!b||typeof b!=='object'||Array.isArray(b))return reply(400,'invalid_body');
 const body=b as Record<string,unknown>;
 if(typeof body.website==='string'&&body.website.trim())return reply(201);
 const {name,email,company='',message,lang}=body;
 if(typeof name!=='string'||name.trim().length<2||name.length>100||typeof email!=='string'||email.length>180||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||typeof company!=='string'||company.length>150||typeof message!=='string'||message.trim().length<10||message.length>3000||typeof lang!=='string'||!isLocale(lang))return reply(400,'invalid_fields');
 try{database().prepare('INSERT INTO inquiries(name,email,company,message,locale) VALUES(?,?,?,?,?)').run(name.trim(),email.trim(),company.trim(),message.trim(),lang);return reply(201);}
 catch{console.error('Contact storage unavailable');return reply(503,'unavailable')}
}
