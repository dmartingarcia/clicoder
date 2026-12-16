import { describe, it, expect } from 'vitest';
import { buildTitle, buildDescription, buildAbout, chapterFor } from '@/lib/seo';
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
    expect(buildTitle('J45', entry)).toBe('J45 Asma | CIE-10-ES');
  });

  it('falls back to Categoría for virtual codes and truncates long descriptions', () => {
    expect(buildTitle('J4', null)).toBe('J4 Categoría | CIE-10-ES');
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
    expect(d).toContain('Código CIE-10-ES J45: Asma.');
    expect(d).toContain('Incluye 4 subcódigos');
    expect(d.length).toBeLessThanOrEqual(160);
  });

  it('omits subcodes sentence for leaves', () => {
    expect(buildDescription('J45.2', entry, [])).not.toContain('Incluye');
  });

  it('maps codes to their chapter', () => {
    expect(chapterFor('E11.9')).toEqual({ id: 4, range: 'E00-E99' });
    expect(chapterFor('D55')?.range).toBe('D50-D89');
    expect(chapterFor('D10')?.range).toBe('C00-D49');
    expect(chapterFor('H66')?.id).toBe(8);
    expect(chapterFor('Z00')?.id).toBe(21);
    expect(chapterFor('U07')?.id).toBe(22);
    expect(chapterFor('0P8H0')).toBeNull();
  });

  it('mentions the chapter in the description and builds the about text for diagnoses only', () => {
    expect(buildDescription('J45', entry, [], 'enfermedades del sistema respiratorio')).toContain(
      'capítulo de enfermedades del sistema respiratorio (J00-J99)'
    );
    expect(buildDescription('J45', entry, [])).not.toContain('capítulo');
    expect(buildAbout('J45', entry)).toContain('capítulo de enfermedades del sistema respiratorio (J00-J99)');
    expect(buildAbout('0P8H0', { ...entry, code: '0P8H0', type: 'procedure' })).toBeNull();
  });

  it('builds an about text from the code own data, through the translator', () => {
    const tr = (key: string, vars?: Record<string, string | number>) =>
      `${key}${vars ? JSON.stringify(vars) : ''}`;
    const t = buildAbout(
      'J45',
      { ...entry, metadata: { pediatric: true, adult: true } },
      {
        parent: { code: 'J4', description: 'Enfermedades crónicas' },
        children: [
          { code: 'J45.2', description: 'Asma leve' },
          { code: 'J45.3', description: null },
        ],
      },
      tr
    );
    expect(t).toContain('cie10.about_intro{"code":"J45","description":"Asma"}');
    expect(t).toContain('cie10.about_parent{"parent":"J4 (enfermedades crónicas)"}');
    expect(t).toContain('"count":2,"sample":"J45.2 (asma leve), J45.3","more":""');
    expect(t).toContain('cie10.pediatric, cie10.adult');
    expect(t).toContain('cie10.chapter_10');
  });

  it('marks leaf codes and skips procedures', () => {
    const tr = (key: string) => key;
    expect(buildAbout('J45.2', entry, {}, tr)).toContain('cie10.about_leaf');
    expect(buildAbout('0P8H0', { ...entry, code: '0P8H0', type: 'procedure' }, {}, tr)).toBeNull();
  });
});
