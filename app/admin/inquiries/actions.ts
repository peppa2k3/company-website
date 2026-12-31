'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { database } from '@/lib/database';
import { isLeadStatus, retryNotification, updateLeadStatus } from '@/lib/inquiry-store';
import { notificationReady, kickNotifications } from '@/lib/inquiry-notifications';
import { signedIn, siteURL } from '@/lib/session';

async function authorized() {
  return (await headers()).get('origin')===siteURL.origin && await signedIn();
}
function safeLeadId(v:FormDataEntryValue|null):number {
  if(typeof v!=='string'||!/^\d{1,15}$/.test(v))return 0;
  const n=Number(v);return Number.isSafeInteger(n)&&n>0?n:0;
}
export async function changeInquiry(data:FormData) {
  if(!await authorized()) redirect('/admin');
  const id=safeLeadId(data.get('id'));
  const revision=data.get('revision');
  const status=data.get('status');
  if(!id||typeof revision!=='string'||!/^\d{1,15}$/.test(revision)||typeof status!=='string'||!isLeadStatus(status)) {
    redirect('/admin/inquiries?notice=invalid');
  }
  let changed=false;
  try { changed=updateLeadStatus(database(),id,Number(revision),status); }
  catch { redirect('/admin/inquiries?notice=error'); }
  redirect('/admin/inquiries?lead='+id+'&notice='+(changed?'updated':'conflict'));
}
export async function resendInquiry(data:FormData) {
  if(!await authorized()) redirect('/admin');
  const id=safeLeadId(data.get('id'));
  if(!id) redirect('/admin/inquiries?notice=invalid');
  if(!notificationReady()) redirect('/admin/inquiries?lead='+id+'&notice=smtp');
  let changed=false;
  try { changed=retryNotification(database(),id); } catch { redirect('/admin/inquiries?notice=error'); }
  if(changed) void kickNotifications();
  redirect('/admin/inquiries?lead='+id+'&notice='+(changed?'queued':'conflict'));
}
