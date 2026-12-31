import {gallery} from '@/lib/content';
import {database} from '@/lib/database';

export function AdminTools({active}:{active:'settings'|'seo'}){
 return <header><strong>Quản trị website</strong><a href="/admin">← Nội dung</a>
  <a aria-current={active==='settings'?'page':undefined} href="/admin/settings">Thương hiệu</a>
  <a aria-current={active==='seo'?'page':undefined} href="/admin/seo">SEO</a>
  <a href="/admin/inquiries">Khách hàng</a><a href="/vi">Xem website ↗</a></header>;
}
export function ImageField({name,title,value,optional=false}:{name:string;title:string;value:string;optional?:boolean}){
 const media=database().prepare('SELECT id FROM cms_media ORDER BY rowid DESC LIMIT 100').all().map(row=>'/media/'+String(row.id));
 const assets=[...new Set([...(value?[value]:[]),...gallery.map(g=>g.image),'/images/og.jpg',...(name==='logo'?['/icon.svg']:[]),...media])];
 return <fieldset className="config-image">
  <legend>{title}</legend>
  {value?<img className="config-preview" src={value} alt={title}/>:<small>Chưa thiết lập ảnh riêng.</small>}
  <label>Ảnh đã có
    <select name={name} defaultValue={value} required={!optional}>
     {optional&&<option value="">Dùng mặc định</option>}
     {assets.map(path=><option key={path} value={path}>{path.includes('/media/')?'Ảnh '+path.slice(7,17):path}</option>)}
    </select>
  </label>
  <label>Hoặc tải ảnh mới (JPEG, PNG, WebP ≤ 3 MB)<input type="file" accept="image/jpeg,image/png,image/webp" name={'upload-'+name}/></label>
 </fieldset>;
}
