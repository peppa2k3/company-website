import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { ensureLeadSchema } from './inquiry-store';
let db: DatabaseSync | undefined;

export function database() {
  if (db) return db;
  const dir = resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || './data');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const connection = new DatabaseSync(join(dir, 'contact.sqlite'));
  try {
    connection.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS inquiries(
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
        company TEXT NOT NULL, message TEXT NOT NULL, locale TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS cms_entries(
        kind TEXT NOT NULL, slug TEXT NOT NULL, draft TEXT NOT NULL, live TEXT,
        revision INTEGER NOT NULL, modified INTEGER NOT NULL,
        PRIMARY KEY(kind,slug)
      );
      CREATE TABLE IF NOT EXISTS cms_media(id TEXT PRIMARY KEY, image BLOB NOT NULL);
      CREATE TABLE IF NOT EXISTS cms_sessions(hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);`);
    ensureLeadSchema(connection);
    db = connection;
    return connection;
  } catch (error) {
    connection.close();
    throw error;
  }
}
