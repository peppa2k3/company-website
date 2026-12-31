'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const navigationEvent = 'company:navigation-start';
const showAfterMs = 140;
const timeoutMs = 15_000;
const slowCopy = {
  vi: { message: 'Trang tải lâu hơn bình thường.', retry: 'Tải lại trang' },
  en: { message: 'This page is taking longer than usual.', retry: 'Reload page' },
  zh: { message: '页面加载时间较长。', retry: '重新加载' },
} as const;

type Language = 'vi' | 'en' | 'zh';
const copy: Record<Language, string> = {
  vi: 'Đang tải trang…',
  en: 'Loading page…',
  zh: '正在加载页面…',
};

function localeOf(pathname: string | null): Language {
  const first = pathname?.split('/')[1];
  return first === 'en' || first === 'zh' ? first : 'vi';
}

function routeKey(pathname: string, search: string) {
  return (pathname.replace(/\/+$/, '') || '/') + '?' + new URLSearchParams(search).toString();
}

// Only actual public/admin document routes are tracked. Media, files, external
// protocols, and fragment-only changes are not new pages.
function internalPage(href: string): URL | null {
  try {
    const url = new URL(href, window.location.href);
    if (
      url.origin !== window.location.origin ||
      !['http:', 'https:'].includes(url.protocol) ||
      url.username || url.password ||
      !(url.pathname === '/' || /^\/(vi|en|zh|admin)(\/|$)/.test(url.pathname))
    ) return null;
    return url;
  } catch {
    return null;
  }
}

// Called only by the Next Link wrapper's onNavigate, after Next has accepted
// a same-tab navigation. No early capture listener guesses whether a click
// will be canceled.
export function announceNavigation(href: string) {
  const target = internalPage(href);
  if (!target || routeKey(target.pathname, target.search) === routeKey(location.pathname, location.search))
    return;
  window.dispatchEvent(new CustomEvent<string>(navigationEvent, { detail: target.href }));
}

function LoadingLabel({ lang }: { lang: Language }) {
  return <><span className="navigation-spinner" aria-hidden="true" />{copy[lang]}</>;
}

/**
 * Delayed, non-blocking indeterminate progress for route transitions. The
 * App Router's loading.tsx fallback is responsible for streamed content.
 * A route commit (path OR query), document lifecycle, or a bounded timeout
 * always clears the progress indicator.
 */
export default function NavigationLoading({ lang }: { lang: Language }) {
  const pathname = usePathname() ?? '';
  const searchParams = useSearchParams();
  const committed = routeKey(pathname, searchParams?.toString() ?? '');
  const routeRef = useRef(committed);
  const delay = useRef<number | undefined>(undefined);
  const deadline = useRef<number | undefined>(undefined);
  const showing = useRef(false);
  const [visible, setVisible] = useState(false);

  const clearTimers = useCallback(() => {
    if (delay.current !== undefined) window.clearTimeout(delay.current);
    if (deadline.current !== undefined) window.clearTimeout(deadline.current);
    delay.current = deadline.current = undefined;
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    showing.current = false;
    setVisible(false);
  }, [clearTimers]);

  const begin = useCallback(() => {
    if (deadline.current !== undefined) window.clearTimeout(deadline.current);
    if (!showing.current && delay.current === undefined) {
      delay.current = window.setTimeout(() => {
        delay.current = undefined;
        showing.current = true;
        setVisible(true);
      }, showAfterMs);
    }
    // Do not lock the page when the browser or network never finishes.
    deadline.current = window.setTimeout(finish, timeoutMs);
  }, [finish]);

  useEffect(() => {
    if (routeRef.current !== committed) {
      routeRef.current = committed;
      finish();
    }
  }, [committed, finish]);

  useEffect(() => {
    const onNavigate = (event: Event) => {
      const href = (event as CustomEvent<unknown>).detail;
      if (typeof href !== 'string') return;
      const target = internalPage(href);
      if (target && routeKey(target.pathname, target.search) !== routeRef.current) begin();
    };

    // Plain anchors (e.g. links on the CMS screen) can perform full document
    // navigation. Listen in the bubble phase so prevented/default-canceled
    // clicks and Next Links already handled via onNavigate are ignored.
    const onNativeClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey
      ) return;
      const element = event.target instanceof Element ? event.target : null;
      const anchor = element?.closest<HTMLAnchorElement>('a[href]');
      if (
        !anchor || anchor.hasAttribute('download') ||
        anchor.relList.contains('external') ||
        (anchor.target && anchor.target.toLowerCase() !== '_self')
      ) return;
      announceNavigation(anchor.href);
    };

    const onPopState = () => {
      const target = internalPage(location.href);
      // Hash-only history changes should not display a page-loading indicator.
      if (target && routeKey(target.pathname, target.search) !== routeRef.current) begin();
      else finish();
    };

    window.addEventListener(navigationEvent, onNavigate);
    document.addEventListener('click', onNativeClick);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pagehide', finish);
    // This also clears state on restoration from the back/forward cache.
    window.addEventListener('pageshow', finish);
    return () => {
      window.removeEventListener(navigationEvent, onNavigate);
      document.removeEventListener('click', onNativeClick);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pagehide', finish);
      window.removeEventListener('pageshow', finish);
      clearTimers();
      showing.current = false;
    };
  }, [begin, clearTimers, finish]);

  if (!visible) return null;
  return (
    <div className="navigation-progress" data-navigation-progress>
      <div className="navigation-progress-line" aria-hidden="true" />
      <div className="navigation-progress-label" role="status" aria-live="polite">
        <LoadingLabel lang={lang} />
      </div>
    </div>
  );
}

/** Real framework fallback; removed when the target route finishes streaming. */
export function NavigationSkeleton({ admin = false }: { admin?: boolean }) {
  const pathname = usePathname();
  const lang = admin ? 'vi' : localeOf(pathname);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 10_000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className={admin ? 'navigation-skeleton navigation-skeleton-admin' : 'navigation-skeleton'} data-navigation-skeleton>
      <div className="navigation-skeleton-label" role="status" aria-live="polite">
        <LoadingLabel lang={lang} />
      </div>
      {slow && <div className="navigation-skeleton-recovery">
        <span role="status">{slowCopy[lang].message}</span>
        <button type="button" onClick={() => location.reload()}>{slowCopy[lang].retry}</button>
      </div>}
      <div aria-hidden="true" className="navigation-skeleton-body">
        {!admin && <div className="navigation-skeleton-hero">
          <span className="navigation-skeleton-bone navigation-skeleton-kicker" />
          <span className="navigation-skeleton-bone navigation-skeleton-heading" />
          <span className="navigation-skeleton-bone navigation-skeleton-copy" />
        </div>}
        <div className="navigation-skeleton-content">
          <span className="navigation-skeleton-bone navigation-skeleton-subheading" />
          <div className="navigation-skeleton-grid">
            {[0, 1, 2].map((n) => <div className="navigation-skeleton-card" key={n}>
              {!admin && <span className="navigation-skeleton-bone navigation-skeleton-image" />}
              <span className="navigation-skeleton-bone navigation-skeleton-copy" />
              <span className="navigation-skeleton-bone navigation-skeleton-kicker" />
            </div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
