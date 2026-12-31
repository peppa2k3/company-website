'use client';

import NextLink from 'next/link';
import { type ComponentProps, useRef } from 'react';
import { announceNavigation } from './navigation-loading';

/**
 * Delegate all routing to Next Link. Only onNavigate fires for an accepted
 * client-side navigation (not downloads, external or modifier-key clicks).
 */
export default function NavigationLink({
  onClick,
  onNavigate,
  ...props
}: ComponentProps<typeof NextLink>) {
  const destination = useRef<string | null>(null);
  return (
    <NextLink
      {...props}
      onClick={(event) => {
        destination.current = event.currentTarget.href;
        onClick?.(event);
      }}
      onNavigate={(event) => {
        let prevented = false;
        onNavigate?.({
          ...event,
          preventDefault() {
            prevented = true;
            event.preventDefault();
          },
        });
        if (!prevented && destination.current) announceNavigation(destination.current);
      }}
    />
  );
}
