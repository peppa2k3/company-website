import {notFound} from 'next/navigation';
import {locales,isLocale} from '@/lib/content';
import {localeTags} from '@/lib/seo';
import '../globals.css';
export function generateStaticParams(){return locales.map(lang=>({lang}));}
export const dynamicParams=false;
export default async function LocaleLayout({children,params}:{children:React.ReactNode;params:Promise<{lang:string}>}){
 const {lang}=await params;if(!isLocale(lang))notFound();
 return <html lang={localeTags[lang]}><body>{children}</body></html>;
}
