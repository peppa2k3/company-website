// Real production-server regression tests; no external web access.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtempSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {seoPolicy} from '../lib/seo-policy.ts';

const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('production routes, SEO policy, contact storage, restart and restored backup',async()=>{
 const root=mkdtempSync(join(tmpdir(),'vina-release-')),data=join(root,'data'),backup=join(root,'backup'),restored=join(root,'restored');
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));
 const base='http://127.0.0.1:'+port,policy=seoPolicy(process.env.SITE_URL,process.env.SITE_INDEXABLE);
 let proc;
 const env={...process.env,SITE_URL:base,CMS_ADMIN_TOKEN:'',DATA_DIR:data,BACKUP_DIR:backup,TRUST_PROXY_IP:'true',NEXT_TELEMETRY_DISABLED:'1'};
 async function start(dir){
  proc=spawn(process.execPath,[resolve('node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{env:{...env,DATA_DIR:dir},stdio:'ignore'});
  for(let i=0;i<80;i++){if(proc.exitCode!==null)throw Error('Next exited prematurely');try{if((await fetch(base+'/vi',{signal:AbortSignal.timeout(1000)})).ok)return;}catch{}await wait(200);}
  throw Error('Next failed readiness');
 }
 async function stop(){if(!proc||proc.exitCode!==null||proc.signalCode!==null)return;const ended=once(proc,'exit');proc.kill('SIGTERM');await Promise.race([ended,wait(3000)]);if(proc.exitCode===null&&proc.signalCode===null){proc.kill('SIGKILL');await ended;}}
 function cli(script,dir=data){const r=spawnSync(process.execPath,[resolve('scripts/'+script+'.mjs')],{env:{...env,DATA_DIR:dir},encoding:'utf8'});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);}
 const payload={name:'Release fixture',email:'fixture@example.com',company:'',message:'Only dummy data for release testing',lang:'vi'};
 const send=(body,extra={})=>fetch(base+'/api/contact',{method:'POST',headers:{'Content-Type':'application/json',Origin:base,...extra},body:JSON.stringify(body)});
 try{
  await start(data);
  const admin=await (await fetch(base+'/admin')).text();
  assert.ok(admin.includes('chưa được bật') && !admin.includes('name="token"'));
  const robots=await (await fetch(base+'/robots.txt')).text();
  assert.equal(robots.includes(policy.origin+'/sitemap.xml'),policy.indexable);
  assert.match(robots,/Disallow: \/api\//);
  const xml=await (await fetch(base+'/sitemap.xml')).text(),urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
  assert.equal(urls.length,48);
  for(const url of urls){const u=new URL(url);assert.equal(u.origin,policy.origin);const res=await fetch(base+u.pathname);assert.equal(res.status,200);const html=await res.text();assert.ok(html.includes('rel="canonical" href="'+url+'"'));assert.ok(html.includes(policy.indexable?'index, follow':'noindex, nofollow'));}
  assert.equal((await send(payload,{'Content-Type':'application/jsonp'})).status,415);
  assert.equal((await send(payload,{Origin:'https://untrusted.example.test'})).status,403);
  assert.equal((await send({...payload,email:'bad'})).status,400);
  assert.equal((await send(payload)).status,201);
  assert.equal((await send({...payload,website:'bot'})).status,201);
  assert.equal(cli('inquiries').length,1);
  const native={method:'POST',body:new URLSearchParams(payload)};
  assert.equal((await fetch(base+'/api/contact',native)).status,403);
  assert.equal((await fetch(base+'/api/contact',{...native,headers:{Origin:'https://foreign.example.test'}})).status,403);
  const fixture={...payload,website:'fixture'};
  for(let i=0;i<8;i++) assert.equal((await send(fixture,{'X-Real-IP':'192.0.2.1'})).status,201);
  assert.equal((await send(fixture,{'X-Real-IP':'192.0.2.1'})).status,429);
  assert.equal((await send(fixture,{'X-Real-IP':'192.0.2.2'})).status,201);
  const b=cli('backup');assert.equal(b.integrity,'ok');assert.equal(b.inquiries,1);
  await stop();await start(data);assert.equal(cli('inquiries')[0].email,payload.email);
  await stop();mkdirSync(restored);copyFileSync(b.file,join(restored,'contact.sqlite'));
  await start(restored);assert.equal(cli('inquiries',restored)[0].email,payload.email);
  assert.equal((await send({...payload,name:'After restore'})).status,201);assert.equal(cli('inquiries',restored).length,2);
 }finally{await stop();rmSync(root,{recursive:true,force:true});}
});
