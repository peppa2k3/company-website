// End-to-end against the real Next production server. No remote network calls.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import net from 'node:net';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright';
import {seoPolicy} from '../lib/seo-policy.ts';

const s=net.createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const port=s.address().port;await new Promise(r=>s.close(r));
const base='http://127.0.0.1:'+port,canonical=new URL(process.env.SITE_URL||'http://localhost:3000').origin;
const dir=mkdtempSync(join(tmpdir(),'industrial-web-test-'));
// The prebuilt HTML retains the canonical build domain. The API's runtime allowed
// origin is set to the isolated test server so the browser form is same-origin.
const env={...process.env,SITE_URL:base,TRUST_PROXY_IP:'false',DATA_DIR:dir,NEXT_TELEMETRY_DISABLED:'1'};
const processServer=spawn(process.execPath,[resolve('node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{env,stdio:['ignore','pipe','pipe']});
let logs='';processServer.stdout.on('data',x=>logs+=x);processServer.stderr.on('data',x=>logs+=x);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let browser;
try{
 let ready=false;
 for(let i=0;i<60;i++){try{if((await fetch(base+'/vi',{signal:AbortSignal.timeout(2000)})).status===200){ready=true;break}}catch{}await delay(250)}
 assert.ok(ready,'Server did not start: '+logs);
 const root=await fetch(base+'/',{redirect:'manual'});assert.equal(root.status,307);assert.equal(new URL(root.headers.get('location'),base).pathname,'/vi');
 const sitemap=await (await fetch(base+'/sitemap.xml')).text(), locs=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
 assert.equal(locs.length,48);assert.ok(sitemap.includes('hreflang="vi-VN"')&&sitemap.includes('hreflang="en"')&&sitemap.includes('hreflang="zh-CN"')&&sitemap.includes('hreflang="x-default"'));
 for(const loc of locs){
   assert.equal(new URL(loc).origin,canonical);
   const path=new URL(loc).pathname,res=await fetch(base+path);assert.equal(res.status,200,path);
   const html=await res.text(),lang=path.startsWith('/vi')?'vi-VN':path.startsWith('/en')?'en':'zh-CN';
   assert.ok(html.includes('<html lang="'+lang+'"'),path+' lang');
   assert.ok(html.includes('<h1'),path+' h1');
   assert.ok(html.includes('name="description"'),path+' description');
   assert.ok(html.includes('rel="canonical" href="'+loc+'"'),path+' canonical');
   assert.ok(html.includes('property="og:title"'),path+' OG');
 }
 for(const [lang,title] of [['vi','Không tìm thấy trang'],['en','Page not found'],['zh','找不到页面']]){
   const missing=await fetch(base+'/'+lang+'/missing');
   assert.equal(missing.status,404);
   const html=await missing.text();
   assert.ok(html.includes(title) && html.includes('href="/'+lang+'"'),lang+' 404 navigation');
 }
 assert.equal((await fetch(base+'/vi/san-pham/missing')).status,404);
 const robots=await (await fetch(base+'/robots.txt')).text();
 const indexable=seoPolicy(process.env.SITE_URL,process.env.SITE_INDEXABLE).indexable;
 assert.equal(robots.includes(canonical+'/sitemap.xml'),indexable);
 assert.ok(robots.includes('Disallow: /api/'));
 const home=await (await fetch(base+'/vi')).text();
 assert.ok(home.includes(indexable?'index, follow':'noindex, nofollow'));
 console.log('PASS: root redirect, 48 localized SSR URLs, canonical, hreflang, OG, HTML lang, sitemap, robots and 404');
 const opts={headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--disable-gpu']}:{})};
 browser=await chromium.launch(opts);
 const desktop=await browser.newPage({viewport:{width:1440,height:960}});
 const errors=[];desktop.on('pageerror',e=>errors.push(String(e)));
 await desktop.goto(base+'/vi',{waitUntil:'networkidle'});
 assert.match(await desktop.locator('h1').innerText(),/Nâng tầm chất lượng/);
 assert.equal(await desktop.locator('h1').count(),1);
 assert.ok(await desktop.locator('.hero img').evaluate(img=>img.complete&&img.naturalWidth>0));
 assert.equal(await desktop.locator('.product-card').count(),4);
 if(process.env.SCREENSHOT_DIR){mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});await desktop.screenshot({path:join(process.env.SCREENSHOT_DIR,'industrial-home.png'),fullPage:true});}
 await desktop.locator('.product-card').first().getByRole('link',{name:'Sợi polyester POY',exact:true}).last().click();
 await desktop.waitForURL('**/vi/san-pham/poy');
 assert.match(await desktop.locator('h1').innerText(),/POY/);
 assert.ok(await desktop.locator('script[type="application/ld+json"]').allTextContents().then(list=>list.some(x=>JSON.parse(x)['@type']==='Product')));
 if(process.env.SCREENSHOT_DIR)await desktop.screenshot({path:join(process.env.SCREENSHOT_DIR,'industrial-product.png'),fullPage:true});
 await desktop.getByRole('link',{name:'EN',exact:true}).click();await desktop.waitForURL('**/en/products/poy');
 assert.equal(await desktop.locator('html').getAttribute('lang'),'en');
 assert.equal(await desktop.locator('h1').innerText(),'Polyester POY');
 await desktop.getByRole('link',{name:'中文',exact:true}).click();await desktop.waitForURL('**/zh/products/poy');
 assert.equal(await desktop.locator('html').getAttribute('lang'),'zh-CN');
 assert.match(await desktop.locator('h1').innerText(),/POY/);
 console.log('PASS: desktop, brand images, product links, product JSON-LD, language switch on same detail');
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 mobile.on('pageerror',e=>errors.push(String(e)));
 await mobile.goto(base+'/vi',{waitUntil:'networkidle'});
 for(const w of [320,390,768]){await mobile.setViewportSize({width:w,height:844});assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'overflow '+w);}
 await mobile.setViewportSize({width:390,height:844});
 if(process.env.SCREENSHOT_DIR)await mobile.screenshot({path:join(process.env.SCREENSHOT_DIR,'industrial-mobile.png'),fullPage:true});
 await mobile.locator('.mobile-nav summary').click();await mobile.locator('.mobile-nav nav').getByRole('link',{name:'Liên hệ',exact:true}).click();await mobile.waitForURL('**/vi/lien-he');
 await mobile.locator('input[name=name]').fill('Kiểm thử');
 await mobile.locator('input[name=email]').fill('fixture@example.com');
 await mobile.locator('input[name=company]').fill('Doanh nghiệp mẫu');
 await mobile.locator('textarea[name=message]').fill('Đây là yêu cầu thử nghiệm không gửi email.');
 await mobile.getByRole('button',{name:'Gửi yêu cầu'}).click();await mobile.getByText('Đã lưu yêu cầu. Cảm ơn bạn!').waitFor();
 await mobile.locator('input[name=name]').fill('Next enquiry');
 assert.equal(await mobile.locator('.notice').count(),0);
 await mobile.locator('.mobile-nav summary').click();
 await mobile.locator('.mobile-nav nav a[aria-current]').click();
 assert.equal(await mobile.locator('.mobile-nav').getAttribute('open'),null);
 assert.deepEqual(errors,[]);
 const sql=new DatabaseSync(join(dir,'contact.sqlite'),{readOnly:true});
 assert.equal(sql.prepare('select count(*) as total from inquiries').get().total,1);
 assert.equal(sql.prepare('select email from inquiries').get().email,'fixture@example.com');
 const native=await browser.newPage({javaScriptEnabled:false});
 await native.goto(base+'/zh/contact');
 await native.fill('[name=name]','Native test');
 await native.fill('[name=email]','native@example.com');
 await native.fill('[name=message]','测试'.repeat(1500));
 const [result]=await Promise.all([
   native.waitForResponse(r=>r.url()===base+'/api/contact' && r.request().method()==='POST'),
   native.click('button[type=submit]')
 ]);
 assert.equal(result.status(),201);
 assert.equal(native.url(),base+'/api/contact');
 assert.match(await native.innerText('body'),/咨询已保存/);
 assert.deepEqual({...sql.prepare('select locale,length(message) as n from inquiries where email=?').get('native@example.com')},{locale:'zh',n:3000});
 await native.close();
 const send=async (body,extra={})=>fetch(base+'/api/contact',{method:'POST',headers:{'Content-Type':'application/json',...extra},body:JSON.stringify(body)});
 const valid={name:'Test user',email:'fixture@example.com',company:'',message:'Placeholder test message',lang:'vi'};
 assert.equal((await send({...valid,email:'bad'})).status,400);
 assert.equal((await send(valid,{'Content-Type':'application/jsonp'})).status,415);
 assert.equal((await send(valid,{Origin:'https://foreign.example.test'})).status,403);
 assert.equal((await send({...valid,website:'automated-form'})).status,201);
 assert.equal((await send({...valid,message:'a'.repeat(16000)})).status,413);
 assert.equal((await fetch(base+'/api/contact')).status,405);
 assert.equal(sql.prepare('select count(*) as total from inquiries').get().total,2);
 // Five submissions above count toward the shared 60-request window.
 for(let i=5;i<60;i++) assert.equal((await send({...valid,website:'bot'})).status,201);
 const limited=await send(valid);
 assert.equal(limited.status,429);
 assert.equal(limited.headers.get('retry-after'),'60');
 await mobile.fill('[name=email]','limit@example.com');
 await mobile.fill('[name=message]','Test rate limiting');
 await mobile.click('button[type=submit]');
 await mobile.getByText(/Đã đạt giới hạn gửi/).waitFor();
 assert.equal(await mobile.inputValue('[name=message]'),'Test rate limiting');
 assert.deepEqual(errors,[]);
 assert.equal(sql.prepare('select count(*) as total from inquiries').get().total,2);sql.close();
 console.log('PASS: mobile 320/390/768, menu, contact UI, SQLite persistence, input validation, CSRF origin, honeypot, size limit and rate limit');
 console.log('RESULT: 3 end-to-end groups passed, 48 public routes verified, zero JavaScript page errors');
}catch(e){console.error(e);console.error(logs.slice(-3000));process.exitCode=1}
finally{if(browser)await browser.close();processServer.kill('SIGTERM');await Promise.race([once(processServer,'exit'),delay(3000)]);if(processServer.exitCode===null&&processServer.signalCode===null)processServer.kill('SIGKILL');rmSync(dir,{recursive:true,force:true})}
