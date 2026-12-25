import { cache } from 'react';
import { database } from './database';
import { articles, products, gallery, label, type Locale } from './content';

export const kinds = ['news', 'products', 'careers', 'gallery'] as const;
export type Kind = (typeof kinds)[number];
export type Translation = Record<Locale, string>;
export type Entry = {
  kind: Kind;
  slug: string;
  image: string;
  code: string;
  title: Translation;
  summary: Translation;
  category: Translation;
  body: Translation;
};
export type RecordRow = { draft: string; live: string | null; revision: number };
export const blank = () => label('', '', '');
function lines(items: Translation[]) {
  const collect = (lang: Locale) => items.map((item) => item[lang]).join('\n');
  return label(collect('vi'), collect('en'), collect('zh'));
}
export const initial: Entry[] = [
  ...articles.map((a) => ({ ...a, kind: 'news' as const, code: '', body: lines(a.body) })),
  ...products.map((p) => ({
    kind: 'products' as const,
    slug: p.slug,
    image: p.image,
    code: p.code,
    title: p.name,
    summary: p.summary,
    category: blank(),
    body: lines(p.features),
  })),
  ...gallery.map((g) => ({
    kind: 'gallery' as const,
    slug: g.image.split('/').pop()!.split('.')[0],
    image: g.image,
    title: g.alt,
    code: '',
    summary: blank(),
    category: blank(),
    body: blank(),
  })),
];

// Untouched sample entries stay in source. A null live revision explicitly hides an entry.
export function records(admin: boolean) {
  const map = new Map(
    initial.map((entry) => {
      const json = JSON.stringify(entry);
      return [entry.kind + '/' + entry.slug, { draft: json, live: json, revision: 0 } as RecordRow];
    }),
  );
  const projection = admin ? 'draft,live,revision' : "'' AS draft,live,revision";
  const rows = database()
    .prepare('SELECT kind,slug,' + projection + ' FROM cms_entries ORDER BY modified DESC')
    .all();
  const added: RecordRow[] = [];
  for (const row of rows) {
    const key = row.kind + '/' + row.slug;
    const value: RecordRow = {
      draft: String(row.draft),
      live: row.live === null ? null : String(row.live),
      revision: Number(row.revision),
    };
    if (map.has(key)) map.set(key, value);
    else added.push(value);
  }
  return [...added, ...map.values()];
}
export const published = cache(() => {
  const entries = records(false).flatMap((row) =>
    row.live ? [JSON.parse(row.live) as Entry] : [],
  );
  return {
    products: entries.filter((e) => e.kind === 'products').map((e) => ({ ...e, name: e.title })),
    articles: entries.filter((e) => e.kind === 'news'),
    careers: entries.filter((e) => e.kind === 'careers'),
    gallery: entries.filter((e) => e.kind === 'gallery'),
  };
});

export function save(entry: Entry, revision: number, mode: 'publish' | 'draft' | 'hide') {
  const db = database();
  const json = JSON.stringify(entry);
  if (revision === 0) {
    const seed = initial.find((item) => item.kind === entry.kind && item.slug === entry.slug);
    const live = mode === 'publish' ? json : mode === 'draft' && seed ? JSON.stringify(seed) : null;
    return (
      db
        .prepare(
          'INSERT OR IGNORE INTO cms_entries(kind,slug,draft,live,revision,modified) VALUES(?,?,?,?,1,?)',
        )
        .run(entry.kind, entry.slug, json, live, Date.now()).changes === 1
    );
  }
  return (
    db
      .prepare(
        `UPDATE cms_entries SET draft=?,live=CASE ? WHEN 'draft' THEN live WHEN 'publish' THEN ? ELSE NULL END,
 revision=revision+1,modified=? WHERE kind=? AND slug=? AND revision=?`,
      )
      .run(json, mode, json, Date.now(), entry.kind, entry.slug, revision).changes === 1
  );
}
