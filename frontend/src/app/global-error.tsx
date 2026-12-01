'use client';

/** Último recurso: falla el propio layout raíz, así que no se puede depender de nada de la app. */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          background: '#f3f5ff',
          color: '#0d1030',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <main
          id="contenido"
          style={{ maxWidth: 640, margin: '0 auto', padding: '96px 28px', lineHeight: 1.55 }}
        >
          <p
            style={{
              font: '500 12px ui-monospace, monospace',
              letterSpacing: '.08em',
              color: '#646a8f',
            }}
          >
            ERROR 500 · FALLO GRAVE
          </p>
          <h1
            style={{
              fontFamily: 'Georgia, serif',
              fontWeight: 400,
              fontSize: 46,
              lineHeight: 1.05,
              margin: '8px 0 16px',
            }}
          >
            Algo ha fallado de nuestro lado.
          </h1>
          <p style={{ color: '#3a4068', fontSize: 18 }}>
            Ha ocurrido un error grave y no hemos podido cargar la aplicación. Reintenta en unos
            instantes.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 18,
              background: '#0d1030',
              color: '#fff',
              border: 0,
              borderRadius: 99,
              padding: '14px 24px',
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
