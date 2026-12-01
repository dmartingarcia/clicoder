'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ErrorShell } from '@/components/ErrorShell';
import { LandingSearch } from '@/components/landing/LandingSearch';

export default function CodeNotFound() {
  const code = decodeURIComponent(usePathname().split('/').pop() ?? '').toUpperCase();
  return (
    <ErrorShell
      tag="Código no encontrado"
      title={
        <>
          Este código <em>no figura en la clasificación.</em>
        </>
      }
      lead={
        <>
          No hemos encontrado <span className="lp-mono">{code}</span> en la CIE-10-ES. Puede que
          haya un error al escribirlo o que pertenezca a otra edición.
        </>
      }
      sheet={[
        ['Código buscado', <b key="c">{code}</b>],
        ['Diagnóstico', 'No existe en el catálogo'],
        ['Diferencial', 'Errata, o código de otra versión de la CIE-10'],
        ['Tratamiento', 'Buscar por código o por palabra'],
      ]}
      actions={
        <Link href="/" className="lp-link">
          Volver al inicio
        </Link>
      }
    >
      <LandingSearch />
    </ErrorShell>
  );
}
