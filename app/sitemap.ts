import { published } from '@/lib/catalog';
export const dynamic = 'force-dynamic';
import type { MetadataRoute } from 'next';
import { locales, sections, pathFor, type Section } from '@/lib/content';
import { origin, localeTags } from '@/lib/seo';
export default function sitemap(): MetadataRoute.Sitemap {
  const { products, articles } = published();
  const routes: { section?: Section; slug?: string }[] = [
    {},
    ...sections.map((section) => ({ section })),
    ...products.map((p) => ({ section: 'products' as const, slug: p.slug })),
    ...articles.map((a) => ({ section: 'news' as const, slug: a.slug })),
  ];
  return locales.flatMap((lang) =>
    routes.map((r) => ({
      url: origin + pathFor(lang, r.section, r.slug),
      alternates: {
        languages: {
          ...Object.fromEntries(
            locales.map((l) => [localeTags[l], origin + pathFor(l, r.section, r.slug)]),
          ),
          'x-default': origin + pathFor('vi', r.section, r.slug),
        },
      },
    })),
  );
}
