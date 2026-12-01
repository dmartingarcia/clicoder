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

/** "Acceder" para visitantes; "Ir a la app" si ya hay sesión guardada. */
export function HeaderCta() {
  const loggedIn = useSyncExternalStore(subscribe, hasSession, () => false);
  return (
    <Link href="/app" className="lp-pill">
      {loggedIn ? 'Ir a la app' : 'Acceder'}
    </Link>
  );
}
