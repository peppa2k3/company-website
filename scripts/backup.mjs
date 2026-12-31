// Online SQLite backup: safe with a running app using WAL.
import {DatabaseSync,backup} from 'node:sqlite';
import {mkdirSync,mkdtempSync,existsSync,chmodSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
const source=join(resolve(process.env.DATA_DIR||'./data'),'contact.sqlite');
const root=resolve(process.env.BACKUP_DIR||'./backups');
let folder;
try {
 if(!existsSync(source))throw new Error('No contact.sqlite database exists yet.');
 mkdirSync(root,{recursive:true,mode:0o700});
 folder=mkdtempSync(join(root,'contact-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'));
 const target=join(folder,'contact.sqlite');
 const db=new DatabaseSync(source,{readOnly:true});
 try {await backup(db,target);} finally {db.close();}
 chmodSync(target,0o600);
 const check=new DatabaseSync(target);
 try {
  // Restoring a backup must never reactivate an old administrator session.
  if(check.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='cms_sessions'").get()){
   check.exec('DELETE FROM cms_sessions; PRAGMA wal_checkpoint(TRUNCATE);');
  }
  // A restored snapshot may contain already-delivered jobs. Require the
  // administrator to review/requeue pending or active notifications explicitly.
  if(check.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='inquiry_notification'").get()){
   check.exec("UPDATE inquiry_notification SET state='disabled',lease_token=NULL,lease_until=NULL,last_error='backup_requires_review' WHERE state IN ('pending','leased'); PRAGMA wal_checkpoint(TRUNCATE);");
  }
  const result=check.prepare('PRAGMA integrity_check').all();
  if(result.length!==1||result[0].integrity_check!=='ok')throw new Error('Backup integrity check failed');
  const {total}=check.prepare('SELECT count(*) AS total FROM inquiries').get();
  console.log(JSON.stringify({file:target,inquiries:total,integrity:'ok'}));
 } finally {check.close();}
} catch(err){
 if(folder)rmSync(folder,{recursive:true,force:true});
 console.error('Backup failed: '+err.message);process.exitCode=1;
}
