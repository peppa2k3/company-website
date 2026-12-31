import { enabled, signedIn } from '@/lib/session';
import { blank, kinds, records, type Entry, type Kind } from '@/lib/catalog';
import { database } from '@/lib/database';
import { gallery, locales, pathFor } from '@/lib/content';
import {getBranding} from '@/lib/branding';
import Form from './form';

const labels = {
  news: 'Tin tức',
  products: 'Sản phẩm',
  careers: 'Tuyển dụng',
  gallery: 'Thư viện ảnh',
};
const languages = { vi: 'Tiếng Việt', en: 'English', zh: '中文' };
const notices = new Map([
  ['draft', 'Đã lưu nháp.'],
  ['publish', 'Đã đăng lên website.'],
  ['hide', 'Đã gỡ khỏi website.'],
]);

function Editor({ entry, revision, live }: { entry: Entry; revision: number; live: boolean }) {
  const { kind, slug } = entry;
  const images = database().prepare('SELECT id FROM cms_media ORDER BY rowid DESC').all();
  return (
    <section className="panel">
      <a href={'/admin?kind=' + kind}>← {labels[kind]}</a>
      <h1>{slug ? 'Chỉnh sửa' : 'Tạo mới'}</h1>
      <Form>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="revision" value={revision} />
        <input type="hidden" name="original" value={slug} />
        <label>
          Đường dẫn ngắn
          <input
            name="slug"
            required
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            placeholder="vi-du"
            defaultValue={slug}
            readOnly={!!slug}
          />
        </label>
        {kind === 'products' && (
          <label>
            Mã sản phẩm
            <input name="code" required maxLength={32} defaultValue={entry.code} />
          </label>
        )}
        {kind !== 'careers' && (
          <>
            <div className="picker">
              {gallery.map((g) => (
                <label key={g.image}>
                  <input
                    type="radio"
                    name="image"
                    defaultChecked={entry.image === g.image}
                    value={g.image}
                  />
                  <img src={g.image} alt={g.alt.vi} />
                </label>
              ))}
              {images.map((row) => (
                <label key={String(row.id)}>
                  <input
                    type="radio"
                    name="image"
                    defaultChecked={entry.image === '/media/' + row.id}
                    value={'/media/' + row.id}
                  />
                  <img
                    loading="lazy"
                    src={'/media/' + row.id}
                    alt={'Ảnh ' + String(row.id).slice(0, 10)}
                  />
                </label>
              ))}
            </div>
            <label>
              Hoặc tải ảnh mới (JPEG, PNG, WebP ≤ 3 MB)
              <input name="upload" type="file" accept="image/jpeg,image/png,image/webp" />
            </label>
            <small>
              Ảnh có URL công khai ngay khi lưu, kể cả khi lưu nháp. Chỉ tải ảnh được phép công bố.
            </small>
          </>
        )}
        {kind === 'careers' && <input type="hidden" name="image" value="/images/people.webp" />}
        <p>Nhập tiêu đề tiếng Việt để lưu nháp. Điền đủ ba ngôn ngữ trước khi đăng.</p>
        {locales.map((lang) => (
          <section key={lang} lang={lang}>
            <h2>{languages[lang]}</h2>
            <label>
              {kind === 'gallery' ? 'Chú thích ảnh' : 'Tiêu đề'}
              <input
                name={'title-' + lang}
                defaultValue={entry.title[lang]}
                required={lang === 'vi'}
                maxLength={160}
              />
            </label>
            {kind === 'news' && (
              <label>
                Chuyên mục
                <input
                  name={'category-' + lang}
                  defaultValue={entry.category[lang]}
                  maxLength={80}
                />
              </label>
            )}
            {kind !== 'gallery' && (
              <>
                <label>
                  Tóm tắt
                  <textarea
                    rows={3}
                    name={'summary-' + lang}
                    defaultValue={entry.summary[lang]}
                    maxLength={500}
                  />
                </label>
                <label>
                  {kind === 'products' ? 'Mỗi dòng một đặc tính' : 'Nội dung'}
                  <textarea
                    rows={7}
                    name={'body-' + lang}
                    defaultValue={entry.body[lang]}
                    maxLength={20000}
                  />
                </label>
              </>
            )}
          </section>
        ))}
        <div className="actions">
          <button name="mode" value="draft">
            Lưu nháp
          </button>
          <button className="primary" name="mode" value="publish">
            Xuất bản
          </button>
          {live && (
            <button name="mode" value="hide">
              Gỡ bài
            </button>
          )}
        </div>
      </Form>
    </section>
  );
}

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const site=getBranding();
  if (!(await signedIn()))
    return (
      <main className="panel login">
        <strong>{site.name} / CMS</strong>
        <h1>Quản trị nội dung</h1>
        {enabled ? (
          <Form>
            <label>
              Khóa quản trị
              <input name="token" type="password" required autoComplete="current-password" />
            </label>
            <button className="primary" name="mode" value="login">
              Đăng nhập
            </button>
          </Form>
        ) : (
          <p>Chức năng quản trị chưa được bật.</p>
        )}
        <a href="/vi">← Về website</a>
      </main>
    );
  const kind: Kind = kinds.find((k) => k === query.kind) ?? 'news';
  const list = records(true)
    .map((row) => ({ ...row, entry: JSON.parse(row.draft) as Entry }))
    .filter((r) => r.entry.kind === kind);
  const selected = list.find((r) => r.entry.slug === query.edit);
  const fresh: Entry = {
    kind,
    slug: '',
    title: blank(),
    summary: blank(),
    body: blank(),
    category: blank(),
    image: gallery[0].image,
    code: '',
  };
  return (
    <main>
      <header>
        <strong>{site.name} / CMS</strong>
        <a href="/vi">Xem website ↗</a>
        <Form>
          <button name="mode" value="logout">
            Đăng xuất
          </button>
        </Form>
      </header>
      <nav>
        {kinds.map((k) => (
          <a key={k} aria-current={k === kind ? 'page' : undefined} href={'/admin?kind=' + k}>
            {labels[k]}
          </a>
        ))}
        <a href="/admin/settings">Thương hiệu & banner</a>
        <a href="/admin/seo">SEO từng trang</a>
        <a href="/admin/inquiries">Khách hàng</a>
      </nav>
      {selected || query.create === '1' ? (
        <Editor
          entry={selected?.entry ?? fresh}
          revision={selected?.revision ?? 0}
          live={!!selected?.live}
        />
      ) : (
        <>
          {notices.has(query.saved ?? '') && <p role="status">{notices.get(query.saved!)}</p>}
          <div className="row">
            <h1>
              {labels[kind]} · {list.length}
            </h1>
            <a className="primary" href={'/admin?kind=' + kind + '&create=1'}>
              + Tạo mới
            </a>
          </div>
          <section className="panel">
            {!list.length && <p>Chưa có nội dung. Chọn Tạo mới để bắt đầu.</p>}
            {list.map(({ entry, live, draft }) => (
              <article key={entry.slug}>
                {kind !== 'careers' && <img width="82" height="60" alt="" src={entry.image} />}
                <div>
                  <b>{entry.title.vi}</b>
                  <small>
                    {!live ? 'Bản nháp' : draft === live ? 'Đã đăng' : 'Có thay đổi chưa đăng'} ·{' '}
                    {entry.slug}
                  </small>
                </div>
                {live && (
                  <a
                    href={pathFor(
                      'vi',
                      kind,
                      kind === 'products' || kind === 'news' ? entry.slug : undefined,
                    )}
                  >
                    Xem
                  </a>
                )}
                <a href={'/admin?kind=' + kind + '&edit=' + entry.slug}>Sửa</a>
              </article>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
