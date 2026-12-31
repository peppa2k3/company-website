'use server';
import {headers} from 'next/headers';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {enabled,signedIn,siteURL} from '@/lib/session';
import {database} from '@/lib/database';
import {locales} from '@/lib/content';
import {brandingLimits,translated,socialKeys,httpsSocial,validImage,saveConfig,seoPaths, type Branding,type SeoOverride} from '@/lib/branding';

type Result={url?:string;error?:string};
const imageFields=['logo','homeBanner','pageBanner','aboutImage'] as const;
const get=(data:FormData,key:string)=>String(data.get(key)??'').trim().replace(/\r\n?/g,'\n');
function checked(data:FormData,key:string,max:number,required=true){
 const v=get(data,key);
 if((required&&!v)||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new Error('Kiểm tra trường '+key+' (tối đa '+max+' ký tự).');
 return v;
}
async function authorized(){return enabled&&(await headers()).get('origin')===siteURL.origin&&await signedIn();}
async function image(data:FormData,key:string,optional:boolean,blobs:Map<string,Buffer>){
 const upload=data.get('upload-'+key);
 if(upload instanceof File&&upload.size){
   if(upload.size>3*1024*1024)throw new Error('Ảnh tối đa 3 MB.');
   let bytes:Buffer;
   try{
     const src=sharp(Buffer.from(await upload.arrayBuffer()),{limitInputPixels:20000000});
     if(!['jpeg','png','webp'].includes((await src.metadata()).format))throw new Error();
     bytes=await src.rotate().resize(key==='logo'?512:1920,key==='logo'?512:1920,{fit:'inside',withoutEnlargement:true}).webp({quality:84}).toBuffer();
   }catch{throw new Error('Ảnh phải là JPEG, PNG hoặc WebP hợp lệ.');}
   const id=createHash('sha256').update(bytes).digest('hex');
   blobs.set(id,bytes);return '/media/'+id;
 }
 const p=get(data,key);
 if(!validImage(p,optional))throw new Error('Chọn ảnh hợp lệ trong thư viện.');
 return p;
}
function revision(data:FormData){
 const raw=get(data,'revision');
 if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw new Error('Phiên bản không hợp lệ.');
 return Number(raw);
}
function persist(key:string,value:Branding|SeoOverride,rev:number,blobs:Map<string,Buffer>){
 const db=database();
 // Initialize the configuration table before beginning the write transaction.
 db.exec('CREATE TABLE IF NOT EXISTS site_configuration(key TEXT PRIMARY KEY,payload TEXT NOT NULL,revision INTEGER NOT NULL,modified INTEGER NOT NULL)');
 db.exec('BEGIN IMMEDIATE');
 try{
   if(!saveConfig(key,value,rev)){
     db.exec('ROLLBACK');return false;
   }
   for(const [id,bytes] of blobs)db.prepare('INSERT OR IGNORE INTO cms_media VALUES(?,?)').run(id,bytes);
   db.exec('COMMIT');return true;
 }catch(error){db.exec('ROLLBACK');throw error;}
}
export async function saveBrandingAction(data:FormData):Promise<Result>{
 if(!await authorized())return {error:'Phiên hết hạn hoặc nguồn truy cập không hợp lệ.'};
 try{
   const blobs=new Map<string,Buffer>(),value={} as Branding;
   value.name=checked(data,'name',80);value.tagline=checked(data,'tagline',60,false);
   value.email=checked(data,'email',180,false);
   if(value.email&&!/^[a-zA-Z0-9.!#$%&'*+\/=_^-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9-]+$/.test(value.email))throw new Error('Email không hợp lệ.');
   value.hotline=checked(data,'hotline',24,false);
   if(value.hotline&&!/^\+?[0-9][0-9 ()-]{5,22}$/.test(value.hotline))throw new Error('Hotline không hợp lệ.');
   for(const field of translated){
     value[field]={vi:'',en:'',zh:''};
     for(const lang of locales)value[field][lang]=checked(data,field+'-'+lang,brandingLimits[field],field!=='footerNote');
   }
   value.socials={facebook:'',linkedin:'',youtube:'',zalo:''};
   for(const key of socialKeys)value.socials[key]=httpsSocial(checked(data,key,300,false));
   for(const key of imageFields)value[key]=await image(data,key,key==='logo',blobs);
   if(!persist('branding',value,revision(data),blobs))return {error:'Cấu hình đã thay đổi. Tải lại trang trước khi lưu.'};
   return {url:'/admin/settings?saved=1'};
 }catch(error){return {error:error instanceof Error&&error.message.length<180?error.message:'Không thể lưu cấu hình.'};}
}
export async function saveSeoAction(data:FormData):Promise<Result>{
 if(!await authorized())return {error:'Phiên hết hạn hoặc nguồn truy cập không hợp lệ.'};
 try{
   const path=checked(data,'path',160);
   if(!seoPaths().includes(path))throw new Error('Trang không tồn tại hoặc chưa xuất bản.');
   const blobs=new Map<string,Buffer>();
   const value={title:checked(data,'title',160,false),description:checked(data,'description',500,false),image:await image(data,'image',true,blobs)};
   if(!persist('seo:'+path,value,revision(data),blobs))return {error:'Cấu hình đã thay đổi. Tải lại trang trước khi lưu.'};
   return {url:'/admin/seo?path='+encodeURIComponent(path)+'&saved=1'};
 }catch(error){return {error:error instanceof Error&&error.message.length<180?error.message:'Không thể lưu SEO.'};}
}
