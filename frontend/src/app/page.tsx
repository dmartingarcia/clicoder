import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { FAQ } from '@/lib/faq';
import { serif } from '@/lib/fonts';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { HeaderCta } from '@/components/landing/HeaderCta';
import { LandingSearch } from '@/components/landing/LandingSearch';
import { Logo } from '@/components/Logo';
import './landing.css';

const TITLE = 'Clicoder · Codificación clínica CIE-10-ES con IA a partir de tus informes';
const DESCRIPTION =
  'Codificación clínica en España: adjunta un informe y obtén los diagnósticos CIE-10-ES sugeridos y un resumen. Tú validas cada código. Consulta el catálogo CIE-10-ES gratis, sin registrarte.';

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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <a className="lp-skip" href="#contenido">
        Saltar al contenido
      </a>

      <header className="lp-nav">
        <div className="lp-w lp-navin">
          <Link href="/" className="lp-logo">
            <Logo size={46} />
            Clicoder
          </Link>
          <nav className="lp-links" aria-label="Principal">
            <a href="#catalogo">Catálogo</a>
            <a href="#producto">Producto</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <div className="lp-navcta">
            <HeaderCta />
            <Link href="/app" prefetch={false} className="lp-btn p">
              Empezar ahora
            </Link>
          </div>
        </div>
      </header>

      <main id="contenido">
        <section className="lp-hero">
          <div className="lp-w">
            <span className="lp-badge">
              <b>CIE-10-ES</b>Análisis de informes con IA
            </span>
            <h1>
              Adjunta el informe.
              <br />
              <em>Recibe los códigos CIE&#8209;10.</em>
            </h1>
            <p className="lp-sub">
              Un asistente de IA analiza el texto libre, propone los diagnósticos CIE&#8209;10 y
              resume el informe. Tú validas o rechazas cada código, y todo queda registrado.
            </p>
            <div className="lp-cta">
              <Link href="/app" prefetch={false} className="lp-btn p lg">
                Empezar ahora →
              </Link>
              <a href="#catalogo" className="lp-btn o lg">
                Explorar el catálogo
              </a>
            </div>
            <p className="lp-fine">Tus datos son tuyos: expórtalos o elimínalos cuando quieras.</p>
            <div className="lp-shot">
              <div className="lp-frame">
                <div className="lp-bar">
                  <i />
                  <i />
                  <i />
                  <span>clicoder.app/app</span>
                </div>
                <div className="img">
                  <Image
                    src="/landing/informe.png"
                    width={1920}
                    height={1080}
                    priority
                    unoptimized
                    alt="Captura de la aplicación: un informe clínico analizado con tres diagnósticos propuestos, cada uno con su confianza y botones para validar o rechazar"
                  />
                  <div className="lp-fade" />
                </div>
              </div>
              <div className="lp-float a" aria-hidden>
                <div className="d" style={{ background: '#dcfce7', color: '#15803d' }}>
                  ✓
                </div>
                <div>
                  Validado<small>I10 · Hipertensión esencial</small>
                </div>
              </div>
              <div className="lp-float b" aria-hidden>
                <div className="d" style={{ background: '#e0e7ff', color: '#1d4fd0', width: 44 }}>
                  94%
                </div>
                <div>
                  Confianza<small>con los términos que la originan</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-sec" id="catalogo">
          <div className="lp-w">
            <div className="lp-head">
              <span className="lp-eyebrow">Catálogo</span>
              <h2>
                Toda la CIE&#8209;10&#8209;ES,
                <br />
                <em>a unas pulsaciones.</em>
              </h2>
              <p className="lp-lead">
                Diagnósticos y procedimientos, buscables por código o por palabra. Sin registrarte.
              </p>
            </div>
            <LandingSearch />
          </div>
        </section>

        <section className="lp-sec" id="producto">
          <div className="lp-w">
            <div className="lp-head">
              <span className="lp-eyebrow">Qué hace</span>
              <h2>
                Menos tiempo codificando.
                <br />
                <em>Más criterio clínico.</em>
              </h2>
              <p className="lp-lead">
                Una herramienta de apoyo pensada para quien codifica a diario.
              </p>
            </div>
            <div className="lp-bento">
              <div className="lp-card c7">
                <h3>Propone, con su porqué.</h3>
                <p>
                  Cada código se muestra con su índice de confianza, los términos del informe que lo
                  originan y su jerarquía. Validas con un clic o rechazas indicando el motivo.
                  Además, recibes un resumen del informe.
                </p>
                <div className="lp-vis lp-shotc">
                  <Image
                    src="/landing/codigos.png"
                    width={640}
                    height={320}
                    unoptimized
                    alt="Dos diagnósticos propuestos, con su confianza, los términos detectados y los botones Validar y Rechazar"
                  />
                </div>
              </div>
              <div className="lp-card c5 lp-dark">
                <h3>Consulta la jerarquía de cualquier código.</h3>
                <p>
                  Del capítulo a la subcategoría. Abre cualquier código y consulta a qué grupo
                  pertenece y qué códigos más específicos incluye.
                </p>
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
                    └ <span className="c">J40–J47</span>
                  </span>
                  <span className="l">
                    {'  '}└{' '}
                    <Link href="/codes/J45" prefetch={false} className="cur">
                      J45 Asma
                    </Link>
                  </span>
                  <span className="l">
                    {'    '}├{' '}
                    <Link href="/codes/J45.2" prefetch={false} className="c">
                      J45.2
                    </Link>{' '}
                    <span className="d">leve intermitente</span>
                  </span>
                  <span className="l">
                    {'    '}├{' '}
                    <Link href="/codes/J45.3" prefetch={false} className="c">
                      J45.3
                    </Link>{' '}
                    <span className="d">leve persistente</span>
                  </span>
                  <span className="l">
                    {'    '}└{' '}
                    <Link href="/codes/J45.9" prefetch={false} className="c">
                      J45.9
                    </Link>{' '}
                    <span className="d">no especificada</span>
                  </span>
                </nav>
              </div>
              <div className="lp-card c6">
                <h3>Todo queda registrado.</h3>
                <p>
                  Qué se validó o rechazó, cuándo y por qué. Cada análisis es una conversación que
                  puedes retomar.
                </p>
                <div className="lp-vis lp-log">
                  <p className="lp-tag">
                    <span>Historial · ejemplo</span>
                  </p>
                  <div>
                    <span className="lp-pillk ok">VALIDADO</span>
                    <span>I10 Hipertensión esencial</span>
                  </div>
                  <div>
                    <span className="lp-pillk no">RECHAZADO</span>
                    <span>
                      E11.9 Diabetes tipo 2<small>Motivo: el informe indica diabetes tipo 1.</small>
                    </span>
                  </div>
                  <div>
                    <span className="lp-pillk ok">VALIDADO</span>
                    <span>E10.9 Diabetes tipo 1</span>
                  </div>
                </div>
              </div>
              <div className="lp-card c6">
                <h3>Tus datos, tuyos.</h3>
                <p>Los informes se asocian solo a tu cuenta.</p>
                <ul className="lp-vis lp-data">
                  <li>
                    <Download size={20} aria-hidden />
                    Exporta todo lo que hay en tu cuenta
                  </li>
                  <li>
                    <Trash2 size={20} aria-hidden />
                    Elimina tu cuenta y sus datos cuando quieras
                  </li>
                  <li>
                    <ShieldCheck size={20} aria-hidden />
                    Anonimiza el informe antes de adjuntarlo
                  </li>
                </ul>
                <div className="lp-langs" aria-label="Idiomas de la interfaz">
                  <span>
                    <b>ES</b>Español
                  </span>
                  <span>
                    <b>EN</b>English
                  </span>
                  <span>
                    <b>FR</b>Français
                  </span>
                  <span>
                    <b>IT</b>Italiano
                  </span>
                  <span>
                    <b>DE</b>Deutsch
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-sec lp-band" id="como-funciona">
          <div className="lp-w">
            <div className="lp-head">
              <span className="lp-eyebrow">Cómo funciona</span>
              <h2>
                Tres pasos. <em>Tú al mando.</em>
              </h2>
            </div>
            <div className="lp-steps">
              <div className="lp-step">
                <span className="n" aria-hidden>
                  1
                </span>
                <h3>Adjunta el informe</h3>
                <p>
                  Texto libre, tal y como lo escribes, sin plantillas ni formatos especiales. El
                  análisis parte directamente de tu informe.
                </p>
              </div>
              <div className="lp-step">
                <span className="n" aria-hidden>
                  2
                </span>
                <h3>Revisa las propuestas</h3>
                <p>
                  Cada diagnóstico muestra un porcentaje orientativo de acierto y las palabras del
                  informe en las que se basa.
                </p>
              </div>
              <div className="lp-step">
                <span className="n" aria-hidden>
                  3
                </span>
                <h3>Valida o rechaza</h3>
                <p>
                  Valida cada código con un clic. Si lo rechazas, indica el motivo y quedará
                  guardado en tu historial.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-sec" id="preguntas">
          <div className="lp-w lp-faqgrid">
            <div className="lp-left">
              <span className="lp-eyebrow">Preguntas</span>
              <h2>
                Preguntas
                <br />
                <em>frecuentes.</em>
              </h2>
              <p className="lp-lead">Lo esencial antes de empezar.</p>
            </div>
            <div className="lp-faq">
              {FAQ.map(({ q, a }, i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div className="lp-w">
          <section className="lp-final">
            <h2>
              Empieza con tu <em>próximo informe.</em>
            </h2>
            <p>Crea tu cuenta, confirma tu correo y analiza tu primer informe.</p>
            <Link href="/app" prefetch={false} className="lp-btn p lg">
              Crear cuenta →
            </Link>
          </section>
        </div>
      </main>

      <footer className="lp-foot">
        <div className="lp-w">
          <div className="lp-fg">
            <div>
              <Link href="/" className="lp-logo" style={{ fontSize: 20 }}>
                <Logo size={34} />
                Clicoder
              </Link>
              <p style={{ maxWidth: 300, marginTop: 14 }}>
                Asistente de codificación CIE-10-ES para informes clínicos.
              </p>
            </div>
            <div>
              <p className="lp-fh">Producto</p>
              <a href="#como-funciona">Cómo funciona</a>
              <a href="#catalogo">Catálogo</a>
              <a href="#preguntas">Preguntas</a>
            </div>
            <div>
              <p className="lp-fh">Cuenta</p>
              <Link href="/app" prefetch={false}>
                Acceder
              </Link>
              <Link href="/app" prefetch={false}>
                Crear cuenta
              </Link>
            </div>
            <div>
              <p className="lp-fh">Legal</p>
              <Link href="/aviso-legal">Aviso legal</Link>
              <Link href="/privacidad">Privacidad</Link>
              <Link href="/cookies">Cookies</Link>
            </div>
          </div>
          <div className="lp-disc">
            <span>© 2026 Clicoder</span>
            <span>Herramienta de apoyo a la codificación. No sustituye el criterio clínico.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
