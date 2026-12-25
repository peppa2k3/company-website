export const dynamic = 'force-dynamic';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/content';
import { localeTags } from '@/lib/seo';
import '../globals.css';
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={localeTags[lang]}>
      <body>{children}</body>
    </html>
  );
}
