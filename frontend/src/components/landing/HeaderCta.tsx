'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';

const subscribe = () => () => {};
const hasSession = () => {
  try {
    return Boolean(localStorage.getItem('cie10_auth'));
  } catch {
    return false;
  }
};

export function HeaderCta() {
  const loggedIn = useSyncExternalStore(subscribe, hasSession, () => false);
  return (
    <Link href="/app" prefetch={false} className="lp-btn g">
      {loggedIn ? 'Ir a la app' : 'Acceder'}
    </Link>
  );
}
