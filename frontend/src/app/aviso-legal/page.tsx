import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Aviso legal',
  description: 'Titular, condiciones de uso y responsabilidad de Clicoder.',
  alternates: { canonical: '/aviso-legal' },
};

export default function AvisoLegal() {
  return (
    <LegalPage title="Aviso legal">
      <h2>Titular del sitio</h2>
      <p>
        El sitio web {LEGAL.sitio} es titularidad de {LEGAL.titular}. Puedes contactar en{' '}
        <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>

      <h2>Objeto</h2>
      <p>
        Clicoder es una herramienta de apoyo a la codificación CIE-10-ES. Propone diagnósticos a
        partir de informes clínicos en texto libre, que la persona usuaria valida o rechaza, y
        permite buscar y consultar el catálogo de la clasificación.
      </p>

      <h2>Condiciones de uso</h2>
      <ul>
        <li>
          Clicoder es una herramienta de apoyo. No sustituye el criterio clínico ni la revisión de
          un profesional de la codificación, y no constituye diagnóstico ni consejo médico.
        </li>
        <li>
          Las sugerencias pueden ser incorrectas. Cada código debe ser validado por una persona
          antes de usarse.
        </li>
        <li>
          No introduzcas datos que identifiquen a pacientes. Anonimiza el informe antes de adjuntarlo.
        </li>
        <li>
          No está permitido el acceso automatizado masivo a las fichas ni a la API, ni cualquier uso
          que perjudique el funcionamiento del servicio.
        </li>
      </ul>

      <h2>Propiedad intelectual</h2>
      <p>
        El diseño, los textos y el código del sitio pertenecen a su titular. Los códigos y
        descripciones de la CIE-10-ES proceden de la clasificación publicada por el Ministerio de
        Sanidad de España y se muestran con fines informativos y de apoyo; sus derechos corresponden
        a sus titulares.
      </p>

      <h2>Responsabilidad</h2>
      <p>
        El servicio se ofrece tal cual, sin garantía de disponibilidad continua ni de ausencia de
        errores. El titular no responde de los daños derivados de su uso, salvo en los casos en que
        la ley lo exija.
      </p>

      <h2>Protección de datos y cookies</h2>
      <p>
        El tratamiento de datos personales se describe en la{' '}
        <Link href="/privacidad">política de privacidad</Link> y el uso de cookies en la{' '}
        <Link href="/cookies">política de cookies</Link>.
      </p>

      <h2>Legislación aplicable</h2>
      <p>
        Este aviso se rige por la legislación española. Para cualquier controversia serán
        competentes los juzgados y tribunales que correspondan conforme a la ley.
      </p>

      <h2>Modificaciones</h2>
      <p>
        El titular puede modificar este aviso. La versión vigente es la publicada en esta página,
        con su fecha de actualización.
      </p>
    </LegalPage>
  );
}
