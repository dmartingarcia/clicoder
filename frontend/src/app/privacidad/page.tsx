import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Cómo trata Clicoder tus datos personales y qué derechos tienes.',
  alternates: { canonical: '/privacidad' },
};

export default function Privacidad() {
  return (
    <LegalPage title="Política de privacidad">
      <h2>Responsable del tratamiento</h2>
      <p>
        {LEGAL.titular} ({LEGAL.sitio}). Contacto para cualquier cuestión sobre tus datos:{' '}
        <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>

      <h2>Qué datos tratamos</h2>
      <ul>
        <li>
          <strong>Cuenta:</strong> nombre, apellidos, nombre de usuario, correo electrónico, idioma
          y contraseña, que se guarda cifrada con un hash irreversible (bcrypt).
        </li>
        <li>
          <strong>Contenido:</strong> los informes que adjuntas, las conversaciones, los códigos
          propuestos y tus decisiones de validar o rechazar, con sus motivos y fechas.
        </li>
        <li>
          <strong>Técnicos:</strong> dirección IP y datos de conexión, para la seguridad del
          servicio y para limitar el uso automatizado.
        </li>
      </ul>
      <p>Navegar y buscar en el catálogo no requiere cuenta y no te pide ningún dato personal.</p>

      <h2>Datos de salud</h2>
      <p>
        <strong>No introduzcas datos que identifiquen a pacientes.</strong> Anonimiza los informes
        antes de adjuntarlos. Si incluyes información sanitaria identificable, eres responsable de
        contar con la base legitimadora para hacerlo.
      </p>

      <h2>Para qué y con qué base jurídica</h2>
      <ul>
        <li>
          <strong>Prestar el servicio</strong> (cuenta, análisis de informes, historial y registro
          de decisiones): tu consentimiento al registrarte, art. 6.1.a del RGPD.
        </li>
        <li>
          <strong>Correos del servicio</strong> (confirmar la cuenta, restablecer la contraseña):
          necesarios para prestar el servicio que solicitas.
        </li>
        <li>
          <strong>Seguridad y prevención del abuso:</strong> interés legítimo, art. 6.1.f del RGPD.
        </li>
      </ul>
      <p>
        No usamos tus datos para publicidad ni los cedemos a terceros con fines comerciales. No hay
        decisiones automatizadas con efectos sobre ti: la IA sugiere códigos y la decisión es
        siempre de la persona usuaria.
      </p>

      <h2>Quién más accede a los datos</h2>
      <p>Usamos proveedores técnicos que tratan datos por nuestra cuenta:</p>
      <ul>
        <li>Cloudflare, para la red y la protección del sitio.</li>
        <li>Mailjet, para el envío de correos del servicio.</li>
        <li>Sentry, para la monitorización de errores.</li>
      </ul>
      <p>
        Cuando alguno de ellos trate datos fuera del Espacio Económico Europeo, se apoya en las
        garantías que prevé el RGPD, como las cláusulas contractuales tipo o una decisión de
        adecuación.
      </p>

      <h2>Cuánto tiempo los conservamos</h2>
      <p>
        Mientras mantengas tu cuenta. Las conversaciones que eliminas pasan antes por una papelera.
        Si eliminas tu cuenta, se borran tu perfil y todas tus conversaciones, informes y decisiones
        de la aplicación.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes ejercer los derechos de acceso, rectificación, supresión, limitación, portabilidad y
        oposición:
      </p>
      <ul>
        <li>
          <strong>Acceso y portabilidad:</strong> exporta todos tus datos en formato JSON desde el
          menú lateral de la aplicación.
        </li>
        <li>
          <strong>Supresión:</strong> elimina una conversación o toda tu cuenta desde el menú
          lateral.
        </li>
        <li>
          <strong>Rectificación, limitación y oposición:</strong> escribe a{' '}
          <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </li>
      </ul>
      <p>
        Si consideras que no hemos tratado tus datos correctamente, puedes presentar una reclamación
        ante la Agencia Española de Protección de Datos (
        <a href="https://www.aepd.es" rel="noreferrer">
          www.aepd.es
        </a>
        ).
      </p>

      <h2>Seguridad</h2>
      <p>
        Las comunicaciones van cifradas con HTTPS, las contraseñas se guardan con hash y el acceso a
        los datos está restringido. Ninguna medida es infalible, y por eso insistimos en no incluir
        datos identificativos de pacientes.
      </p>

      <h2>Cookies y cambios</h2>
      <p>
        Solo usamos almacenamiento técnico necesario, como se explica en la{' '}
        <Link href="/cookies">política de cookies</Link>. Si esta política cambia, publicaremos aquí
        la nueva versión con su fecha.
      </p>
    </LegalPage>
  );
}
