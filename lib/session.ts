import { cookies } from 'next/headers';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { database } from './database';

export const siteURL = new URL(process.env.SITE_URL || 'http://localhost:3000');
const secure = siteURL.protocol === 'https:';
const token = process.env.CMS_ADMIN_TOKEN || '';
export const enabled =
  /^[a-f0-9]{64}$/.test(token) &&
  (secure || ['localhost', '127.0.0.1', '[::1]'].includes(siteURL.hostname));
const cookieName = 'cms_session';
const duration = 8 * 3600;
const sessionHash = (id: string) => createHmac('sha256', token).update(id).digest('hex');

export async function signedIn() {
  if (!enabled) return false;
  const id = (await cookies()).get(cookieName)?.value;
  if (!id || !/^[a-f0-9]{64}$/.test(id)) return false;
  return !!database()
    .prepare('SELECT 1 FROM cms_sessions WHERE hash=? AND expires>?')
    .get(sessionHash(id), Date.now());
}

let failures = 0;
let until = 0;
export async function login(input: string) {
  const now = Date.now();
  if (now >= until) {
    failures = 0;
    until = now + 60000;
  }
  if (!enabled || failures >= 10) return false;
  if (!/^[a-f0-9]{64}$/.test(input) || !timingSafeEqual(Buffer.from(input), Buffer.from(token))) {
    failures++;
    return false;
  }
  failures = 0;
  const db = database();
  db.prepare('DELETE FROM cms_sessions WHERE expires<=?').run(now);
  const id = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO cms_sessions VALUES(?,?)').run(sessionHash(id), now + duration * 1000);
  (await cookies()).set(cookieName, id, {
    path: '/admin',
    httpOnly: true,
    sameSite: 'strict',
    secure,
    maxAge: duration,
  });
  return true;
}

export async function logout() {
  const jar = await cookies();
  const id = jar.get(cookieName)?.value;
  if (id) database().prepare('DELETE FROM cms_sessions WHERE hash=?').run(sessionHash(id));
  jar.set(cookieName, '', {
    path: '/admin',
    maxAge: 0,
    secure,
    httpOnly: true,
    sameSite: 'strict',
  });
}
