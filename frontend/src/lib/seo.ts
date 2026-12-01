import type { Cie10Child, Cie10Result } from '@/lib/cie10';

export const TYPE_LABEL_ES = {
  diagnosis: 'Diagnóstico',
  procedure: 'Procedimiento',
  chemical: 'Sustancia química',
} as const;

const truncate = (s: string, max: number) =>
  s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;

export function buildTitle(code: string, entry: Cie10Result | null): string {
  const desc = entry?.description ? truncate(entry.description, 60) : 'Categoría';
  return `${code} · ${desc} – Código CIE-10`;
}

export function buildDescription(
  code: string,
  entry: Cie10Result | null,
  children: Cie10Child[]
): string {
  const parts = [`Código CIE-10 ${code}${entry ? `: ${entry.description}` : ''}.`];
  if (entry) parts.push(`${TYPE_LABEL_ES[entry.type] ?? 'Código'}.`);
  if (children.length > 0) {
    const sample = children
      .filter((c) => c.description)
      .slice(0, 3)
      .map((c) => `${c.code} ${c.description!.toLowerCase()}`)
      .join(', ');
    parts.push(`Incluye ${children.length} subcódigos${sample ? `: ${sample}` : ''}…`);
  }
  return truncate(parts.join(' '), 160);
}
