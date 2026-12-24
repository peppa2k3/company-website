import {NextResponse} from 'next/server';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {isIP} from 'node:net';
import {isLocale, pathFor, text, tr, type Locale} from '@/lib/content';

export const runtime = 'nodejs';
let db: DatabaseSync | undefined;

function database() {
  if (db) return db;
  const dir = resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || './data');
  mkdirSync(dir, {recursive:true, mode:0o700});
  const connection = new DatabaseSync(join(dir,'contact.sqlite'));
  try {
    connection.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS inquiries(
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
        company TEXT NOT NULL, message TEXT NOT NULL, locale TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`);
    db = connection;
    return connection;
  } catch (error) {
    connection.close();
    throw error;
  }
}

const attempts = new Map<string,{count:number,expires:number}>();
function rateLimit(request: Request) {
  const now = Date.now();
  const ip = process.env.TRUST_PROXY_IP === 'true' ? request.headers.get('x-real-ip')?.trim() : undefined;
  const key = ip && isIP(ip) ? ip : 'shared';
  // Keep a separate, higher ceiling when the server cannot identify visitors.
  const limit = key === 'shared' ? 60 : 8;
  for (const [k,v] of attempts) if (v.expires <= now) attempts.delete(k);
  if (attempts.size >= 10000 && !attempts.has(key)) return false;
  const entry = attempts.get(key) || {count:0,expires:now+60_000};
  entry.count++;
  attempts.set(key,entry);
  return entry.count <= limit;
}

async function boundedBody(request:Request, native:boolean) {
  // A URL-encoded character may require three times its UTF-8 byte count.
  const max = native ? 45000 : 15000;
  if (Number(request.headers.get('content-length')) > max) throw Error('too_large');
  if (!request.body) throw Error('bad_body');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let n = 0, content = '';
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      n += value.byteLength;
      if (n > max) {
        await reader.cancel();
        throw Error('too_large');
      }
      content += decoder.decode(value,{stream:true});
    }
    content += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  return native ? Object.fromEntries(new URLSearchParams(content)) : JSON.parse(content);
}

function validOrigin(request:Request, native:boolean) {
  const source = request.headers.get('origin');
  if (!source) return !native;
  try {
    const expected = new URL(process.env.SITE_URL || request.url);
    const actual = new URL(source);
    const loop = (h:string) => ['localhost','127.0.0.1','[::1]'].includes(h);
    return actual.origin === expected.origin ||
      (loop(actual.hostname) && loop(expected.hostname) &&
       actual.port === expected.port && actual.protocol === expected.protocol);
  } catch {
    return false;
  }
}

export async function POST(request:Request) {
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const native = type === 'application/x-www-form-urlencoded';
  let locale:Locale = 'vi';
  function reply(status:number,error?:string) {
    const headers = new Headers({'Cache-Control':'no-store'});
    if (status === 429) headers.set('Retry-After','60');
    if (!native) return NextResponse.json(error ? {ok:false,error} : {ok:true}, {status,headers});
    // Render only trusted translations and paths, never submitted field values.
    const message = status === 201 ? text.formSuccess : status === 400 ? text.formInvalid :
      status === 429 ? text.formLimited : status === 503 ? text.formUnavailable : text.formError;
    headers.set('Content-Type','text/html; charset=utf-8');
    return new Response(`<!doctype html><html lang="${locale}"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${tr(text.formTitle,locale)}</title>
      <main style="font:1.2rem system-ui;max-width:36rem;margin:10vh auto;padding:1rem">
      <h1>${tr(text.formTitle,locale)}</h1><p>${tr(message,locale)}</p>
      <a href="${pathFor(locale,'contact')}">${tr(text.contact,locale)}</a></main></html>`,{status,headers});
  }
  if (!native && type !== 'application/json') return reply(415,'json_required');
  if (!validOrigin(request,native)) return reply(403,'origin_denied');
  const allowed = rateLimit(request);
  if (!allowed && !native) return reply(429,'rate_limited');
  let body:unknown;
  try {
    body = await boundedBody(request,native);
  } catch (error) {
    return reply((error as Error).message === 'too_large' ? 413 : 400,'invalid_body');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400,'invalid_body');
  const {website,name,email,company='',message,lang} = body as Record<string,unknown>;
  if (typeof lang === 'string' && isLocale(lang)) locale = lang;
  if (!allowed) return reply(429,'rate_limited');
  if (typeof website === 'string' && website.trim()) return reply(201);
  const normalized = typeof message === 'string' ? message.replace(/\r\n?/g,'\n') : '';
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 100 ||
      typeof email !== 'string' || email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof company !== 'string' || company.length > 150 ||
      normalized.trim().length < 10 || normalized.length > 3000 ||
      typeof lang !== 'string' || !isLocale(lang)) return reply(400,'invalid_fields');
  try {
    database().prepare('INSERT INTO inquiries(name,email,company,message,locale) VALUES(?,?,?,?,?)')
      .run(name.trim(),email.trim(),company.trim(),normalized.trim(),lang);
    return reply(201);
  } catch {
    console.error('Contact storage unavailable');
    return reply(503,'unavailable');
  }
}
