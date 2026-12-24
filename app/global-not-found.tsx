import './globals.css';
import {locales, pathFor, text, tr} from '@/lib/content';
import {localeTags} from '@/lib/seo';

export const metadata = {title: '404', robots: {index: false}};

// This static fallback is also used for unknown locales and deep links.
export default function GlobalNotFound() {
  return <html lang="vi-VN"><body>
    <main className="container notfound">
      <h1>404</h1>
      {locales.map(lang => <section key={lang} lang={localeTags[lang]}>
        <h2>{tr(text.notFound, lang)}</h2>
        <a className="text-link" href={pathFor(lang)}>{tr(text.home, lang)} →</a>
      </section>)}
    </main>
  </body></html>;
}
