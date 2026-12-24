import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {Shell,Eyebrow,Icon,ButtonLink,TitleBlock,FeatureGrid,ProductGrid,NewsGrid,CTA} from '@/components/site';
import {isLocale,site,text,tr,pathFor,label,navLabels,gallery,type Locale} from '@/lib/content';
import {metadata,organization,jsonld} from '@/lib/seo';
type Props={params:Promise<{lang:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {lang}=await params;if(!isLocale(lang))return {};return metadata(lang,tr(label('Sợi polyester & hạt nhựa PET | VINA FIBER','Polyester yarn & PET resin | VINA FIBER','聚酯纤维与 PET 树脂 | VINA FIBER'),lang),tr(site.description,lang));}
export default async function Home({params}:Props){const {lang}=await params;if(!isLocale(lang))notFound();return <Shell lang={lang}>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonld(organization(lang))}}/>
 <section className="hero">
  <Image src="/images/factory.webp" alt={tr(gallery[0].alt,lang)} fill preload sizes="100vw" quality={85}/>
  <div className="hero-shade"/>
  <div className="container hero-inner"><div className="hero-copy"><Eyebrow>{tr(text.heroEyebrow,lang)}</Eyebrow><h1>{tr(text.heroTitle,lang).split('\n').map((line,i)=><span key={i} className={i?'accent-line':''}>{line}</span>)}</h1><p>{tr(text.heroBody,lang)}</p><div className="hero-actions"><ButtonLink href={pathFor(lang,'products')}>{tr(text.allProducts,lang)}</ButtonLink><Link href={pathFor(lang,'about')} className="hero-link">{tr(navLabels.about,lang)} <Icon name="arrow"/></Link></div></div><div className="hero-index"><strong>01</strong><span className="hero-index-line"/><span>{tr(label('POLYESTER / PET','POLYESTER / PET','聚酯 / PET'),lang)}</span></div></div>
 </section>
 <section className="quick-section"><div className="container quick-grid">{(['about','products','technology','culture'] as const).map((s,i)=><Link href={pathFor(lang,s)} className="quick-link" key={s}><span className="quick-number">0{i+1}</span><span><strong>{tr(navLabels[s],lang)}</strong><small>{tr([label('Tầm nhìn & giá trị','Vision & values','愿景与价值'),label('Danh mục vật liệu','Materials portfolio','材料系列'),label('Quy trình hiện đại','Modern processes','现代流程'),label('Con người & cộng đồng','People & community','人才与社区')][i],lang)}</small></span><Icon name="arrowUp"/></Link>)}</div></section>
 <section className="section container about-grid">
  <div className="about-visual"><div className="about-image"><Image src="/images/spools.webp" alt={tr(gallery[1].alt,lang)} fill sizes="(max-width:800px) 95vw, 48vw" quality={80}/></div><div className="about-badge"><Icon name="layers"/><div><strong>POY · FDY · DTY</strong><span>{tr(label('Sợi polyester & PET','Polyester & PET','聚酯纤维与 PET'),lang)}</span></div></div></div>
  <div className="about-copy"><Eyebrow>{tr(text.welcome,lang)}</Eyebrow><h2>{tr(text.aboutTitle,lang)}</h2><p>{tr(text.aboutBody,lang)}</p><div className="about-caps"><span><b>01</b>{tr(label('Sợi polyester','Polyester yarn','聚酯纤维'),lang)}</span><span><b>02</b>{tr(label('Hạt nhựa PET','PET resin','PET树脂'),lang)}</span></div><ButtonLink href={pathFor(lang,'about')}>{tr(text.view,lang)}</ButtonLink></div>
 </section>
 <section className="section section-light"><div className="container"><div className="section-head"><TitleBlock tag={tr(text.productCategory,lang)} title={tr(text.productsTitle,lang)} description={tr(text.productsDesc,lang)}/><ButtonLink href={pathFor(lang,'products')} secondary>{tr(navLabels.products,lang)}</ButtonLink></div><ProductGrid lang={lang}/></div></section>
 <section className="section container"><TitleBlock tag={tr(text.expertise,lang)} title={tr(text.qualityTitle,lang)}/><FeatureGrid lang={lang}/></section>
 <section className="culture-band"><div className="container culture-grid"><div className="culture-copy"><Eyebrow>{tr(navLabels.culture,lang)}</Eyebrow><h2>{tr(text.peopleTitle,lang)}</h2><p>{tr(text.peopleBody,lang)}</p><ButtonLink href={pathFor(lang,'culture')} secondary>{tr(text.view,lang)}</ButtonLink></div><div className="culture-image"><Image src="/images/people.webp" alt={tr(gallery[5].alt,lang)} fill sizes="(max-width:800px) 95vw, 50vw" quality={80}/><span>{tr(label('TẬN TÂM · AN TOÀN · HỢP TÁC','CARE · SAFETY · COLLABORATION','关怀 · 安全 · 合作'),lang)}</span></div></div></section>
 <section className="section container"><div className="section-head"><TitleBlock tag={tr(navLabels.news,lang)} title={tr(text.newsTitle,lang)}/><Link className="text-link" href={pathFor(lang,'news')}>{tr(text.moreNews,lang)}<Icon name="arrow"/></Link></div><NewsGrid lang={lang}/></section><CTA lang={lang}/>
 </Shell>}
