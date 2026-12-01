'use client';

import Link from 'next/link';
import { ErrorShell } from '@/components/ErrorShell';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorShell
      tag="Error 500 · Fallo del servidor"
      pulse="irregular"
      title={
        <>
          Algo ha fallado <em>de nuestro lado.</em>
        </>
      }
      lead="No es culpa tuya: ha habido un problema al preparar esta página. Puedes reintentarlo; si persiste, vuelve en unos minutos."
      sheet={[
        ['Código', <b key="c">500</b>],
        ['Descripción', 'Error interno del servidor'],
        ['Tratamiento', 'Reintentar; si persiste, esperar unos minutos'],
        ...(error.digest
          ? ([['Referencia', <b key="d">{error.digest}</b>]] as [string, React.ReactNode][])
          : []),
      ]}
      actions={
        <>
          <button
            type="button"
            className="lp-pill lg"
            onClick={reset}
            style={{ cursor: 'pointer', border: 0 }}
          >
            Reintentar
          </button>
          <Link href="/" className="lp-link">
            Volver al inicio
          </Link>
        </>
      }
    />
  );
}
