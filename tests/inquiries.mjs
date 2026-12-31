// Full Next server + local TLS SMTP fixture + browser, no real external delivery.
import assert from 'node:assert/strict';
import { spawn,execFileSync } from 'node:child_process';
import {once} from 'node:events';
import net from 'node:net';
import tls from 'node:tls';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright';
import {setTimeout as delay} from 'node:timers/promises';
const freePort=async()=>{const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const port=s.address().port;await new Promise(r=>s.close(r));return port};
const root=mkdtempSync(join(tmpdir(),'company-leads-e2e-'));
const key=join(root,'key.pem'),cert=join(root,'cert.pem');
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-keyout',key,'-out',cert,'-days','1','-nodes','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost'],{stdio:'ignore'});
const received=[];
const smtp=tls.createServer({key:readFileSync(key),cert:readFileSync(cert),minVersion:'TLSv1.2'},socket=>{
  socket.setEncoding('utf8');socket.write('220 localhost fixture SMTP\r\n');
  let buf='',data=false,message='',commands=[];
  socket.on('data',chunk=>{
    buf+=chunk;
    while(buf.includes('\r\n')){
      const idx=buf.indexOf('\r\n'),line=buf.slice(0,idx);buf=buf.slice(idx+2);
      if(data){
        if(line==='.') {received.push({message,commands:[...commands]});data=false;socket.write('250 queued fixture\r\n');}
        else message+=line+'\r\n';
        continue;
      }
      commands.push(line);
      if(/^EHLO/i.test(line))socket.write('250-localhost\r\n250 8BITMIME\r\n');
      else if(/^MAIL FROM|^RCPT TO/i.test(line))socket.write('250 OK\r\n');
      else if(line==='DATA'){data=true;message='';socket.write('354 End data with <CRLF>.<CRLF>\r\n');}
      else if(line==='QUIT')socket.end('221 bye\r\n');
      else socket.write('250 OK\r\n');
    }
  });
});
smtp.listen(0);await once(smtp,'listening');const smtpPort=smtp.address().port;
const port=await freePort(),base='http://127.0.0.1:'+port,token=randomBytes(32).toString('hex');
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{
  env:{...process.env,DATA_DIR:root,SITE_URL:base,CMS_ADMIN_TOKEN:token,
    INQUIRY_NOTIFY_ENABLED:'true',SMTP_HOST:'localhost',SMTP_PORT:String(smtpPort),SMTP_SECURE:'true',
    SMTP_USER:'',SMTP_PASS:'',SMTP_FROM:'sender@example.test',INQUIRY_NOTIFY_TO:'owner@example.test',
    NODE_EXTRA_CA_CERTS:cert},stdio:['ignore','pipe','pipe'],
});
let output='';server.stdout.on('data',data=>output+=data);server.stderr.on('data',data=>output+=data);
let browser,db;
try {
  let ready=false;for(let i=0;i<60;i++){try{if((await fetch(base+'/vi')).ok){ready=true;break}}catch{}await delay(200)}
  assert.ok(ready,output);
  db=new DatabaseSync(join(root,'contact.sqlite'));
  db.prepare('INSERT INTO inquiries(name,email,company,message,locale) VALUES(?,?,?,?,?)').run('Legacy Fixture','legacy@example.test','Demo','Old inquiry','en');
  const lead={name:'Hidden Visitor Name',email:'private-visitor@example.test',company:'Hidden Company',message:'Private fixture body never email',lang:'vi'};
  const res=await fetch(base+'/api/contact',{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify(lead)});
  assert.equal(res.status,201);
  for(let i=0;i<60;i++){if(received.length&&db.prepare('SELECT state FROM inquiry_notification WHERE inquiry_id=2').get()?.state==='sent')break;await delay(200);}
  assert.equal(received.length,1,'fixture SMTP should receive exactly one message');
  assert.equal(db.prepare('SELECT state FROM inquiry_notification WHERE inquiry_id=2').get().state,'sent',output);
  assert.equal(db.prepare('SELECT count(*) AS n FROM inquiry_notification').get().n,1,'legacy lead not queued');
  const m=received[0];
  assert.ok(m.commands.some(c=>c==='RCPT TO:<owner@example.test>'));
  assert.match(m.message,/Message-ID: <company-inquiry-2@127\.0\.0\.1>/i);
  let body=m.message.split('\r\n\r\n').slice(1).join('\r\n\r\n');
  if(/content-transfer-encoding: base64/i.test(m.message))body=Buffer.from(body,'base64').toString('utf8');
  else if(/content-transfer-encoding: quoted-printable/i.test(m.message)){
    body=body.replace(/=\r\n/g,'').replace(/=([0-9A-F]{2})/g,(_,x)=>String.fromCharCode(parseInt(x,16)));
  }
  assert.ok(body.includes('/admin/inquiries?lead=2'));
  for(const v of [lead.name,lead.email,lead.company,lead.message]){
    assert.ok(!m.message.includes(v)&&!body.includes(v),'contact PII must not be in notification');
  }
  const unauth=await fetch(base+'/admin/inquiries',{redirect:'manual'});
  assert.equal(unauth.status,307);assert.ok(unauth.headers.get('location').endsWith('/admin'));
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXE,args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(base+'/admin');await page.fill('input[name=token]',token);
  await page.click('button[value=login]');await page.waitForSelector('a.primary');
  await page.goto(base+'/admin/inquiries');await page.getByRole('heading',{name:'Khách hàng tiềm năng'}).waitFor();
  const row=page.locator('[data-inquiry-id="2"]');
  assert.match(await row.innerText(),/Hidden Visitor Name/);
  await row.locator('select[name=status]').selectOption('in_progress');await row.getByRole('button',{name:'Lưu trạng thái'}).click();
  await page.waitForURL('**/admin/inquiries?lead=2&notice=updated');
  assert.equal(db.prepare('SELECT status FROM inquiry_state WHERE inquiry_id=2').get().status,'in_progress');
  await page.goto(base+'/admin/inquiries?q=Legacy&status=new');assert.equal(await page.locator('[data-inquiry-id]').count(),1);
  assert.match(await page.locator('[data-inquiry-id]').innerText(),/Legacy Fixture/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'mobile inbox does not overflow');
  assert.equal(received.length,1,'status update and browsing do not send duplicate notifications');
  console.log('PASS: contact acceptance + atomic outbox, local TLS SMTP delivery, no PII, protected admin, statuses, search, mobile and no duplicate mail');
} finally {
  if(browser)await browser.close();
  db?.close();server.kill('SIGTERM');await Promise.race([once(server,'exit'),delay(2000)]);
  if(server.exitCode===null&&server.signalCode===null)server.kill('SIGKILL');
  await new Promise(r=>smtp.close(r));rmSync(root,{recursive:true,force:true});
}
