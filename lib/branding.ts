import { cache } from 'react';
import { database } from './database';
import { site, text, label, locales, sections, pathFor } from './content';
import { published } from './catalog';
import type { Translation } from './catalog';

export const socialKeys = ['facebook','linkedin','youtube','zalo'] as const;
export type SocialKey = typeof socialKeys[number];
export const translated = ['fullName','description','phone','address','industry','heroEyebrow','heroTitle','heroBody','welcome','aboutTitle','aboutBody','vision','mission','footerNote'] as const;
export type TranslatedKey = typeof translated[number];
export type Branding = Record<TranslatedKey,Translation> & {
  name:string; tagline:string; email:string; hotline:string; logo:string;
  homeBanner:string; pageBanner:string; aboutImage:string;
  socials:Record<SocialKey,string>;
};
export type SeoOverride = {title:string;description:string;image:string};
export const defaultBranding: Branding = {
  name:site.name, tagline:'INDUSTRIAL', fullName:site.fullName, description:site.description,
  phone:site.phone, address:site.address, email:site.email, hotline:'',
  industry:label('GIẢI PHÁP VẬT LIỆU CÔNG NGHIỆP','INDUSTRIAL MATERIALS SOLUTIONS','工业材料解决方案'),
  logo:'', homeBanner:'/images/factory.webp',pageBanner:'/images/factory.webp',aboutImage:'/images/spools.webp',
  heroEyebrow:text.heroEyebrow, heroTitle:text.heroTitle, heroBody:text.heroBody,
  welcome:text.welcome, aboutTitle:text.aboutTitle, aboutBody:text.aboutBody,
  vision:label('Xây dựng năng lực sản xuất và dịch vụ kỹ thuật đáng tin cậy, hướng đến sự phát triển lâu dài.','Build trusted manufacturing and technical service capability for long-term development.','打造可靠的制造与技术服务能力，实现长远发展。'),
  mission:label('Cung cấp giải pháp vật liệu phù hợp nhu cầu của đối tác và cải tiến liên tục.','Provide materials suited to partners’ needs and continuously improve.','提供符合合作伙伴需求的材料，并持续改进。'),
  footerNote:text.footerDemo,
  socials:{facebook:'',linkedin:'',youtube:'',zalo:''}
};
const emptySeo:SeoOverride={title:'',description:'',image:''};
let schemaReady=false;
function table(){
  const db=database();
  if(!schemaReady){
    db.exec(`CREATE TABLE IF NOT EXISTS site_configuration(
      key TEXT PRIMARY KEY, payload TEXT NOT NULL, revision INTEGER NOT NULL, modified INTEGER NOT NULL
    );`);
    schemaReady=true;
  }
  return db;
}
function read<T>(key:string, fallback:T):{value:T;revision:number}{
  const row=table().prepare('SELECT payload,revision FROM site_configuration WHERE key=?').get(key);
  return row?{value:JSON.parse(String(row.payload)) as T,revision:Number(row.revision)}:{value:fallback,revision:0};
}
export const getBrandingRecord=cache(()=>{
  const row=read('branding',defaultBranding);
  const value={...defaultBranding,...row.value, socials:{...defaultBranding.socials,...row.value.socials}};
  for(const key of translated)value[key]={...defaultBranding[key],...row.value[key]};
  return {value,revision:row.revision};
});
export const getBranding=cache(()=>getBrandingRecord().value);
export const getSeoRecord=cache((path:string)=>read('seo:'+path,emptySeo));
export function saveConfig(key:string,value:Branding|SeoOverride,revision:number){
  const db=table(), payload=JSON.stringify(value);
  return revision===0
    ? db.prepare('INSERT OR IGNORE INTO site_configuration VALUES(?,?,1,?)').run(key,payload,Date.now()).changes===1
    : db.prepare('UPDATE site_configuration SET payload=?,revision=revision+1,modified=? WHERE key=? AND revision=?')
        .run(payload,Date.now(),key,revision).changes===1;
}
export function seoPaths(){
  const {products,articles}=published();
  return locales.flatMap(lang=>[
    pathFor(lang),...sections.map(s=>pathFor(lang,s)),
    ...products.map(p=>pathFor(lang,'products',p.slug)),...articles.map(a=>pathFor(lang,'news',a.slug))
  ]);
}
export const brandingLimits:Record<TranslatedKey,number>={
  fullName:160,description:500,phone:80,address:300,industry:100,heroEyebrow:100,
  heroTitle:180,heroBody:1000,welcome:120,aboutTitle:180,aboutBody:2000,vision:1000,mission:1000,footerNote:500
};
export function httpsSocial(input:string){
  if(!input)return '';
  const url=new URL(input);
  if(url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.')||input.length>300)
    throw new Error('Liên kết mạng xã hội phải là URL HTTPS hợp lệ.');
  return url.href;
}
export function validImage(path:string, optional=false){
  if(!path)return optional;
  if(['/icon.svg','/images/og.jpg',...['factory','spools','pellets','fdy','dty','people'].map(s=>'/images/'+s+'.webp')].includes(path))return true;
  return /^\/media\/[a-f0-9]{64}$/.test(path)&&!!database().prepare('SELECT 1 FROM cms_media WHERE id=?').get(path.slice(7));
}

export function mailLink(email:string){const at=email.lastIndexOf('@');return 'mailto:'+encodeURIComponent(email.slice(0,at))+'@'+email.slice(at+1);}
