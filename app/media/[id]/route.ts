import { database } from '@/lib/database';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{64}$/.test(id)) return new Response(null, { status: 404 });
  const bytes = database().prepare('SELECT image FROM cms_media WHERE id=?').get(id)?.image;
  if (!(bytes instanceof Uint8Array)) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public,max-age=31536000,immutable' },
  });
}
