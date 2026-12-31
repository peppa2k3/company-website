import {redirect} from 'next/navigation';
import {signedIn} from '@/lib/session';
import {seoPaths,getSeoRecord} from '@/lib/branding';
import {indexable,seoPreview} from '@/lib/seo';
import {saveSeoAction} from '../settings/actions';
import {SettingsForm} from '../settings/form';
import {AdminTools,ImageField} from '../settings/fields';
export const dynamic='force-dynamic';
export default async function SeoPage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 if(!await signedIn())redirect('/admin');
 const query=await searchParams, paths=seoPaths();
 const path=query.path&&paths.includes(query.path)?query.path:paths[0];
 const {value,revision}=getSeoRecord(path);
 const preview=seoPreview(path);
 return <main><AdminTools active="seo"/><section className="panel"><h1>SEO theo trang và ngôn ngữ</h1>
 <p>Tùy chỉnh tiêu đề, mô tả và ảnh chia sẻ mạng xã hội cho từng trang đã xuất bản. Bỏ trống để tự lấy nội dung gốc.</p>
 <p><strong>{indexable?'Website cho phép lập chỉ mục':'Website bản mẫu: noindex'}</strong> · Canonical, hreflang và sitemap được bảo toàn.</p>
 <form method="get"><label>Chọn trang<select name="path" defaultValue={path}>{paths.map(p=><option key={p}>{p}</option>)}</select></label><button type="submit">Mở cấu hình</button></form>
 {query.saved==='1'&&<p role="status">Đã lưu SEO cho trang.</p>}
 {preview&&<div className="seo-preview"><small>Xem trước metadata đang áp dụng</small><span>{path}</span><h2>{String(preview.title)}</h2><p>{preview.description}</p></div>}
 <SettingsForm action={saveSeoAction}>
 <input type="hidden" name="path" value={path}/><input type="hidden" name="revision" value={revision}/>
 <label>Meta title (khuyến nghị 50–60 ký tự)<input name="title" defaultValue={value.title} maxLength={160}/></label>
 <label>Meta description (khuyến nghị 120–160 ký tự)<textarea name="description" rows={3} defaultValue={value.description} maxLength={500}/></label>
 <ImageField name="image" title="Ảnh Open Graph / Twitter" value={value.image} optional/>
 <div className="actions"><button type="submit" className="primary">Lưu SEO</button><a href={path} target="_blank" rel="noopener">Xem trang ↗</a></div>
 </SettingsForm></section></main>;
}
