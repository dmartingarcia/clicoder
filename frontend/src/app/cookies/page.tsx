import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Política de cookies',
  description: 'Qué cookies y almacenamiento local usa Clicoder.',
  alternates: { canonical: '/cookies' },
};

export default function Cookies() {
  return (
    <LegalPage title="Política de cookies">
      <h2>Resumen</h2>
      <p>
        Clicoder <strong>no usa cookies de seguimiento, analíticas ni publicitarias</strong>. Solo
        usamos cookies y almacenamiento local técnicos, estrictamente necesarios para que el
        servicio funcione, y por eso no necesitan tu consentimiento.
      </p>

      <h2>Qué usamos</h2>
      <div
        className="lp-tablewrap"
        tabIndex={0}
        role="region"
        aria-label="Cookies y almacenamiento local"
      >
        <table>
          <caption className="lp-sr">Cookies y almacenamiento local de Clicoder</caption>
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col">Tipo</th>
              <th scope="col">Para qué</th>
              <th scope="col">Duración</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">
                <code>cie10_session</code>
              </th>
              <td>Cookie propia</td>
              <td>
                Mantiene tu sesión y permite aplicar el límite de uso de usuarios identificados.
              </td>
              <td>1 hora, o hasta que cierres sesión</td>
            </tr>
            <tr>
              <th scope="row">
                <code>cie10_auth</code>
              </th>
              <td>Almacenamiento local</td>
              <td>Guarda tu sesión y tus datos básicos de usuario en el navegador.</td>
              <td>Hasta que cierres sesión</td>
            </tr>
            <tr>
              <th scope="row">
                <code>cie10_locale</code>
              </th>
              <td>Almacenamiento local</td>
              <td>Recuerda el idioma de la interfaz.</td>
              <td>Hasta que lo borres</td>
            </tr>
            <tr>
              <th scope="row">
                <code>cie10_translations_*</code>
              </th>
              <td>Almacenamiento local</td>
              <td>Guarda las traducciones de la interfaz para que cargue más rápido.</td>
              <td>Hasta que lo borres</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Cloudflare, que protege el sitio, puede establecer cookies técnicas de seguridad (por
        ejemplo <code>__cf_bm</code>) para distinguir el tráfico legítimo del automatizado.
      </p>

      <h2>Cómo eliminarlas</h2>
      <p>
        Al cerrar sesión se borran <code>cie10_auth</code> y <code>cie10_session</code>. Puedes
        borrar el resto desde los ajustes de tu navegador, en la sección de datos de sitios o
        cookies. Si bloqueas las cookies técnicas, no podrás iniciar sesión.
      </p>

      <h2>Más información</h2>
      <p>
        El tratamiento de tus datos personales se explica en la{' '}
        <Link href="/privacidad">política de privacidad</Link>. Para cualquier duda, escribe a{' '}
        <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>
    </LegalPage>
  );
}
