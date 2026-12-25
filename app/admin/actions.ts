'use server';

import { headers } from 'next/headers';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { enabled, login, logout, signedIn, siteURL } from '@/lib/session';
import { database } from '@/lib/database';
import { gallery, locales } from '@/lib/content';
import { blank, initial, kinds, save, type Entry } from '@/lib/catalog';

async function upload(file: File) {
  if (file.size > 3 * 1024 * 1024) return null;
  try {
    const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 20000000 });
    const { format } = await source.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) return null;
    return await source
      .rotate()
      .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    return null;
  }
}

export async function submit(data: FormData) {
  if (!enabled || (await headers()).get('origin') !== siteURL.origin)
    return { error: 'Kiểm tra SITE_URL và nguồn truy cập.' };
  const field = (name: string) => String(data.get(name) ?? '').trim();
  const mode = field('mode');
  if (mode === 'login') {
    return (await login(field('token')))
      ? { url: '/admin' }
      : { error: 'Khóa sai hoặc quá nhiều lần thử. Thử lại sau một phút.' };
  }
  if (!(await signedIn()))
    return { error: 'Phiên đã hết hạn. Mở /admin ở tab mới và đăng nhập lại.' };
  if (mode === 'logout') {
    await logout();
    return { url: '/admin' };
  }
  const kind = kinds.find((value) => value === field('kind'));
  const slug = field('slug');
  const revision = Number(field('revision'));
  if (mode !== 'publish' && mode !== 'draft' && mode !== 'hide')
    return { error: 'Thao tác không hợp lệ.' };
  if (
    !kind ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    slug.length > 80 ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
  )
    return { error: 'Đường dẫn cần chữ thường không dấu, số và dấu gạch ngang.' };
  const seed = initial.some((e) => e.kind === kind && e.slug === slug);
  if (revision === 0 && seed && field('original') !== slug)
    return { error: 'Đường dẫn đã tồn tại.' };
  const entry: Entry = {
    kind,
    slug,
    image: field('image'),
    code: field('code'),
    title: blank(),
    summary: blank(),
    category: blank(),
    body: blank(),
  };
  if (kind === 'products' && (!entry.code || entry.code.length > 32))
    return { error: 'Nhập mã sản phẩm tối đa 32 ký tự.' };
  for (const lang of locales) {
    for (const key of ['title', 'summary', 'body', 'category'] as const) {
      if ((kind === 'gallery' && key !== 'title') || (key === 'category' && kind !== 'news'))
        continue;
      const value = field(key + '-' + lang).replace(/\r\n?/g, '\n');
      const max = { title: 160, summary: 500, body: 20000, category: 80 }[key];
      if (
        value.length > max ||
        (!value && (mode === 'publish' || (key === 'title' && lang === 'vi')))
      )
        return {
          error: `Kiểm tra trường ${key} (${lang}), tối đa ${max} ký tự. Cần đủ ba ngôn ngữ để đăng.`,
        };
      entry[key][lang] = value;
    }
  }
  const file = data.get('upload');
  let media: Buffer | null = null;
  if (file instanceof File && file.size) {
    media = await upload(file);
    if (!media) return { error: 'Ảnh phải là JPEG, PNG hoặc WebP, tối đa 3 MB và 20 megapixel.' };
    entry.image = '/media/' + createHash('sha256').update(media).digest('hex');
  } else if (
    !gallery.some((g) => g.image === entry.image) &&
    !(
      /^\/media\/[a-f0-9]{64}$/.test(entry.image) &&
      database().prepare('SELECT 1 FROM cms_media WHERE id=?').get(entry.image.slice(7))
    )
  ) {
    return { error: 'Chọn ảnh trong thư viện.' };
  }
  const db = database();
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!save(entry, revision, mode)) {
      db.exec('ROLLBACK');
      return {
        error: 'Đường dẫn trùng hoặc bản ghi đã thay đổi. Sao chép nội dung và tải lại trang.',
      };
    }
    if (media)
      db.prepare('INSERT OR IGNORE INTO cms_media VALUES(?,?)').run(entry.image.slice(7), media);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { url: `/admin?kind=${kind}&saved=${mode}` };
}
