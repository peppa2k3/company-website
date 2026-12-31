import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {ensureLeadSchema,insertLead,listLeads,updateLeadStatus,claimNotification,finishNotification,retryNotification,runNotificationBatch,MAX_ATTEMPTS,LEASE_MS} from '../lib/inquiry-store.ts';
const fixture={name:'Example Visitor',email:'fixture@example.test',company:'Demo 50% Ltd',message:'Fixture content, never sent',locale:'vi'};
function setup(t,dbPath=':memory:'){
  const db=new DatabaseSync(dbPath);
  t.after(()=>db.close());
  db.exec(`CREATE TABLE inquiries(
    id INTEGER PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL,company TEXT NOT NULL,message TEXT NOT NULL,
    locale TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  ensureLeadSchema(db);
  return db;
}
test('legacy inquiries retained, migrations idempotent, new lead and outbox atomic',t=>{
  const db=setup(t);
  db.prepare('INSERT INTO inquiries(name,email,company,message,locale) VALUES(?,?,?,?,?)')
    .run(fixture.name,fixture.email,fixture.company,fixture.message,fixture.locale);
  ensureLeadSchema(db); ensureLeadSchema(db);
  const old=listLeads(db,{});
  assert.equal(old.total,1);assert.equal(old.rows[0].status,'new');
  assert.equal(old.rows[0].notification_state,null);assert.equal(old.rows[0].message,fixture.message);
  const id=insertLead(db,fixture,true,1000);
  assert.equal(id,2);
  assert.equal(listLeads(db,{id}).rows[0].notification_state,'pending');
  db.exec("CREATE TRIGGER refuse_notification BEFORE INSERT ON inquiry_notification BEGIN SELECT RAISE(ABORT,'fixture'); END");
  assert.throws(()=>insertLead(db,fixture,true,2000));
  assert.equal(listLeads(db,{}).total,2);
});
test('authenticated status backend supports optimistic concurrency, filters and paging',t=>{
  const db=setup(t);
  const id=insertLead(db,fixture,false,1000);
  assert.equal(updateLeadStatus(db,id,0,'in_progress',3000),true);
  assert.equal(updateLeadStatus(db,id,0,'resolved',4000),false,'stale revision rejected');
  assert.equal(updateLeadStatus(db,999,0,'archived'),false);
  assert.equal(updateLeadStatus(db,id,1,'resolved',5000),true);
  assert.equal(listLeads(db,{status:'resolved'}).rows[0].revision,2);
  assert.equal(listLeads(db,{status:'in_progress'}).total,0);
  for(let i=0;i<25;i++)insertLead(db,{...fixture,company:'Fixture '+i},false);
  assert.equal(listLeads(db,{q:'50%'}).total,1);
  assert.equal(listLeads(db,{q:'50_'}).total,0);
  assert.equal(listLeads(db,{q:"' OR 1=1 --"}).total,0);
  assert.equal(listLeads(db,{}).rows.length,20);
  assert.equal(listLeads(db,{page:2}).rows.length,6);
  assert.equal(listLeads(db,{page:50}).page,2);
});
test('disabled is not queued automatically; manual retry cannot duplicate a sent job',async t=>{
  const db=setup(t), id=insertLead(db,fixture,false,100);
  assert.equal(claimNotification(db,100),null);
  assert.equal(retryNotification(db,id,100),true);
  assert.equal(retryNotification(db,id,100),false);
  let calls=0;
  assert.equal(await runNotificationBatch(db,async j=>{calls++;assert.equal(j.inquiry_id,id)},4,()=>100),1);
  assert.equal(calls,1);assert.equal(listLeads(db,{id}).rows[0].notification_state,'sent');
  assert.equal(retryNotification(db,id,100),false);
  assert.equal(await runNotificationBatch(db,async()=>{calls++},4,()=>100),0);
  assert.equal(calls,1);
});
test('leases coordinate separate SQLite connections, stale acknowledgments rejected, expired lease recovered',t=>{
  const dir=mkdtempSync(join(tmpdir(),'leads-unit-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'fixture.sqlite');
  const first=setup(t,file),second=new DatabaseSync(file);
  t.after(()=>second.close());
  const id=insertLead(first,fixture,true,100);
  const a=claimNotification(first,100);
  assert.equal(a.inquiry_id,id);assert.equal(claimNotification(second,101),null);
  const b=claimNotification(second,100+LEASE_MS);
  assert.equal(b.inquiry_id,id);assert.notEqual(b.lease_token,a.lease_token);assert.equal(b.attempt,2);
  assert.equal(finishNotification(first,a,true,100+LEASE_MS),false);
  assert.equal(finishNotification(second,b,true,100+LEASE_MS+1),true);
  assert.equal(claimNotification(first,100+2*LEASE_MS),null);
});
test('provider failure backoff, bounded attempts and explicit retry; raw errors never persisted',async t=>{
  const db=setup(t), id=insertLead(db,fixture,true,0);
  let now=0;
  let tries=0;
  const failed=async()=>{tries++;throw new Error('private SMTP secret must not be persisted')};
  for(let i=0;i<MAX_ATTEMPTS;i++){
    await runNotificationBatch(db,failed,4,()=>now);
    if(i<MAX_ATTEMPTS-1) {
      assert.equal(listLeads(db,{id}).rows[0].notification_state,'pending');
      assert.equal(claimNotification(db,now+1),null);
      now+=60_000*2**i;
    }
  }
  const lead=listLeads(db,{id}).rows[0];
  assert.equal(tries,MAX_ATTEMPTS);assert.equal(lead.notification_state,'failed');
  assert.equal(lead.notification_error,'smtp_delivery_failed');
  assert.equal(claimNotification(db,now+10000000),null);
  assert.equal(retryNotification(db,id,now),true);
  const job=claimNotification(db,now);assert.equal(job.attempt,1);
});

test('backup retains all inquiries but disables only copied pending or leased notifications',t=>{
  const dir=mkdtempSync(join(tmpdir(),'leads-backup-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const db=setup(t,join(dir,'contact.sqlite'));
  const sent=insertLead(db,fixture,true,1);
  const job=claimNotification(db,1);finishNotification(db,job,true,2);
  const leased=insertLead(db,fixture,true,3);assert.equal(claimNotification(db,3).inquiry_id,leased);
  const pending=insertLead(db,fixture,true,4);
  const run=spawnSync(process.execPath,[resolve('scripts/backup.mjs')],{
    env:{...process.env,DATA_DIR:dir,BACKUP_DIR:join(dir,'backups')},encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  const copy=new DatabaseSync(JSON.parse(run.stdout).file,{readOnly:true});
  try{
    const state=(source,id)=>source.prepare('SELECT state FROM inquiry_notification WHERE inquiry_id=?').get(id).state;
    assert.equal(state(db,pending),'pending');assert.equal(state(db,leased),'leased');
    assert.equal(state(copy,sent),'sent');assert.equal(state(copy,pending),'disabled');assert.equal(state(copy,leased),'disabled');
    assert.equal(copy.prepare('SELECT count(*) AS n FROM inquiries').get().n,3);
    assert.equal(copy.prepare('SELECT lease_token FROM inquiry_notification WHERE inquiry_id=?').get(leased).lease_token,null);
  }finally{copy.close();}
});
