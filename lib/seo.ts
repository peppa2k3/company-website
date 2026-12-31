import type {Metadata} from 'next';
import {locales, tr, pathFor, navLabels, isLocale, sectionFor, pageInfo, label, type Locale, type Section} from './content';
import {getBranding,getSeoRecord,socialKeys} from './branding';
import {published} from './catalog';
import {seoPolicy} from './seo-policy';
export const {origin,indexable}=seoPolicy(process.env.BUILD_SITE_URL,process.env.BUILD_SITE_INDEXABLE);
const localeTags:Record<Locale,string>={vi:'vi-VN',en:'en',zh:'zh-CN'};
const ogLocales:Record<Locale,string>={vi:'vi_VN',en:'en_US',zh:'zh_CN'};
export function metadata(lang:Locale,title:string,description:string,section?:Section,slug?:string,defaultImage?:string):Metadata {
 const path=pathFor(lang,section,slug);
 const site=getBranding(),custom=getSeoRecord(path).value;
 const actualTitle=custom.title||(section?title+' | '+site.name:title);
 description=custom.description||description;
 const image=custom.image||defaultImage||'/images/og.jpg';
 const languages=Object.fromEntries(locales.map(l=>[localeTags[l],pathFor(l,section,slug)]));
 return {metadataBase:new URL(origin),title:actualTitle,description,icons:{icon:site.logo||'/icon.svg'},alternates:{canonical:path,languages:{...languages,'x-default':pathFor('vi',section,slug)}},
  robots:{index:indexable,follow:indexable},openGraph:{title:actualTitle,description,url:path,locale:ogLocales[lang],alternateLocale:locales.filter(l=>l!==lang).map(l=>ogLocales[l]),siteName:site.name,type:section==='news'&&slug?'article':'website',images:[{url:image,alt:site.name}]},
  twitter:{card:'summary_large_image',title:actualTitle,description,images:[image]}};
}
export function jsonld(value:object){return JSON.stringify(value).replace(/</g,'\\u003c');}
export function organization(lang:Locale){const site=getBranding();return {'@context':'https://schema.org','@type':'Organization','name':tr(site.fullName,lang),'url':origin+pathFor(lang),'logo':origin+(site.logo||'/icon.svg'),'description':tr(site.description,lang),...(site.hotline?{telephone:site.hotline}:{}),...(site.email?{email:site.email}:{}),sameAs:socialKeys.map(k=>site.socials[k]).filter(Boolean)};}
export function breadcrumbs(lang:Locale,section:Section,slug?:string,title?:string){const site=getBranding();return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
 {'@type':'ListItem',position:1,name:site.name,item:origin+pathFor(lang)},
 {'@type':'ListItem',position:2,name:tr(navLabels[section],lang),item:origin+pathFor(lang,section)},
 ...(slug&&title?[{'@type':'ListItem',position:3,name:title,item:origin+pathFor(lang,section,slug)}]:[])
]}}
export {localeTags};

export function homepageTitle(lang:Locale){
 const site=getBranding();
 return site.name==='VINA FIBER'?tr(label('Sợi polyester & hạt nhựa PET | VINA FIBER','Polyester yarn & PET resin | VINA FIBER','聚酯纤维与 PET 树脂 | VINA FIBER'),lang):site.name+' | '+tr(site.fullName,lang);
}
export function seoPreview(path:string){
 const [,lang,segment,slug]=path.split('/');
 if(!isLocale(lang))return null;
 if(!segment)return metadata(lang,homepageTitle(lang),tr(getBranding().description,lang));
 const section=sectionFor(lang,segment);
 if(!section)return null;
 if(!slug)return metadata(lang,tr(navLabels[section],lang),tr(pageInfo[section].description,lang),section);
 const {products,articles}=published();
 if(section==='products'){
  const item=products.find(p=>p.slug===slug);
  if(item)return metadata(lang,tr(item.name,lang),tr(item.summary,lang),section,slug,item.image);
 }
 if(section==='news'){
  const item=articles.find(p=>p.slug===slug);
  if(item)return metadata(lang,tr(item.title,lang),tr(item.summary,lang),section,slug,item.image);
 }
 return null;
}
