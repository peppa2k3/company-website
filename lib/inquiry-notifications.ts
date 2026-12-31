import nodemailer from 'nodemailer';
import { database } from './database';
import { runNotificationBatch, type NotificationJob } from './inquiry-store';

type Config = {
  host:string; port:number; secure:boolean; user:string; pass:string; from:string; to:string;
  site: URL;
};
const address = /^[^\s@<>,;\r\n]+@[^\s@<>,;\r\n]+\.[^\s@<>,;\r\n]+$/;
function config(): Config | null {
  if (process.env.INQUIRY_NOTIFY_ENABLED !== 'true') return null;
  const host=process.env.SMTP_HOST?.trim() ?? '';
  const port=Number(process.env.SMTP_PORT || '587');
  const secure=process.env.SMTP_SECURE==='true' || port===465;
  const user=process.env.SMTP_USER ?? '';
  const pass=process.env.SMTP_PASS ?? '';
  const from=process.env.SMTP_FROM?.trim() ?? '';
  const to=process.env.INQUIRY_NOTIFY_TO?.trim() ?? '';
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?$/.test(host) ||
      !Number.isInteger(port) || port<1 || port>65535 || !!user!==!!pass ||
      !address.test(from) || !address.test(to) || from.length>254 || to.length>254) return null;
  try {
    const site=new URL(process.env.SITE_URL || 'http://localhost:3000');
    if (!['http:','https:'].includes(site.protocol) || site.username || site.password || site.search ||
        site.hash || site.pathname!=='/' || (site.protocol!=='https:' && !['localhost','127.0.0.1','[::1]'].includes(site.hostname))) return null;
    return {host,port,secure,user,pass,from,to,site};
  } catch {return null;}
}
export function notificationReady() { return config()!==null; }
export function notificationMode(): 'disabled'|'incomplete'|'configured' {
  return process.env.INQUIRY_NOTIFY_ENABLED!=='true'?'disabled':notificationReady()?'configured':'incomplete';
}

async function deliver(c:Config,job:NotificationJob) {
  // Provider receives only a lead ID and authenticated admin URL, never the
  // submitted name/email/company/message. No applicant/visitor as recipient.
  const deepLink=new URL('/admin/inquiries',c.site);
  deepLink.searchParams.set('lead',String(job.inquiry_id));
  const sender=nodemailer.createTransport({
    host:c.host,port:c.port,secure:c.secure,requireTLS:!c.secure,
    ...(c.user?{auth:{user:c.user,pass:c.pass}}:{}),
    tls:{rejectUnauthorized:true,minVersion:'TLSv1.2'},
    connectionTimeout:10_000,greetingTimeout:10_000,socketTimeout:20_000,
    disableFileAccess:true,disableUrlAccess:true,
  });
  try {
    // Stable Message-ID helps providers/clients deduplicate ambiguous retries.
    const result=await sender.sendMail({
      from:c.from,to:c.to,
      subject:'Website: yêu cầu liên hệ mới #'+job.inquiry_id,
      text:'Có yêu cầu liên hệ mới. Đăng nhập CMS để xem và xử lý:\n'+deepLink.toString(),
      messageId:`<company-inquiry-${job.inquiry_id}@${c.site.hostname.replace(/[^a-zA-Z0-9.-]/g,'')||'localhost'}>`,
    });
    if (!result.accepted.length) throw new Error('SMTP rejected notification');
  } finally { sender.close(); }
}
// Shared singleton prevents overlapping batches even if app bundle imports
// multiple copies; the DB lease is the cross-process authority.
type Runtime={running?:Promise<void>;timer?:ReturnType<typeof setInterval>};
const runtimeKey=Symbol.for('company.inquiry-notification.runtime');
const globals=globalThis as typeof globalThis & {[key:symbol]: Runtime|undefined};
const runtime=globals[runtimeKey]??(globals[runtimeKey]={});
export function kickNotifications():Promise<void> {
  const c=config();
  if (!c) return Promise.resolve();
  if (runtime.running) return runtime.running;
  runtime.running=Promise.resolve().then(async()=>{
    await runNotificationBatch(database(),job=>deliver(c,job));
  }).catch(()=>{console.error('Inquiry notification worker unavailable');})
    .finally(()=>{runtime.running=undefined;});
  return runtime.running;
}
export function startNotificationWorker() {
  if (!config() || runtime.timer || process.env.NEXT_PHASE==='phase-production-build') return;
  runtime.timer=setInterval(()=>void kickNotifications(),30_000);
  runtime.timer.unref?.();
  // Recover pending work from a previous container/process.
  void kickNotifications();
}
