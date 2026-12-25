import type {Metadata} from 'next';
import {locales, site, tr, pathFor, navLabels, type Locale, type Section} from './content';
import {seoPolicy} from './seo-policy';
export const {origin,indexable}=seoPolicy(process.env.BUILD_SITE_URL,process.env.BUILD_SITE_INDEXABLE);
const localeTags:Record<Locale,string>={vi:'vi-VN',en:'en',zh:'zh-CN'};
const ogLocales:Record<Locale,string>={vi:'vi_VN',en:'en_US',zh:'zh_CN'};
export function metadata(lang:Locale,title:string,description:string,section?:Section,slug?:string):Metadata {
 const path=pathFor(lang,section,slug);
 const actualTitle=section?title+' | '+site.name:title;
 const languages=Object.fromEntries(locales.map(l=>[localeTags[l],pathFor(l,section,slug)]));
 return {metadataBase:new URL(origin),title:actualTitle,description,icons:{icon:'/icon.svg'},alternates:{canonical:path,languages:{...languages,'x-default':pathFor('vi',section,slug)}},
  robots:{index:indexable,follow:indexable},openGraph:{title:actualTitle,description,url:path,locale:ogLocales[lang],alternateLocale:locales.filter(l=>l!==lang).map(l=>ogLocales[l]),siteName:site.name,type:section==='news'&&slug?'article':'website',images:[{url:'/images/og.jpg',width:1200,height:676,alt:site.name}]},
  twitter:{card:'summary_large_image',title:actualTitle,description,images:['/images/og.jpg']}};
}
export function jsonld(value:object){return JSON.stringify(value).replace(/</g,'\\u003c');}
export function organization(lang:Locale){return {'@context':'https://schema.org','@type':'Organization','name':tr(site.fullName,lang),'url':origin+pathFor(lang),'logo':origin+'/icon.svg','description':tr(site.description,lang)};}
export function breadcrumbs(lang:Locale,section:Section,slug?:string,title?:string){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
 {'@type':'ListItem',position:1,name:site.name,item:origin+pathFor(lang)},
 {'@type':'ListItem',position:2,name:tr(navLabels[section],lang),item:origin+pathFor(lang,section)},
 ...(slug&&title?[{'@type':'ListItem',position:3,name:title,item:origin+pathFor(lang,section,slug)}]:[])
]}}
export {localeTags};
