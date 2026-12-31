import {published} from '@/lib/catalog';
import {getBranding,socialKeys,mailLink} from '@/lib/branding';
import MobileMenu from "./mobile-menu";
import Image from 'next/image';
import Link from '@/components/navigation-link';
import {locales,sections,text,navLabels,features,tr,pathFor,label,type Locale,type Section,type Product} from '@/lib/content';
import {jsonld,breadcrumbs} from '@/lib/seo';

export function Icon({name,className}:{name:string;className?:string}){
 const paths:Record<string,React.ReactNode>={
  arrow:<><path d="M4 12h15M13 6l6 6-6 6"/></>,
  arrowUp:<><path d="M6 18 18 6M7 6h11v11"/></>,
  layers:<><path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/></>,
  gear:<><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="7"/></>,
  shield:<><path d="M12 3 20 6v7c0 4-4 7-8 9-4-2-8-5-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/></>,
  people:<><circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M17 4a3 3 0 1 1 0 6M22 21v-3a6 6 0 0 0-4-5"/></>,
  globe:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18"/></>,
  mail:<><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/></>,
  pin:<><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/></>,
  menu:<><path d="M3 6h18M3 12h18M3 18h18"/></>,
  factory:<><path d="M3 21V11l6 3V8l6 4V3h6v18H3ZM7 18h1m4 0h1m4 0h1"/></>
 };
 return <svg aria-hidden="true" className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]??paths.arrow}</svg>
}
export function Brand({lang}:{lang:Locale}){const site=getBranding();return <Link href={pathFor(lang)} aria-label={site.name+' '+tr(text.home,lang)} className="brand">
 {site.logo?<span className="brand-symbol custom-logo" aria-hidden="true"><Image src={site.logo} alt="" width={48} height={48}/></span>:<span className="brand-symbol" aria-hidden="true"><svg viewBox="0 0 50 50" fill="none"><path d="M2 12 29 0l19 12-27 12L2 12Z" fill="#cf172a"/><path d="M2 25 29 13l19 12-27 12L2 25Z" fill="#e64b59"/><path d="m2 38 27-12 19 12-27 12L2 38Z" fill="#991825"/></svg></span>}
 <span className="brand-word">{site.name}{site.tagline&&<small>{site.tagline}</small>}</span>
 </Link>}
export function Header({lang,section,slug}:{lang:Locale;section?:Section;slug?:string}){
 const site=getBranding();
 const navigation=<><Link href={pathFor(lang)} aria-current={!section?'page':undefined}>{tr(text.home,lang)}</Link>{sections.map(s=><Link key={s} href={pathFor(lang,s)} aria-current={section===s?'page':undefined}>{tr(navLabels[s],lang)}</Link>)}</>;
 return <header className="header">
  <div className="utility"><div className="container utility-inner"><span className="utility-brand"><Icon name="factory"/>{tr(site.industry,lang)}</span><div className="utility-right">{site.hotline&&<a className="utility-phone" href={'tel:'+site.hotline.replace(/[^+0-9]/g,'')}><Icon name="globe"/>{site.hotline}</a>}<Link href={pathFor(lang,'contact')}><Icon name="mail"/>{tr(navLabels.contact,lang)}</Link><nav aria-label="Language" className="languages"><Icon name="globe"/>{locales.map(l=><Link key={l} href={pathFor(l,section,slug)} hrefLang={l==='zh'?'zh-CN':l} lang={l} aria-current={l===lang?'true':undefined}>{l==='vi'?'VN':l==='en'?'EN':'中文'}</Link>)}</nav></div></div></div>
  <div className="nav-wrap"><div className="container nav-inner"><Brand lang={lang}/><nav className="desktop-nav" aria-label={tr(label('Điều hướng chính','Main navigation','主导航'),lang)}>{navigation}</nav><MobileMenu icon={<Icon name="menu"/>}>{navigation}</MobileMenu></div></div>
 </header>;
}
export function Footer({lang}:{lang:Locale}){const site=getBranding();return <footer><div className="container footer-grid"><div><Brand lang={lang}/><p>{tr(site.description,lang)}</p>{tr(site.footerNote,lang)&&<p className="footer-note">{tr(site.footerNote,lang)}</p>}</div><div><h3>{tr(label('Khám phá','Explore','探索'),lang)}</h3>{sections.slice(0,4).map(s=><Link key={s} href={pathFor(lang,s)}>{tr(navLabels[s],lang)}</Link>)}</div><div><h3>{tr(label('Thông tin','Resources','信息'),lang)}</h3>{sections.slice(4).map(s=><Link key={s} href={pathFor(lang,s)}>{tr(navLabels[s],lang)}</Link>)}</div><div><h3>{tr(navLabels.contact,lang)}</h3><p className="contact-line"><Icon name="pin"/>{tr(site.address,lang)}</p>{site.email&&<p className="contact-line"><Icon name="mail"/><a href={mailLink(site.email)}>{site.email}</a></p>}{site.hotline&&<p className="contact-line"><Icon name="globe"/><a href={'tel:'+site.hotline.replace(/[^+0-9]/g,'')}>{site.hotline}</a></p>}{socialKeys.some(k=>site.socials[k])&&<div className="social-links" aria-label={tr(label('Mạng xã hội','Social media','社交媒体'),lang)}>{socialKeys.filter(k=>site.socials[k]).map(k=><a key={k} href={site.socials[k]} target="_blank" rel="noopener noreferrer">{k==='linkedin'?'LinkedIn':k.charAt(0).toUpperCase()+k.slice(1)} <Icon name="arrowUp"/></a>)}</div>}<Link className="footer-contact" href={pathFor(lang,'contact')}>{tr(text.contact,lang)} <Icon name="arrowUp"/></Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {site.name} {site.tagline}</span><span>VI / EN / 中文</span></div></footer>}
export function Shell({lang,section,slug,children}:{lang:Locale;section?:Section;slug?:string;children:React.ReactNode}){return <><a className="skip-link" href="#main">{tr(label('Chuyển đến nội dung','Skip to content','跳转到内容'),lang)}</a><Header lang={lang} section={section} slug={slug}/><main id="main">{children}</main><Footer lang={lang}/></>}
export function Eyebrow({children}:{children:React.ReactNode}){return <p className="eyebrow"><i aria-hidden="true"/>{children}</p>}
export function ButtonLink({href,children,secondary=false}:{href:string;children:React.ReactNode;secondary?:boolean}){return <Link className={'btn '+(secondary?'btn-secondary':'btn-primary')} href={href}>{children}<Icon name="arrowUp"/></Link>}
export function TitleBlock({tag,title,description}:{tag:string;title:string;description?:string}){return <div className="title-block"><Eyebrow>{tag}</Eyebrow><h2>{title}</h2>{description&&<p>{description}</p>}</div>}
export function ProductCard({lang,product}:{lang:Locale;product:Omit<Product,"features">}){return <article className="product-card"><Link className="card-image" href={pathFor(lang,'products',product.slug)} aria-label={tr(product.name,lang)}><Image src={product.image} alt={tr(product.name,lang)+' — '+tr(label('ảnh minh họa','illustrative image','示意图片'),lang)} fill sizes="(max-width:359px) 94vw,(max-width:1100px) 48vw,24vw" quality={80}/><span className="product-code">{product.code}</span></Link><div className="card-body"><h3><Link href={pathFor(lang,'products',product.slug)}>{tr(product.name,lang)}</Link></h3><p>{tr(product.summary,lang)}</p><Link className="text-link" href={pathFor(lang,'products',product.slug)}>{tr(text.view,lang)}<Icon name="arrow"/></Link></div></article>}
export function ProductGrid({lang,limit}:{lang:Locale;limit?:number}){
 const products=published().products.slice(0,limit);
 if(!products.length)return <p className="empty-state">{tr(label('Danh mục đang được cập nhật.','Our catalog is being updated.','产品目录正在更新。'),lang)}</p>;
 return <div className="product-grid">{products.map(p=><ProductCard lang={lang} product={p} key={p.slug}/>)}</div>;
}
export function NewsGrid({lang,limit}:{lang:Locale;limit?:number}){
 const articles=published().articles.slice(0,limit);
 if(!articles.length)return <p className="empty-state">{tr(label('Tin tức đang được cập nhật.','News is being updated.','新闻正在更新。'),lang)}</p>;
 return <div className="news-grid">{articles.map(a=><article key={a.slug} className="news-card"><Link className="news-image" href={pathFor(lang,'news',a.slug)} aria-label={tr(a.title,lang)}><Image src={a.image} alt={tr(label('Ảnh minh họa nội dung','Illustration for the article','文章示意图'),lang)} fill sizes="(max-width:680px) 90vw, 33vw" quality={75}/></Link><div className="news-body"><span className="category">{tr(a.category,lang)}</span><h3><Link href={pathFor(lang,'news',a.slug)}>{tr(a.title,lang)}</Link></h3><p>{tr(a.summary,lang)}</p><Link href={pathFor(lang,'news',a.slug)} className="text-link">{tr(text.view,lang)}<Icon name="arrow"/></Link></div></article>)}</div>}
export function FeatureGrid({lang}:{lang:Locale}){return <div className="features-grid">{features.map((f,i)=><article className="feature" key={f.icon}><div className="feature-head"><span className="feature-icon"><Icon name={f.icon}/></span><span className="feature-no">0{i+1}</span></div><h3>{tr(f.title,lang)}</h3><p>{tr(f.body,lang)}</p></article>)}</div>}
export function CTA({lang}:{lang:Locale}){return <section className="contact-cta"><div className="container cta-inner"><div><Eyebrow>{tr(text.contact,lang)}</Eyebrow><h2>{tr(text.ctaTitle,lang)}</h2><p>{tr(text.ctaBody,lang)}</p></div><ButtonLink href={pathFor(lang,'contact')} secondary>{tr(navLabels.contact,lang)}</ButtonLink></div></section>}
export function Breadcrumb({lang,section,title,slug}:{lang:Locale;section:Section;title?:string;slug?:string}){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonld(breadcrumbs(lang,section,slug,title))}}/><nav className="breadcrumb" aria-label={tr(label('Đường dẫn trang','Breadcrumb','页面路径'),lang)}><Link href={pathFor(lang)}>{tr(text.home,lang)}</Link><span>/</span>{title?<><Link href={pathFor(lang,section)}>{tr(navLabels[section],lang)}</Link><span>/</span><span aria-current="page">{title}</span></>:<span aria-current="page">{tr(navLabels[section],lang)}</span>}</nav></>}
export function PageHero({lang,section,title,description,detail,slug}:{lang:Locale;section:Section;title:string;description:string;detail?:boolean;slug?:string}){return <section className="page-hero"><Image src={getBranding().pageBanner} alt="" fill sizes="100vw" preload quality={75}/><div className="container page-hero-inner"><Breadcrumb lang={lang} section={section} title={detail?title:undefined} slug={slug}/><Eyebrow>{tr(navLabels[section],lang)}</Eyebrow><h1>{title}</h1><p>{description}</p></div></section>}
