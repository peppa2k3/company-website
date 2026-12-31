// Additive lead state and durable notification outbox; original inquiries remain unchanged.
import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export const leadStatuses = ['new', 'in_progress', 'resolved', 'archived'] as const;
export type LeadStatus = typeof leadStatuses[number];
export type NotificationState = 'pending' | 'leased' | 'sent' | 'failed' | 'disabled';
export const MAX_ATTEMPTS = 5;
export const LEASE_MS = 5 * 60_000;
const PAGE_SIZE = 20;

export type Lead = {
  id: number;
  name: string;
  email: string;
  company: string;
  message: string;
  locale: string;
  created_at: string;
  status: LeadStatus;
  revision: number;
  updated_at: number;
  notification_state: NotificationState | null;
  notification_attempts: number | null;
  notification_error: string | null;
};
type NewLead = Pick<Lead, 'name' | 'email' | 'company' | 'message' | 'locale'>;
export type NotificationJob = { inquiry_id: number; attempt: number; lease_token: string };

export function ensureLeadSchema(db: DatabaseSync) {
  // IF NOT EXISTS is safe across multiple connection/process starts.
  db.exec(`
    CREATE TABLE IF NOT EXISTS inquiry_state(
      inquiry_id INTEGER PRIMARY KEY REFERENCES inquiries(id),
      status TEXT NOT NULL CHECK (status IN ('new','in_progress','resolved','archived')),
      revision INTEGER NOT NULL CHECK (revision>=0),
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS inquiry_notification(
      inquiry_id INTEGER PRIMARY KEY REFERENCES inquiries(id),
      state TEXT NOT NULL CHECK (state IN ('pending','leased','sent','failed','disabled')),
      attempt INTEGER NOT NULL DEFAULT 0 CHECK (attempt>=0),
      due_at INTEGER NOT NULL,
      lease_token TEXT,
      lease_until INTEGER,
      last_error TEXT,
      sent_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS inquiry_notification_due
      ON inquiry_notification(state,due_at,lease_until);
    CREATE INDEX IF NOT EXISTS inquiry_state_status
      ON inquiry_state(status,inquiry_id);
  `);
}

function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = fn();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function insertLead(db: DatabaseSync, lead: NewLead, notify: boolean, now = Date.now()) {
  return transaction(db, () => {
    const inserted = db.prepare(
      'INSERT INTO inquiries(name,email,company,message,locale) VALUES(?,?,?,?,?)',
    ).run(lead.name, lead.email, lead.company, lead.message, lead.locale);
    const id = Number(inserted.lastInsertRowid);
    // Outbox insertion is atomic with acceptance; a provider outage does not lose a lead.
    // Disabled configuration is deliberately not auto-replayed when later enabled.
    db.prepare('INSERT INTO inquiry_notification(inquiry_id,state,due_at) VALUES(?,?,?)')
      .run(id, notify ? 'pending' : 'disabled', now);
    return id;
  });
}

export function isLeadStatus(value: string): value is LeadStatus {
  return (leadStatuses as readonly string[]).includes(value);
}
function escapeLike(value: string) {
  // Literal wildcard characters: searching "50%" should not match the whole inbox.
  return value.replace(/[\\%_]/g, '\\$&');
}
export function listLeads(db: DatabaseSync, input: { q?: string; status?: string; page?: number; id?: number }) {
  const q = (input.q || '').trim().slice(0, 100);
  const status = input.status && isLeadStatus(input.status) ? input.status : '';
  const page = Number.isSafeInteger(input.page) ? Math.max(1, Math.min(input.page!, 1_000_000)) : 1;
  const id = Number.isSafeInteger(input.id) && input.id!>0 ? input.id : undefined;
  const filters: string[] = [];
  const values: (string | number)[] = [];
  if (id) { filters.push('i.id=?'); values.push(id); }
  if (status) { filters.push("COALESCE(s.status,'new')=?"); values.push(status); }
  if (q) {
    filters.push(`(i.name LIKE ? ESCAPE '\\' OR i.email LIKE ? ESCAPE '\\' OR i.company LIKE ? ESCAPE '\\' OR CAST(i.id AS TEXT)=?)`);
    const pattern = '%' + escapeLike(q) + '%';
    values.push(pattern, pattern, pattern, q);
  }
  const where = filters.length ? ' WHERE ' + filters.join(' AND ') : '';
  const tables = ' FROM inquiries i LEFT JOIN inquiry_state s ON s.inquiry_id=i.id';
  const total = Number(db.prepare('SELECT count(*) AS n' + tables + where).get(...values)?.n ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page,pages);
  const rows = db.prepare(`
    SELECT i.id,i.name,i.email,i.company,i.message,i.locale,i.created_at,
      COALESCE(s.status,'new') AS status, COALESCE(s.revision,0) AS revision,
      COALESCE(s.updated_at,0) AS updated_at, o.state AS notification_state,
      o.attempt AS notification_attempts,o.last_error AS notification_error
    ${tables} LEFT JOIN inquiry_notification o ON o.inquiry_id=i.id
    ${where} ORDER BY i.id DESC LIMIT ? OFFSET ?
  `).all(...values,PAGE_SIZE,(current-1)*PAGE_SIZE) as unknown as Lead[];
  const counts = Object.fromEntries(leadStatuses.map(s=>[s,0])) as Record<LeadStatus,number>;
  for (const row of db.prepare("SELECT COALESCE(s.status,'new') AS status,count(*) AS n"+tables+" GROUP BY COALESCE(s.status,'new')").all()) {
    if (typeof row.status === 'string' && isLeadStatus(row.status)) counts[row.status]=Number(row.n);
  }
  return {rows,total,page:current,pages,counts};
}

export function updateLeadStatus(db: DatabaseSync, id: number, expectedRevision: number, status: LeadStatus, now = Date.now()) {
  if (!Number.isSafeInteger(id) || id<=0 || !Number.isSafeInteger(expectedRevision) ||
      expectedRevision<0 || !isLeadStatus(status)) return false;
  return transaction(db, () => {
    if (!db.prepare('SELECT 1 FROM inquiries WHERE id=?').get(id)) return false;
    const existing = db.prepare('SELECT status,revision FROM inquiry_state WHERE inquiry_id=?').get(id);
    if (Number(existing?.revision ?? 0) !== expectedRevision) return false;
    if ((existing?.status ?? 'new') === status) return true;
    db.prepare(`INSERT INTO inquiry_state(inquiry_id,status,revision,updated_at) VALUES(?,?,?,?)
      ON CONFLICT(inquiry_id) DO UPDATE SET status=excluded.status,revision=excluded.revision,updated_at=excluded.updated_at`)
      .run(id,status,expectedRevision+1,now);
    return true;
  });
}

// Leases make a claim atomic across workers and restarts. SMTP is inherently
// at-least-once if a process dies after provider acceptance and before SQLite commit.
export function claimNotification(db: DatabaseSync, now = Date.now()): NotificationJob | null {
  return transaction(db, () => {
    db.prepare(`UPDATE inquiry_notification SET state='failed',lease_token=NULL,lease_until=NULL,last_error='delivery_uncertain'
      WHERE state='leased' AND lease_until<=? AND attempt>=?`).run(now,MAX_ATTEMPTS);
    const next = db.prepare(`SELECT inquiry_id,attempt FROM inquiry_notification
      WHERE attempt<? AND ((state='pending' AND due_at<=?) OR (state='leased' AND lease_until<=?))
      ORDER BY due_at,inquiry_id LIMIT 1`).get(MAX_ATTEMPTS,now,now);
    if (!next) return null;
    const token = randomUUID();
    const id = Number(next.inquiry_id);
    const attempt = Number(next.attempt)+1;
    db.prepare(`UPDATE inquiry_notification SET state='leased',attempt=?,lease_token=?,lease_until=? WHERE inquiry_id=?`)
      .run(attempt,token,now+LEASE_MS,id);
    return {inquiry_id:id,attempt,lease_token:token};
  });
}
export function finishNotification(db: DatabaseSync, job: NotificationJob, ok: boolean, now = Date.now()) {
  const state: NotificationState = ok ? 'sent' : job.attempt>=MAX_ATTEMPTS ? 'failed' : 'pending';
  const delay = Math.min(60*60_000,60_000*2**(job.attempt-1));
  return db.prepare(`UPDATE inquiry_notification
    SET state=?, due_at=?,lease_token=NULL,lease_until=NULL,last_error=?,sent_at=?
    WHERE inquiry_id=? AND state='leased' AND lease_token=?`).run(
      state,now+(ok?0:delay),ok?null:'smtp_delivery_failed',ok?now:null,
      job.inquiry_id,job.lease_token,
    ).changes===1;
}
export function retryNotification(db: DatabaseSync,id:number,now=Date.now()) {
  if (!Number.isSafeInteger(id)||id<=0) return false;
  return db.prepare(`UPDATE inquiry_notification
    SET state='pending',attempt=0,due_at=?,lease_token=NULL,lease_until=NULL,last_error=NULL
    WHERE inquiry_id=? AND state IN ('failed','disabled')`).run(now,id).changes===1;
}

// Injecting the delivery function provides deterministic tests without real email.
export async function runNotificationBatch(db: DatabaseSync, send:(job:NotificationJob)=>Promise<void>, limit=4, now=Date.now) {
  let attempted=0;
  for(;attempted<Math.min(10,Math.max(0,limit));attempted++) {
    const job=claimNotification(db,now()); if(!job) break;
    let ok=false;
    try { await send(job); ok=true; } catch { /* never persist SMTP exception/credentials/address */ }
    finishNotification(db,job,ok,now());
  }
  return attempted;
}
