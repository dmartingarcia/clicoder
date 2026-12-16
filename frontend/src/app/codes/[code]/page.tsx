import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCode, getChildren, getAncestorEntries, getTranslator } from '@/lib/cie10-server';
import {
  buildAbout,
  buildDescription,
  buildTitle,
  chapterFor,
  firstVariant,
  TYPE_LABEL_ES,
} from '@/lib/seo';
import { SITE_URL } from '@/lib/site';
import { CodeDetail } from '@/components/CodeDetail';

type Props = { params: Promise<{ code: string }> };

const normalize = (raw: string) => decodeURIComponent(raw).toUpperCase();

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = normalize((await params).code);
  const [entry, kids] = await Promise.all([getCode(code), getChildren(code)]);
  if (!entry && kids.children.length === 0) {
    return { title: 'Código no encontrado', robots: { index: false } };
  }
  const title = buildTitle(code, entry);
  const tr = await getTranslator('es');
  const ch = entry?.type === 'diagnosis' ? chapterFor(code) : null;
  const description = buildDescription(
    code,
    entry,
    kids.children,
    ch && tr ? tr(`cie10.chapter_${ch.id}`) : null
  );
  const url = `/codes/${code}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'article', locale: 'es_ES' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function CodePage({ params }: Props) {
  const code = normalize((await params).code);
  const [entry, kids, ancestors] = await Promise.all([
    getCode(code),
    getChildren(code),
    getAncestorEntries(code),
  ]);
  if (!entry && kids.children.length === 0) notFound();

  const tr = await getTranslator('es');
  const parent = ancestors.length > 0 ? ancestors[ancestors.length - 1] : null;
  const siblings = parent
    ? (await getChildren(parent.code).catch(() => ({ children: [] }))).children
        .filter((c) => c.code !== code)
        .slice(0, 8)
        .map((c) => ({ code: c.code, description: c.description ?? null }))
    : [];

  const url = `${SITE_URL}/codes/${code}`;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'MedicalCode',
      name: entry ? firstVariant(entry.description) : `Categoría ${code}`,
      codeValue: code,
      codingSystem: 'CIE-10-ES',
      url,
      ...(entry ? { description: `${TYPE_LABEL_ES[entry.type]} CIE-10 ${code}` } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [...ancestors.map((a) => a.code), code].map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c,
        item: `${SITE_URL}/codes/${c}`,
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        // '<' escapado para que el contenido no pueda cerrar la etiqueta <script>
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <CodeDetail
        code={code}
        entry={entry}
        initialChildren={kids.children}
        ancestors={ancestors}
        about={
          tr
            ? buildAbout(
                code,
                entry,
                {
                  parent,
                  children: kids.children.map((c) => ({
                    code: c.code,
                    description: c.description ?? null,
                  })),
                },
                tr
              )
            : null
        }
        related={siblings}
      />
    </>
  );
}
