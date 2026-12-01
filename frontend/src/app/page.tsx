import type { Metadata } from 'next';
import Link from 'next/link';
import { FAQ } from '@/lib/faq';
import { serif } from '@/lib/fonts';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { LandingSearch } from '@/components/landing/LandingSearch';
import { HeaderCta } from '@/components/landing/HeaderCta';
import './landing.css';

const TITLE = 'Clicoder · Códigos CIE-10 a partir de tus informes clínicos';
const DESCRIPTION =
  'Pega un informe clínico y obtén códigos CIE-10-ES sugeridos que tú validas o rechazas, con historial auditado. Busca y navega el catálogo completo, sin registrarte.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/', type: 'website', locale: 'es_ES' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'es',
    description: DESCRIPTION,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  },
];

export default function Landing() {
  return (
    <div className={`lp ${serif.variable}`}>
      <script
        type="application/ld+json"
        // '<' escapado para que el contenido no pueda cerrar la etiqueta <script>
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <a className="lp-skip" href="#contenido">
        Saltar al contenido
      </a>
      <div className="lp-w">
        <header className="lp-header">
          <Link href="/" className="lp-logo">
            <span className="lp-mk" aria-hidden />
            Clicoder
          </Link>
          <nav className="lp-nav" aria-label="Principal">
            <a className="h" href="#como-funciona">
              Cómo funciona
            </a>
            <a className="h" href="#catalogo">
              Catálogo
            </a>
            <a className="h" href="#buscar">
              Buscar
            </a>
            <a className="h" href="#preguntas">
              Preguntas
            </a>
            <HeaderCta />
          </nav>
        </header>
      </div>

      <main id="contenido">
        <div className="lp-w">
          <div className="lp-hero">
            <div>
              <h1>
                Del informe al código, <em>sin perder el criterio.</em>
              </h1>
              <p className="lp-lead">
                Pega la nota clínica. Te proponemos códigos CIE-10-ES; tú decides cuáles valen, y de
                cada decisión queda constancia.
              </p>
              <div className="lp-cta">
                <Link href="/app" prefetch={false} className="lp-pill lg">
                  Probar con un informe →
                </Link>
                <a href="#buscar" className="lp-link">
                  Buscar un código
                </a>
              </div>
            </div>
            <div>
              <div className="lp-note">
                <div className="lp-tag">
                  <span>Informe · urgencias</span>
                  <span>3 códigos</span>
                </div>
                <p>
                  Varón de 68 años, fumador, que acude por <mark>disnea de esfuerzo</mark>
                  <sup>1</sup> y tos productiva de tres semanas. Antecedentes de{' '}
                  <mark>hipertensión arterial</mark>
                  <sup>2</sup> y <mark>diabetes mellitus tipo 2</mark>
                  <sup>3</sup> en tratamiento.
                </p>
                <div className="lp-row">
                  <i>1</i>
                  <b>R06.09</b>
                  <span>Otras disneas</span>
                  <span className="s">VALIDADO</span>
                </div>
                <div className="lp-row">
                  <i>2</i>
                  <b>I10</b>
                  <span>Hipertensión esencial</span>
                  <span className="s">VALIDADO</span>
                </div>
                <div className="lp-row">
                  <i>3</i>
                  <b>E11.9</b>
                  <span>Diabetes mellitus tipo 2 sin complicaciones</span>
                  <span className="s r">RECHAZADO</span>
                </div>
              </div>
              <p className="lp-fine">Ejemplo ilustrativo, con datos ficticios.</p>
            </div>
          </div>

          <section className="lp-section" id="como-funciona">
            <div className="lp-idx">
              <h2 className="lp-idxh">01 — Cómo funciona</h2>
              <span>3 pasos</span>
            </div>
            <div className="lp-step">
              <div className="n" aria-hidden>
                1
              </div>
              <div>
                <h3>Pega el informe</h3>
                <p>
                  Texto libre, tal como lo escribes. Sin plantillas ni campos obligatorios:
                  urgencias, alta, evolución.
                </p>
              </div>
              <div className="lp-mini">
                <div className="lp-tag">Nuevo análisis</div>
                <div className="lp-ta">
                  Mujer de 54 años con dolor torácico opresivo de inicio brusco, irradiado a brazo
                  izquierdo
                  <span className="lp-caret" aria-hidden />
                </div>
              </div>
            </div>
            <div className="lp-step">
              <div className="n" aria-hidden>
                2
              </div>
              <div>
                <h3>Revisa lo que propone</h3>
                <p>
                  Cada código llega con su descripción, su jerarquía y un enlace a su ficha en el
                  catálogo.
                </p>
              </div>
              <div className="lp-mini">
                <div className="lp-tag">Códigos sugeridos</div>
                <div className="lp-chip">
                  <b>R07.89</b>
                  <em>Otro dolor torácico</em>
                  <span>R07</span>
                </div>
                <div className="lp-chip">
                  <b>I20.0</b>
                  <em>Angina inestable</em>
                  <span>I20</span>
                </div>
                <div className="lp-chip">
                  <b>R07.9</b>
                  <em>Dolor torácico no especificado</em>
                  <span>R07</span>
                </div>
              </div>
            </div>
            <div className="lp-step">
              <div className="n" aria-hidden>
                3
              </div>
              <div>
                <h3>Valida o rechaza</h3>
                <p>
                  Un clic para validar. Rechazar exige un motivo, para que la decisión se entienda
                  meses después.
                </p>
              </div>
              <div className="lp-mini">
                <div className="lp-tag">Rechazar I20.0</div>
                <div className="lp-reject">
                  <small>MOTIVO</small>
                  <div>
                    Sin evidencia de angina inestable en el informe; solo dolor de características
                    atípicas.
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="lp-dark" id="catalogo">
          <div className="lp-w">
            <div className="lp-idx">
              <span>02 — Catálogo</span>
              <span>CIE-10-ES</span>
            </div>
            <div className="lp-two">
              <div>
                <h2>Cada código, en su sitio.</h2>
                <p>
                  Entra en cualquier código y ve de dónde cuelga y qué hay debajo. Del capítulo a la
                  subcategoría, con diagnósticos, procedimientos y sustancias químicas en el mismo
                  catálogo.
                </p>
                <p>
                  <Link href="/codes/J45" prefetch={false} className="lp-link">
                    Ver un ejemplo: J45 Asma →
                  </Link>
                </p>
              </div>
              <nav
                className="lp-tree"
                aria-label="Jerarquía de J45 Asma: capítulo J, bloque J40–J47 y subcódigos"
              >
                <span className="l">
                  <Link href="/codes/J" prefetch={false} className="c">
                    J
                  </Link>{' '}
                  <span className="d">Aparato respiratorio</span>
                </span>
                <span className="l">
                  └ <span className="c">J40–J47</span>{' '}
                  <span className="d">Vías respiratorias inferiores</span>
                </span>
                <span className="l">
                  {' '}
                  └{' '}
                  <Link href="/codes/J45" prefetch={false} className="cur">
                    J45 Asma
                  </Link>
                </span>
                <span className="l">
                  {' '}
                  ├{' '}
                  <Link href="/codes/J45.2" prefetch={false} className="c">
                    J45.2
                  </Link>{' '}
                  <span className="d">leve intermitente</span>
                </span>
                <span className="l">
                  {' '}
                  ├{' '}
                  <Link href="/codes/J45.3" prefetch={false} className="c">
                    J45.3
                  </Link>{' '}
                  <span className="d">leve persistente</span>
                </span>
                <span className="l">
                  {' '}
                  ├{' '}
                  <Link href="/codes/J45.4" prefetch={false} className="c">
                    J45.4
                  </Link>{' '}
                  <span className="d">moderada persistente</span>
                </span>
                <span className="l">
                  {' '}
                  └{' '}
                  <Link href="/codes/J45.9" prefetch={false} className="c">
                    J45.9
                  </Link>{' '}
                  <span className="d">no especificada</span>
                </span>
              </nav>
            </div>
          </div>
        </div>

        <div className="lp-w">
          <section className="lp-section">
            <div className="lp-idx">
              <span>03 — Buscador</span>
              <span>sin registro</span>
            </div>
            <div className="lp-sec">
              <div>
                <h2>Busca por código o por palabra.</h2>
                <p>
                  Escribe <span className="lp-mono">J45</span> o simplemente «asma». Verás los
                  códigos que empiezan por lo que escribes o cuya descripción lo contiene, cada uno
                  con su ficha y su jerarquía.
                </p>
                <ul className="lp-list">
                  <li>
                    <b>Por código</b> — <span className="lp-mono">J45</span> lista todo lo que
                    cuelga de él
                  </li>
                  <li>
                    <b>Por palabra</b> — «hipertensión» encuentra las descripciones que la mencionan
                  </li>
                  <li>
                    <b>Sin cuenta</b> — el buscador y las fichas son públicos
                  </li>
                </ul>
              </div>
              <LandingSearch />
            </div>
          </section>

          <section className="lp-section">
            <div className="lp-idx">
              <span>04 — Auditoría</span>
              <span />
            </div>
            <div className="lp-sec">
              <div className="lp-mini lp-log">
                <div className="lp-tag">Historial · ejemplo</div>
                <div>
                  <time>10:42</time>
                  <span>
                    <b className="ok">VALIDADO</b> I10 Hipertensión esencial
                  </span>
                </div>
                <div>
                  <time>10:43</time>
                  <span>
                    <b className="no">RECHAZADO</b> E11.9 Diabetes mellitus tipo 2
                    <i>Motivo: el informe indica diabetes tipo 1.</i>
                  </span>
                </div>
                <div>
                  <time>10:51</time>
                  <span>
                    <b className="ok">VALIDADO</b> E10.9 Diabetes mellitus tipo 1
                  </span>
                </div>
              </div>
              <div>
                <h2>Cada decisión, con su motivo.</h2>
                <p>
                  Qué código se validó o rechazó, cuándo y por qué. Si alguien pregunta por qué un
                  informe se codificó así, la respuesta está en el historial.
                </p>
                <p>
                  Cada análisis es una conversación que puedes retomar, y las borradas pasan por una
                  papelera antes de eliminarse.
                </p>
              </div>
            </div>
          </section>

          <section className="lp-section">
            <div className="lp-idx">
              <span>05 — Idiomas</span>
              <span>5</span>
            </div>
            <div className="lp-sec">
              <div>
                <h2>Interfaz en cinco idiomas.</h2>
                <p>
                  Español, inglés, francés, italiano y alemán. Las descripciones de los códigos son
                  las oficiales de la CIE-10-ES, en español.
                </p>
              </div>
              <div className="lp-mini">
                <div className="lp-langs">
                  <span className="k">ES</span>
                  <span className="v">
                    <b>Validar</b> <span>· Rechazar · Nuevo análisis</span>
                  </span>
                  <span className="k">EN</span>
                  <span className="v">
                    <b>Validate</b> <span>· Reject · New analysis</span>
                  </span>
                  <span className="k">FR</span>
                  <span className="v">
                    <b>Valider</b> <span>· Rejeter · Nouvelle analyse</span>
                  </span>
                  <span className="k">IT</span>
                  <span className="v">
                    <b>Valida</b> <span>· Rifiuta · Nuova analisi</span>
                  </span>
                  <span className="k">DE</span>
                  <span className="v">
                    <b>Validieren</b> <span>· Ablehnen · Neue Analyse</span>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="lp-section">
            <div className="lp-idx">
              <h2 className="lp-idxh">06 — Para quién</h2>
              <span />
            </div>
            <div className="lp-who">
              <div>
                <h3>Médicos</h3>
                <p>Que codifican sus propios informes y quieren hacerlo rápido y con criterio.</p>
              </div>
              <div>
                <h3>Codificadores y documentalistas</h3>
                <p>Que revisan y necesitan trazabilidad de cada código asignado.</p>
              </div>
              <div>
                <h3>Estudiantes</h3>
                <p>Que aprenden la CIE-10 navegando su jerarquía y buscando por descripción.</p>
              </div>
            </div>
          </section>

          <section className="lp-section">
            <div className="lp-idx">
              <h2 className="lp-idxh">07 — Tus datos</h2>
              <span />
            </div>
            <dl className="lp-dl">
              <div>
                <dt>Tuyos, y de nadie más</dt>
                <dd>Los informes se asocian solo a tu cuenta.</dd>
              </div>
              <div>
                <dt>Los exportas</dt>
                <dd>Descarga todo lo que hay en tu cuenta cuando quieras.</dd>
              </div>
              <div>
                <dt>Los borras</dt>
                <dd>Elimina tu cuenta y sus datos desde la propia aplicación.</dd>
              </div>
              <div>
                <dt>Datos clínicos</dt>
                <dd>
                  Te recomendamos no pegar datos identificativos del paciente: anonimiza el informe
                  antes.
                </dd>
              </div>
            </dl>
          </section>

          <section className="lp-section lp-faq" id="preguntas">
            <div className="lp-idx" style={{ marginBottom: 8 }}>
              <h2 className="lp-idxh">08 — Preguntas</h2>
              <span />
            </div>
            {FAQ.map(({ q, a }, i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </section>

          <section className="lp-big">
            <h2>
              Pega el próximo
              <br />
              informe.
            </h2>
            <Link href="/app" prefetch={false} className="lp-pill lg">
              Crear cuenta →
            </Link>
          </section>
        </div>
      </main>

      <footer className="lp-foot">
        <div className="lp-w">
          <span>
            © 2026 Clicoder · Herramienta de apoyo a la codificación.
            <br />
            No sustituye el criterio clínico ni constituye consejo médico.
          </span>
        </div>
      </footer>
    </div>
  );
}
