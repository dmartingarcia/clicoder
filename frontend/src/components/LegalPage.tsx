import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';
import { LEGAL } from '@/lib/legal';
import { serif } from '@/lib/fonts';
import '@/app/landing.css';

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={`lp ${serif.variable}`}>
      <div className="lp-w">
        <header className="lp-header">
          <Link href="/" className="lp-logo">
            <Logo size={40} />
            Clicoder
          </Link>
        </header>
        <main id="contenido" className="lp-prose">
          <h1>{title}</h1>
          <p className="lp-upd">Última actualización: {LEGAL.actualizado}</p>
          {children}
          <nav className="lp-legalnav" aria-label="Documentos legales">
            <Link href="/aviso-legal">Aviso legal</Link>
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/cookies">Cookies</Link>
            <Link href="/">Volver al inicio</Link>
          </nav>
        </main>
      </div>
    </div>
  );
}
