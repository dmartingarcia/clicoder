import { describe, it, expect } from 'vitest';
import { buildTitle, buildDescription, buildAbout, chapterFor, firstVariant } from '@/lib/seo';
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

  it('mentions the chapter in the description only when its name is given', () => {
    expect(buildDescription('J45', entry, [], 'enfermedades del sistema respiratorio')).toContain(
      'capítulo de enfermedades del sistema respiratorio (J00-J99)'
    );
    expect(buildDescription('J45', entry, [])).not.toContain('capítulo');
  });

  describe('buildAbout con las frases reales en español', () => {
    const ES: Record<string, string> = {
      'cie10.about_parent': 'Dentro de {parent}.',
      'cie10.about_children_one': 'Se detalla en 1 subcódigo: {sample}.',
      'cie10.about_children_many':
        'Se detalla en {count} subcódigos: {sample}{more}. Para codificar se elige el que corresponda.',
      'cie10.about_more': ' y otros',
      'cie10.about_leaf': 'Es un código final, el nivel más específico: se usa tal cual para codificar.',
      'cie10.about_no_principal': 'No puede usarse como diagnóstico principal.',
      'cie10.about_poa_exempt': 'Está exento del indicador POA (presente al ingreso).',
      'cie10.about_gender_f': 'Solo se aplica a mujeres.',
      'cie10.about_gender_m': 'Solo se aplica a hombres.',
      'cie10.about_maternity': 'Se utiliza en el ámbito de la maternidad.',
      'cie10.about_chapter': 'Capítulo de {chapter} ({range}).',
      'cie10.chapter_4': 'enfermedades endocrinas, nutricionales y metabólicas',
      'cie10.chapter_10': 'enfermedades del sistema respiratorio',
      'cie10.chapter_13': 'enfermedades del sistema musculoesquelético y del tejido conectivo',
      'cie10.chapter_14': 'enfermedades del aparato genitourinario',
      'cie10.chapter_15': 'embarazo, parto y puerperio',
    };
    const tr = (key: string, vars?: Record<string, string | number>) => {
      const text = ES[key];
      if (text === undefined) throw new Error(`clave sin traducir en el test: ${key}`);
      return text.replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ''));
    };
    const dx = (code: string, description: string, metadata = {}): Cie10Result => ({
      code,
      description,
      type: 'diagnosis',
      metadata,
    });

    it('código final con padre: E11.9', () => {
      expect(
        buildAbout(
          'E11.9',
          dx('E11.9', 'Diabetes mellitus tipo 2 sin complicaciones'),
          { parent: { code: 'E11', description: 'Diabetes mellitus tipo 2' }, children: [] },
          tr
        )
      ).toBe(
        'Es un código final, el nivel más específico: se usa tal cual para codificar. ' +
          'Dentro de E11 (diabetes mellitus tipo 2). ' +
          'Capítulo de enfermedades endocrinas, nutricionales y metabólicas (E00-E99).'
      );
    });

    it('código con subcódigos: J45 enseña tres y avisa de que hay más', () => {
      const kids = ['2', '3', '4', '5'].map((n) => ({ code: `J45.${n}`, description: `Asma ${n}` }));
      expect(buildAbout('J45', dx('J45', 'Asma'), { parent: null, children: kids }, tr)).toBe(
        'Se detalla en 4 subcódigos: J45.2 (asma 2), J45.3 (asma 3), J45.4 (asma 4) y otros. ' +
          'Para codificar se elige el que corresponda. ' +
          'Capítulo de enfermedades del sistema respiratorio (J00-J99).'
      );
    });

    it('un solo subcódigo usa la frase en singular y no añade "y otros"', () => {
      const text = buildAbout(
        'J45',
        dx('J45', 'Asma'),
        { children: [{ code: 'J45.2', description: 'Asma leve' }] },
        tr
      );
      expect(text).toContain('Se detalla en 1 subcódigo: J45.2 (asma leve).');
      expect(text).not.toContain('y otros');
    });

    it('con tres subcódigos exactos no dice "y otros"', () => {
      const kids = ['2', '3', '4'].map((n) => ({ code: `J45.${n}`, description: null }));
      const text = buildAbout('J45', dx('J45', 'Asma'), { children: kids }, tr);
      expect(text).toContain('Se detalla en 3 subcódigos: J45.2, J45.3, J45.4. Para');
    });

    it('avisos de uso: no principal, POA, sexo y maternidad, cada uno solo si aplica', () => {
      const text = buildAbout(
        'O80',
        dx('O80', 'Parto', {
          no_principal: true,
          poa_exempt: true,
          exclusive_gender: 'F',
          maternity: true,
        }),
        {},
        tr
      );
      expect(text).toBe(
        'Es un código final, el nivel más específico: se usa tal cual para codificar. ' +
          'No puede usarse como diagnóstico principal. ' +
          'Está exento del indicador POA (presente al ingreso). ' +
          'Solo se aplica a mujeres. ' +
          'Se utiliza en el ámbito de la maternidad. ' +
          'Capítulo de embarazo, parto y puerperio (O00-O9Z).'
      );
      const sinAvisos = buildAbout(
        'E11.9',
        dx('E11.9', 'x', {
          no_principal: false,
          poa_exempt: false,
          exclusive_gender: '',
          maternity: false,
          adult: false,
        }),
        {},
        tr
      );
      expect(sinAvisos).not.toContain('No puede');
      expect(sinAvisos).not.toContain('POA');
      expect(sinAvisos).not.toContain('Solo se aplica');
      expect(sinAvisos).not.toContain('maternidad');
    });

    it('exclusivo de hombres', () => {
      const text = buildAbout('N47.1', dx('N47.1', 'Fimosis', { exclusive_gender: 'M' }), {}, tr);
      expect(text).toContain('Solo se aplica a hombres.');
      expect(text).not.toContain('mujeres');
    });

    it('un padre sin descripción no se menciona', () => {
      const text = buildAbout(
        'J45.2',
        dx('J45.2', 'Asma leve'),
        { parent: { code: 'J45', description: null } },
        tr
      );
      expect(text).not.toContain('Dentro de');
    });

    it('usa solo la primera variante de las descripciones con alternativas', () => {
      const text = buildAbout(
        'M92',
        dx('M92', 'Osteocondrosis'),
        { children: [{ code: 'M92.9', description: 'Osteocondrosis juvenil | Apofisitis juvenil NEOM' }] },
        tr
      );
      expect(text).toContain('M92.9 (osteocondrosis juvenil)');
      expect(text).not.toContain('NEOM');
    });

    it('no genera texto para procedimientos ni para códigos fuera de la CIE-10 de diagnósticos', () => {
      expect(buildAbout('0P8H0', { ...dx('0P8H0', 'x'), type: 'procedure' }, {}, tr)).toBeNull();
      expect(buildAbout('0P8H0', dx('0P8H0', 'x'), {}, tr)).toBeNull();
    });

    it('una categoría sin entrada en el catálogo solo lista sus subcódigos', () => {
      const text = buildAbout(
        'J40',
        null,
        { children: [{ code: 'J40.1', description: 'Bronquitis' }] },
        tr
      );
      expect(text).toBe(
        'Se detalla en 1 subcódigo: J40.1 (bronquitis). Capítulo de enfermedades del sistema respiratorio (J00-J99).'
      );
      expect(buildAbout('J4', null, {}, tr)).toBeNull();
    });
  });

  it('uses only the first variant of descriptions with alternatives', () => {
    expect(firstVariant('Asma leve | Asma leve NEOM')).toBe('Asma leve');
    const e = { ...entry, description: 'Asma leve | Asma leve NEOM' };
    expect(buildTitle('J45', e)).toBe('J45 Asma leve | CIE-10-ES');
    expect(buildDescription('J45', e, [])).not.toContain('NEOM');
  });
});
