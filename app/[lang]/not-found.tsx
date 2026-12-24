'use client';

import {useParams} from 'next/navigation';
import {isLocale, pathFor, text, tr} from '@/lib/content';

export default function NotFound() {
  const {lang} = useParams<{lang: string}>();
  const locale = isLocale(lang) ? lang : 'vi';
  return <main className="container notfound">
    <h1>404</h1>
    <h2>{tr(text.notFound, locale)}</h2>
    <a className="btn btn-primary" href={pathFor(locale)}>{tr(text.home, locale)}</a>
  </main>;
}
