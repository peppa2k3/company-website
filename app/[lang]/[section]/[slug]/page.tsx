import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {locales,isLocale,sectionFor,sectionSlugs,site,text,products,articles,tr,pathFor,navLabels,label,type Locale} from '@/lib/content';
import {metadata,jsonld,origin} from '@/lib/seo';
import {Shell,PageHero,CTA,Eyebrow,ButtonLink,ProductCard,Icon} from '@/components/site';
type Props={params:Promise<{lang:string;section:string;slug:string}>};
export const dynamicParams=false;
export function generateStaticParams(){return locales.flatMap(lang=>[...products.map(p=>({lang,section:sectionSlugs[lang].products,slug:p.slug})),...articles.map(a=>({lang,section:sectionSlugs[lang].news,slug:a.slug}))]);}
export async function generateMetadata({params}:Props):Promise<Metadata>{const {lang,section,slug}=await params;if(!isLocale(lang))return {};const key=sectionFor(lang,section);
 if(key==='products'){const p=products.find(x=>x.slug===slug);if(p)return metadata(lang,tr(p.name,lang),tr(p.summary,lang),key,slug);}
 if(key==='news'){const a=articles.find(x=>x.slug===slug);if(a)return metadata(lang,tr(a.title,lang),tr(a.summary,lang),key,slug);}
 return {title:tr(text.notFound,lang),robots:{index:false,follow:false}};
}
export default async function Detail({params}:Props){const {lang,section,slug}=await params;if(!isLocale(lang))notFound();const key=sectionFor(lang,section);
 if(key==='products'){
  const p=products.find(x=>x.slug===slug);if(!p)notFound();
  const data={'@context':'https://schema.org','@type':'Product',name:tr(p.name,lang),description:tr(p.summary,lang),image:origin+p.image,brand:{'@type':'Brand',name:site.name},url:origin+pathFor(lang,'products',slug)};
  return <Shell lang={lang} section="products" slug={slug}><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonld(data)}}/><PageHero lang={lang} section="products" title={tr(p.name,lang)} description={tr(p.summary,lang)} detail slug={slug}/>
  <section className="section container detail-grid"><div className="detail-image"><Image src={p.image} alt={tr(p.name,lang)+' '+tr(label('minh họa','illustration','示意图'),lang)} fill sizes="(max-width:800px) 95vw,48vw" quality={85}/></div><div><Eyebrow>{p.code}</Eyebrow><h2>{tr(text.productSpecs,lang)}</h2><ul className="bullet-list">{p.features.map((f,i)=><li key={i}>{tr(f,lang)}</li>)}</ul><p>{tr(label('Thông tin kỹ thuật trên website mang tính giới thiệu. Liên hệ để xác nhận tiêu chuẩn, quy cách, chứng từ và khả năng cung cấp.','Technical information is illustrative. Enquire to confirm standards, specifications, documentation and availability.','技术信息仅供介绍。请联系确认标准、规格、文件及供应能力。'),lang)}</p><ButtonLink href={pathFor(lang,'contact')}>{tr(text.contact,lang)}</ButtonLink></div></section>
  <section className="section section-light"><div className="container"><h2 className="related-title">{tr(text.related,lang)}</h2><div className="related-grid">{products.filter(x=>x.slug!==slug).map(x=><ProductCard key={x.slug} lang={lang} product={x}/>)}</div></div></section><CTA lang={lang}/></Shell>;
 }
 if(key==='news'){
  const a=articles.find(x=>x.slug===slug);if(!a)notFound();
  const data={'@context':'https://schema.org','@type':'Article',headline:tr(a.title,lang),description:tr(a.summary,lang),image:origin+a.image,author:{'@type':'Organization',name:site.name},publisher:{'@type':'Organization',name:site.name},mainEntityOfPage:origin+pathFor(lang,'news',slug)};
  return <Shell lang={lang} section="news" slug={slug}><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonld(data)}}/><PageHero lang={lang} section="news" title={tr(a.title,lang)} description={tr(a.summary,lang)} detail slug={slug}/><article className="article container"><span className="category">{tr(a.category,lang)}</span><div className="article-image"><Image src={a.image} fill sizes="(max-width:850px) 95vw,820px" alt={tr(label('Ảnh minh họa bài viết','Article illustration','文章示意图'),lang)} quality={85}/></div>{a.body.map((b,i)=><p key={i}>{tr(b,lang)}</p>)}<Link className="text-link" href={pathFor(lang,'news')}><span>←</span>{tr(text.moreNews,lang)}</Link></article><CTA lang={lang}/></Shell>
 }
 notFound();
}
