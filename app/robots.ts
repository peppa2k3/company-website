import type {MetadataRoute} from 'next';
import {origin,indexable} from '@/lib/seo';
// Preview pages carry a noindex meta tag. Let crawlers read it; robots.txt
// blocking alone cannot reliably keep a URL out of search results.
export default function robots():MetadataRoute.Robots {
 return {rules:{userAgent:'*',allow:'/',disallow:'/api/'},...(indexable?{sitemap:origin+'/sitemap.xml'}:{})};
}
