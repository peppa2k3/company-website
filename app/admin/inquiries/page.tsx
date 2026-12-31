import { redirect } from 'next/navigation';
import { signedIn } from '@/lib/session';
import { database } from '@/lib/database';
import { isLeadStatus, leadStatuses, listLeads, type LeadStatus, type NotificationState, type Lead } from '@/lib/inquiry-store';
import { notificationMode } from '@/lib/inquiry-notifications';
import { changeInquiry, resendInquiry } from './actions';
import './inquiries.css';

export const dynamic='force-dynamic';
export const metadata={title:'Khách hàng tiềm năng — Quản trị nội dung',robots:{index:false,follow:false}};
const names:Record<LeadStatus,string>={new:'Mới',in_progress:'Đang xử lý',resolved:'Đã xử lý',archived:'Lưu trữ'};
const note:Record<string,string>={
  updated:'Đã cập nhật trạng thái yêu cầu.',
  queued:'Đã đưa thông báo vào hàng đợi. Tải lại để xem trạng thái.',
  conflict:'Dữ liệu đã thay đổi hoặc yêu cầu không còn phù hợp. Hãy kiểm tra lại.',
  invalid:'Yêu cầu không hợp lệ.',
  smtp:'Chưa cấu hình SMTP đầy đủ, chưa thể gửi thông báo.',
  error:'Không thể ghi dữ liệu. Vui lòng thử lại.',
};
const notificationNames:Record<NotificationState,string>={
  pending:'Chờ gửi',leased:'Đang gửi',sent:'Đã gửi',failed:'Gửi thất bại',disabled:'Chưa bật email'
};
function readableTime(v:string|number) {
  if(v===0)return 'Chưa thay đổi';
  const date=new Date(typeof v==='string'?v.replace(' ','T')+'Z':v);
  if(!Number.isFinite(date.getTime()))return String(v);
  return new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(date);
}
function first(v:string|string[]|undefined) { return typeof v==='string'?v:''; }
function link(q:string,status:string,page:number,id?:number) {
  const params=new URLSearchParams();
  if(q)params.set('q',q);if(status)params.set('status',status);if(page>1)params.set('page',String(page));
  if(id)params.set('lead',String(id));
  return '/admin/inquiries'+(params.size?'?'+params.toString():'');
}

function Inquiry({lead,smtp}:{lead:Lead;smtp:boolean}){
  const canRetry=smtp&&(lead.notification_state==='disabled'||lead.notification_state==='failed');
  return <section className="panel lead-item" data-inquiry-id={lead.id}>
    <div className="lead-title">
      <div><h2>#{lead.id} · {lead.name}</h2><span>{readableTime(lead.created_at)} (GMT+7) · {lead.locale.toUpperCase()}</span></div>
      <span data-status={lead.status} className="lead-badge">{names[lead.status]}</span>
    </div>
    <dl className="lead-info">
      <div><dt>Email</dt><dd>{lead.email}</dd></div>
      <div><dt>Doanh nghiệp</dt><dd>{lead.company||'—'}</dd></div>
      <div><dt>Trạng thái thông báo</dt><dd>{lead.notification_state?notificationNames[lead.notification_state]:'Không có (yêu cầu cũ)'}{lead.notification_attempts?' · '+lead.notification_attempts+' lượt':''}</dd></div>
      <div><dt>Cập nhật gần nhất</dt><dd>{readableTime(lead.updated_at)}</dd></div>
    </dl>
    <details className="lead-message"><summary>Nội dung yêu cầu liên hệ</summary><p>{lead.message}</p></details>
    <div className="lead-action-row">
      <form action={changeInquiry} className="lead-status-form">
        <input type="hidden" name="id" value={lead.id}/>
        <input type="hidden" name="revision" value={lead.revision}/>
        <label>Trạng thái xử lý<select name="status" defaultValue={lead.status} aria-label={'Trạng thái yêu cầu '+lead.id}>
          {leadStatuses.map(s=><option value={s} key={s}>{names[s]}</option>)}
        </select></label>
        <button className="primary" type="submit">Lưu trạng thái</button>
      </form>
      {canRetry&&<form action={resendInquiry}><input type="hidden" name="id" value={lead.id}/>
        <button type="submit">Thử gửi thông báo</button>
      </form>}
    </div>
    {lead.notification_state==='failed'&&<p className="lead-caption">Hết số lượt gửi tự động. Kiểm tra SMTP và thử lại. SMTP có thể đã nhận thư nếu lần gửi trước bị gián đoạn.</p>}
  </section>;
}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  if(!await signedIn())redirect('/admin');
  const query=await searchParams;
  const q=first(query.q).trim().slice(0,100);
  const rawStatus=first(query.status);
  const status=isLeadStatus(rawStatus)?rawStatus:'';
  const rawPage=first(query.page), rawId=first(query.lead);
  const page=/^\d{1,7}$/.test(rawPage)?Number(rawPage):1;
  const id=/^\d{1,15}$/.test(rawId)?Number(rawId):undefined;
  const result=listLeads(database(),{q,status,page,id});
  const smtp=notificationMode();
  const n=first(query.notice);
  return <main className="lead-inbox">
    <header className="lead-header"><strong>Hộp thư khách hàng</strong><a href="/admin">← Quản trị nội dung</a><a href="/vi">Xem website ↗</a></header>
    <div className="lead-intro"><h1>Khách hàng tiềm năng</h1><p>Yêu cầu từ biểu mẫu liên hệ. Theo dõi và lưu trạng thái xử lý; dữ liệu chỉ hiển thị cho quản trị viên.</p></div>
    <div className="lead-counts">{leadStatuses.map(s=><a key={s} className="panel" href={link('',s,1)}><b>{result.counts[s]}</b><span>{names[s]}</span></a>)}</div>
    <section className="panel lead-notification"><h2>Thông báo email</h2>
      {smtp==='configured'?<p><b>Đã thiết lập SMTP</b> · Hệ thống thử gửi tự động khi có yêu cầu mới. Xem kết quả thực tế trên từng yêu cầu.</p>:
      smtp==='incomplete'?<p><b>SMTP chưa đầy đủ</b> · Kiểm tra biến môi trường SMTP và địa chỉ nhận.</p>:
      <p><b>Chưa bật</b> · Cần SMTP và địa chỉ nhận để tự động gửi email. Yêu cầu vẫn được lưu bình thường.</p>}
      <p className="lead-caption">Email chỉ chứa mã và liên kết quản trị để bảo vệ tên, email và nội dung khách hàng. Yêu cầu cũ không tự gửi lại khi bật email.</p>
    </section>
    {Object.hasOwn(note,n)&&<p role={['updated','queued'].includes(n)?'status':'alert'}>{note[n]}</p>}
    <form method="get" className="panel lead-filter">
      <label>Tìm tên, email, công ty hoặc mã<input name="q" type="search" maxLength={100} defaultValue={q}/></label>
      <label>Lọc trạng thái<select name="status" defaultValue={status}><option value="">Tất cả</option>{leadStatuses.map(s=><option key={s} value={s}>{names[s]}</option>)}</select></label>
      <button className="primary">Tìm kiếm</button><a href="/admin/inquiries">Xóa lọc</a>
    </form>
    <div className="lead-result"><b>{result.total} yêu cầu</b>{id&&<a href="/admin/inquiries">Xem tất cả</a>}</div>
    {!result.rows.length?<p className="panel">Không có yêu cầu phù hợp.</p>:result.rows.map(lead=><Inquiry key={lead.id} lead={lead} smtp={smtp==='configured'}/>)}
    {result.pages>1&&<nav className="lead-pagination" aria-label="Phân trang">
      {result.page>1?<a href={link(q,status,result.page-1,id)}>← Trước</a>:<span></span>}
      <span>Trang {result.page} / {result.pages}</span>
      {result.page<result.pages?<a href={link(q,status,result.page+1,id)}>Sau →</a>:<span></span>}
    </nav>}
  </main>;
}
