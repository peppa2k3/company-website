import {redirect} from 'next/navigation';
import {signedIn} from '@/lib/session';
import {getBrandingRecord,translated,brandingLimits,socialKeys} from '@/lib/branding';
import {locales} from '@/lib/content';
import {saveBrandingAction} from './actions';
import {SettingsForm} from './form';
import {AdminTools,ImageField} from './fields';
export const dynamic='force-dynamic';
const langLabels={vi:'Tiếng Việt',en:'English',zh:'中文'};
const fields={fullName:'Tên pháp lý / tên đầy đủ',description:'Giới thiệu ngắn',phone:'Điện thoại hiển thị',address:'Địa chỉ',industry:'Dòng mô tả lĩnh vực trên navbar',heroEyebrow:'Nhãn banner',heroTitle:'Tiêu đề banner',heroBody:'Mô tả banner',welcome:'Nhãn giới thiệu',aboutTitle:'Tiêu đề giới thiệu',aboutBody:'Nội dung giới thiệu',vision:'Tầm nhìn',mission:'Sứ mệnh',footerNote:'Ghi chú footer'};
export default async function Settings({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 if(!await signedIn())redirect('/admin');
 const {value:b,revision}=getBrandingRecord();
 return <main><AdminTools active="settings"/><section className="panel"><h1>Thương hiệu và nội dung trang chủ</h1>
 <p>Quản lý nội dung theo 3 ngôn ngữ. Ảnh được chuyển WebP. Chỉ tải ảnh được phép công bố; nếu tải nhiều ảnh, giới hạn tổng dữ liệu form 4 MB, hãy lưu từng ảnh lớn. Không sửa cơ sở dữ liệu trực tiếp.</p>
 {(await searchParams).saved==='1'&&<p role="status">Đã cập nhật website.</p>}
 <SettingsForm action={saveBrandingAction}><input type="hidden" name="revision" value={revision}/>
  <h2>Nhận diện & liên hệ</h2><div className="config-grid">
  <label>Tên thương hiệu<input name="name" defaultValue={b.name} required maxLength={80}/></label>
  <label>Tagline logo<input name="tagline" defaultValue={b.tagline} maxLength={60}/></label>
  <label>Email công khai<input type="email" name="email" defaultValue={b.email} maxLength={180}/></label>
  <label>Hotline gọi nhanh (tùy chọn)<input type="tel" name="hotline" defaultValue={b.hotline} maxLength={24}/></label></div>
  <h2>Hình ảnh</h2><div className="config-grid">
    <ImageField name="logo" title="Logo" value={b.logo} optional/>
    <ImageField name="homeBanner" title="Banner trang chủ" value={b.homeBanner}/>
    <ImageField name="pageBanner" title="Banner trang con" value={b.pageBanner}/>
    <ImageField name="aboutImage" title="Ảnh giới thiệu" value={b.aboutImage}/>
  </div>
  <h2>Mạng xã hội</h2><div className="config-grid">
   {socialKeys.map(k=><label key={k}>{k}<input type="url" name={k} defaultValue={b.socials[k]} placeholder="https://" maxLength={300}/></label>)}
  </div>
  {locales.map(lang=><section key={lang} lang={lang}><h2>{langLabels[lang]}</h2><div className="config-grid">
   {translated.map(k=><label key={k}>{fields[k]}
     {brandingLimits[k]>160||k==='heroTitle'?<textarea name={k+'-'+lang} rows={k==='aboutBody'?5:2} defaultValue={b[k][lang]} maxLength={brandingLimits[k]} required={k!=='footerNote'}/>:<input name={k+'-'+lang} defaultValue={b[k][lang]} maxLength={brandingLimits[k]} required={k!=='footerNote'}/>}
   </label>)}
  </div></section>)}
  <div className="actions"><button className="primary" type="submit">Lưu cấu hình website</button></div>
 </SettingsForm></section></main>;
}
