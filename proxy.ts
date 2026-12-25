import { NextResponse, type NextRequest } from 'next/server';
import { isLocale, sectionFor, products, articles } from '@/lib/content';
import { database } from '@/lib/database';

// A streamed notFound() can require JS to display its navigation. Route unknown
// localized paths to the static global 404 before streaming the page.
export function proxy(request: NextRequest) {
  const [, lang, section, slug] = request.nextUrl.pathname.split('/');
  if (!isLocale(lang)) return NextResponse.next();
  const kind = sectionFor(lang, section);
  if (kind && !slug) return NextResponse.next();
  if (kind === 'news' || kind === 'products') {
    const row = database()
      .prepare('SELECT live IS NOT NULL AS visible FROM cms_entries WHERE kind=? AND slug=?')
      .get(kind, slug);
    const visible = row
      ? row.visible === 1
      : (kind === 'news' ? articles : products).some((item) => item.slug === slug);
    if (visible) return NextResponse.next();
  }
  return NextResponse.rewrite(new URL('/errors/site/page/missing', request.url));
}

export const config = { matcher: ['/:lang(vi|en|zh)/:section', '/:lang(vi|en|zh)/:section/:slug'] };
