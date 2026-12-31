import { Suspense } from 'react';
import NavigationLoading from '@/components/navigation-loading';
import '@/components/navigation-loading.css';
import './admin.css';
export const metadata = { title: 'Quản trị nội dung', robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Suspense fallback={null}><NavigationLoading lang="vi" /></Suspense>
        {children}
      </body>
    </html>
  );
}
