import { describe, it, expect } from 'vitest';
import { buildTitle, buildDescription } from '@/lib/seo';
import type { Cie10Child, Cie10Result } from '@/lib/cie10';

const entry: Cie10Result = { code: 'J45', description: 'Asma', type: 'diagnosis', metadata: {} };
const kid = (code: string, description: string | null): Cie10Child => ({
  code,
  description: description as string,
  type: 'diagnosis',
  metadata: {},
  is_virtual: description === null,
});

describe('seo', () => {
  it('builds title with code and description', () => {
    expect(buildTitle('J45', entry)).toBe('J45 · Asma – Código CIE-10');
  });

  it('falls back to Categoría for virtual codes and truncates long descriptions', () => {
    expect(buildTitle('J4', null)).toBe('J4 · Categoría – Código CIE-10');
    const long = { ...entry, description: 'x'.repeat(200) };
    expect(buildTitle('J45', long).length).toBeLessThan(90);
  });

  it('describes subcodes and stays within 160 chars', () => {
    const d = buildDescription('J45', entry, [
      kid('J45.2', 'Asma leve intermitente'),
      kid('J45.3', 'Asma leve persistente'),
      kid('J45.4', 'Asma moderada persistente'),
      kid('J45.5', 'Asma grave persistente'),
    ]);
    expect(d).toContain('Código CIE-10 J45: Asma.');
    expect(d).toContain('Incluye 4 subcódigos');
    expect(d.length).toBeLessThanOrEqual(160);
  });

  it('omits subcodes sentence for leaves', () => {
    expect(buildDescription('J45.2', entry, [])).not.toContain('Incluye');
  });
});
