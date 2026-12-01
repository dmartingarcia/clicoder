import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';
import { serif } from '@/lib/fonts';
import '@/app/landing.css';

type Pulse = 'flat' | 'irregular';

const PATHS: Record<Pulse, string> = {
  flat: 'M0 32 H520',
  irregular:
    'M0 32 H70 l8 -8 l8 8 H120 l8 -26 l10 52 l8 -26 H190 l6 14 l6 -30 l6 24 H250 l10 -6 l8 10 H330 l5 -18 l6 34 l5 -16 H420 l12 0',
};

interface Props {
  /** Etiqueta mono sobre el titular: "ERROR 404 · …". */
  tag: string;
  title: ReactNode;
  lead: ReactNode;
  pulse?: Pulse;
  /** Filas de la ficha clínica: [campo, valor]. */
  sheet?: [string, ReactNode][];
  actions?: ReactNode;
  children?: ReactNode;
}

/** Marco común de las páginas de error: la ficha clínica del fallo, con la estética de la landing. */
export function ErrorShell({ tag, title, lead, pulse = 'flat', sheet, actions, children }: Props) {
  return (
    <div className={`lp ${serif.variable}`}>
      <div className="lp-w">
        <header className="lp-header">
          <Link href="/" className="lp-logo">
            <Logo size={40} />
            Clicoder
          </Link>
        </header>
        <main id="contenido" className="lp-err">
          <p className="lp-tag" style={{ justifyContent: 'flex-start' }}>
            {tag}
          </p>
          <h1>{title}</h1>
          <svg className="lp-ecg" viewBox="0 0 560 64" aria-hidden focusable="false">
            <path d={PATHS[pulse]} />
            <circle cx={pulse === 'flat' ? 524 : 424} cy="32" r="4" />
          </svg>
          <p className="lp-lead">{lead}</p>
          {sheet && (
            <dl className="lp-sheet">
              {sheet.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {actions && <div className="lp-cta">{actions}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
