import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,copyFileSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {seoPolicy} from '../lib/seo-policy.ts';

test('SEO indexing requires approved public HTTPS URL and explicit opt-in',()=>{
 assert.equal(seoPolicy().indexable,false);
 assert.equal(seoPolicy('https://staging.acme-industrial.vn').indexable,false);
 assert.equal(seoPolicy('https://www.acme-industrial.vn','true').indexable,true);
 for(const url of ['http://acme-industrial.vn','https://localhost','https://127.0.0.1','https://[::1]','https://company.example.test','https://sub.example.com','https://company.local']){
  assert.equal(seoPolicy(url,'true').indexable,false,url);
 }
 for(const url of ['https://company.vn/sub','https://user:secret@company.vn','https://company.vn?q=1','file:///root']){
  assert.throws(()=>seoPolicy(url,'true'),/SITE_URL/,url);
 }
});
test('online backup includes uncheckpointed WAL and restores in a fresh data directory',()=>{
 const folder=mkdtempSync(join(tmpdir(),'vina-ops-'));
 const data=join(folder,'data'), backups=join(folder,'backup'), restored=join(folder,'restored');
 mkdirSync(data);mkdirSync(restored);
 const db=new DatabaseSync(join(data,'contact.sqlite'));
 try{
  db.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE inquiries(id INTEGER PRIMARY KEY, name TEXT); INSERT INTO inquiries(name) VALUES ('fixture');");
  // WAL still live; the backup must not be a raw file copy.
  assert.ok(statSync(join(data,'contact.sqlite-wal')).size>0);
  const run=()=>spawnSync(process.execPath,[resolve('scripts/backup.mjs')],{env:{...process.env,DATA_DIR:data,BACKUP_DIR:backups},encoding:'utf8'});
  const first=run();assert.equal(first.status,0,first.stderr);
  const result=JSON.parse(first.stdout);assert.equal(result.inquiries,1);assert.equal(result.integrity,'ok');
  db.exec("INSERT INTO inquiries(name) VALUES ('fixture2')");
  const second=run();assert.equal(second.status,0,second.stderr);
  const another=JSON.parse(second.stdout);assert.notEqual(another.file,result.file);assert.equal(another.inquiries,2);
  copyFileSync(another.file,join(restored,'contact.sqlite'));
  const restoredDb=new DatabaseSync(join(restored,'contact.sqlite'));
  try {assert.deepEqual(restoredDb.prepare('SELECT name FROM inquiries ORDER BY id').all().map(row=>row.name),['fixture','fixture2']);assert.equal(restoredDb.prepare('PRAGMA integrity_check').get().integrity_check,'ok');} finally {restoredDb.close();}
  const missing=spawnSync(process.execPath,[resolve('scripts/backup.mjs')],{env:{...process.env,DATA_DIR:join(folder,'missing'),BACKUP_DIR:backups},encoding:'utf8'});
  assert.equal(missing.status,1);assert.match(missing.stderr,/No contact.sqlite/);
 }finally{db.close();rmSync(folder,{recursive:true,force:true});}
});
