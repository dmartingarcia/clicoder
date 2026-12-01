import type { Metadata } from 'next';
import Link from 'next/link';
import { ErrorShell } from '@/components/ErrorShell';
import { LandingSearch } from '@/components/landing/LandingSearch';

export const metadata: Metadata = { title: 'Página no encontrada', robots: { index: false } };

export default function NotFound() {
  return (
    <ErrorShell
      tag="Error 404 · Página no encontrada"
      title={
        <>
          Sin constantes <em>en esta página.</em>
        </>
      }
      lead="La dirección que buscas no existe o se ha movido. Lo más probable es un enlace antiguo o un error al escribirla."
      sheet={[
        ['Código', <b key="c">404</b>],
        ['Descripción', 'Página no encontrada'],
        ['Causa probable', 'Enlace antiguo o dirección mal escrita'],
        ['Pronóstico', 'Bueno, con tratamiento: volver al inicio o buscar un código'],
      ]}
      actions={
        <>
          <Link href="/" className="lp-pill lg">
            Volver al inicio →
          </Link>
          <Link href="/app" className="lp-link">
            Ir a la aplicación
          </Link>
        </>
      }
    >
      <LandingSearch />
    </ErrorShell>
  );
}
