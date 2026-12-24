'use client';

import type {ReactNode} from 'react';

export default function MobileMenu({icon, children}: {icon: ReactNode; children: ReactNode}) {
  return (
    <details className="mobile-nav" onKeyDown={event => {
      if (event.key === 'Escape') {
        event.currentTarget.open = false;
        event.currentTarget.querySelector('summary')?.focus();
      }
    }}>
      <summary aria-label="Menu">{icon}</summary>
      <nav onClick={event => {
        if (event.target instanceof Element && event.target.closest('a')) {
          const menu = event.currentTarget.closest('details');
          if (menu) menu.open = false;
        }
      }}>{children}</nav>
    </details>
  );
}
