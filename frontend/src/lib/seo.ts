import type { Cie10Child, Cie10Result } from '@/lib/cie10';

export const TYPE_LABEL_ES = {
  diagnosis: 'Diagnóstico',
  procedure: 'Procedimiento',
  chemical: 'Sustancia química',
} as const;

const CHAPTERS: { from: string; to: string }[] = [
  { from: 'A00', to: 'B99' },
  { from: 'C00', to: 'D49' },
  { from: 'D50', to: 'D89' },
  { from: 'E00', to: 'E99' },
  { from: 'F00', to: 'F99' },
  { from: 'G00', to: 'G99' },
  { from: 'H00', to: 'H59' },
  { from: 'H60', to: 'H95' },
  { from: 'I00', to: 'I99' },
  { from: 'J00', to: 'J99' },
  { from: 'K00', to: 'K95' },
  { from: 'L00', to: 'L99' },
  { from: 'M00', to: 'M99' },
  { from: 'N00', to: 'N99' },
  { from: 'O00', to: 'O9Z' },
  { from: 'P00', to: 'P99' },
  { from: 'Q00', to: 'Q99' },
  { from: 'R00', to: 'R99' },
  { from: 'S00', to: 'T99' },
  { from: 'V00', to: 'Y99' },
  { from: 'Z00', to: 'Z99' },
  { from: 'U00', to: 'U99' },
];

export type Translate = (key: string, vars?: Record<string, string | number>) => string;

export function chapterFor(code: string): { id: number; range: string } | null {
  const cat = code.toUpperCase().slice(0, 3);
  if (!/^[A-Z]\d[0-9A-Z]$/.test(cat)) return null;
  const idx = CHAPTERS.findIndex((c) => cat >= c.from && cat <= c.to);
  if (idx < 0) return null;
  return { id: idx + 1, range: `${CHAPTERS[idx].from}-${CHAPTERS[idx].to}` };
}

export interface RelatedCode {
  code: string;
  description: string | null;
}

export interface AboutContext {
  parent?: RelatedCode | null;
  children?: RelatedCode[];
}

export const firstVariant = (s: string) => s.split(' | ')[0].trim();

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const label = (c: RelatedCode) =>
  c.description ? `${c.code} (${lower(firstVariant(c.description))})` : c.code;

export function buildAbout(
  code: string,
  entry: Cie10Result | null,
  ctx: AboutContext,
  tr: Translate
): string | null {
  if (entry?.type && entry.type !== 'diagnosis') return null;
  const ch = chapterFor(code);
  if (!ch) return null;
  const parts: string[] = [];
  const kids = ctx.children ?? [];
  const sample = kids.slice(0, 3).map(label).join(', ');
  if (kids.length === 1) parts.push(tr('cie10.about_children_one', { sample }));
  else if (kids.length > 1)
    parts.push(
      tr('cie10.about_children_many', {
        count: kids.length,
        sample,
        more: kids.length > 3 ? tr('cie10.about_more') : '',
      })
    );
  else if (entry) parts.push(tr('cie10.about_leaf'));
  if (ctx.parent?.description) parts.push(tr('cie10.about_parent', { parent: label(ctx.parent) }));
  const meta = entry?.metadata ?? {};
  if (meta.no_principal === true) parts.push(tr('cie10.about_no_principal'));
  if (meta.poa_exempt === true) parts.push(tr('cie10.about_poa_exempt'));
  if (meta.exclusive_gender === 'F') parts.push(tr('cie10.about_gender_f'));
  if (meta.exclusive_gender === 'M') parts.push(tr('cie10.about_gender_m'));
  if (meta.maternity === true) parts.push(tr('cie10.about_maternity'));
  parts.push(tr('cie10.about_chapter', { chapter: tr(`cie10.chapter_${ch.id}`), range: ch.range }));
  return parts.join(' ');
}

const truncate = (s: string, max: number) =>
  s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;

export function buildTitle(code: string, entry: Cie10Result | null): string {
  const desc = entry?.description ? truncate(firstVariant(entry.description), 60) : 'Categoría';
  return `${code} ${desc} | CIE-10-ES`;
}

export function buildDescription(
  code: string,
  entry: Cie10Result | null,
  children: Cie10Child[],
  chapterName?: string | null
): string {
  const parts = [`Código CIE-10-ES ${code}${entry ? `: ${firstVariant(entry.description)}` : ''}.`];
  const ch = entry?.type === 'diagnosis' ? chapterFor(code) : null;
  if (entry) {
    parts.push(
      ch && chapterName
        ? `${TYPE_LABEL_ES[entry.type]} del capítulo de ${chapterName} (${ch.range}).`
        : `${TYPE_LABEL_ES[entry.type] ?? 'Código'}.`
    );
  }
  if (children.length > 0) {
    const sample = children
      .filter((c) => c.description)
      .slice(0, 3)
      .map((c) => `${c.code} ${firstVariant(c.description!).toLowerCase()}`)
      .join(', ');
    parts.push(`Incluye ${children.length} subcódigos${sample ? `: ${sample}` : ''}…`);
  }
  return truncate(parts.join(' '), 160);
}
