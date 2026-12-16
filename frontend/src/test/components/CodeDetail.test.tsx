import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../helpers';
import { CodeDetail } from '@/components/CodeDetail';
import type { Cie10Result } from '@/lib/cie10';

const dx = (code: string, metadata: Record<string, unknown> = {}): Cie10Result => ({
  code,
  description: 'Asma',
  type: 'diagnosis',
  metadata,
});

const FLAGS_OFF = {
  perinatal: false,
  pediatric: false,
  maternity: false,
  adult: false,
  exclusive_gender: '',
  no_principal: false,
  poa_exempt: false,
};

function renderDetail(
  entry: Cie10Result | null,
  extra: Partial<Parameters<typeof CodeDetail>[0]> = {}
) {
  return renderWithProviders(
    <CodeDetail
      code={entry?.code ?? 'J4'}
      entry={entry}
      initialChildren={[]}
      ancestors={[{ code: 'J', description: null }]}
      {...extra}
    />
  );
}

describe('CodeDetail: barra de letras', () => {
  it('muestra las 26 letras como enlaces y marca la del código actual', () => {
    renderDetail(dx('J45', FLAGS_OFF));
    const nav = screen.getByRole('navigation', { name: 'cie10.letters' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(26);
    expect(links[0]).toHaveTextContent('A');
    expect(links[0]).toHaveAttribute('href', '/codes/A');
    expect(links[25]).toHaveTextContent('Z');
    const active = links.filter((l) => l.getAttribute('aria-current') === 'true');
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveTextContent('J');
  });

  it('también sale en una categoría que no tiene entrada propia en el catálogo', () => {
    renderDetail(null);
    expect(screen.getByRole('navigation', { name: 'cie10.letters' })).toBeInTheDocument();
  });

  it('no sale en procedimientos', () => {
    renderDetail({ ...dx('0P8H0'), type: 'procedure', metadata: {} });
    expect(screen.queryByRole('navigation', { name: 'cie10.letters' })).not.toBeInTheDocument();
  });
});

describe('CodeDetail: grupos de edad', () => {
  it('con ninguno aplicable lista los cuatro con ✗ y avisa de que no hay grupo específico', () => {
    renderDetail(dx('J45', FLAGS_OFF));
    for (const key of ['perinatal', 'pediatric', 'maternity', 'adult']) {
      const row = screen.getByText(`cie10.${key}`).parentElement as HTMLElement;
      expect(row).toHaveTextContent('✗');
    }
    expect(screen.getByText('cie10.age_none')).toBeInTheDocument();
  });

  it('los que aplican salen con ✓, el resto con ✗, y desaparece el aviso', () => {
    renderDetail(dx('O80', { ...FLAGS_OFF, maternity: true }));
    expect(screen.getByText('cie10.maternity').parentElement).toHaveTextContent('✓');
    expect(screen.getByText('cie10.adult').parentElement).toHaveTextContent('✗');
    expect(screen.queryByText('cie10.age_none')).not.toBeInTheDocument();
  });

  it('el sexo exclusivo se muestra como Femenino/Masculino y no como F/M', () => {
    const { unmount } = renderDetail(dx('N80.00', { ...FLAGS_OFF, exclusive_gender: 'F' }));
    expect(screen.getByText('cie10.exclusive_gender').parentElement).toHaveTextContent(
      'cie10.gender_female'
    );
    unmount();
    renderDetail(dx('N47.1', { ...FLAGS_OFF, exclusive_gender: 'M' }));
    expect(screen.getByText('cie10.exclusive_gender').parentElement).toHaveTextContent(
      'cie10.gender_male'
    );
  });

  it('sin sexo exclusivo no sale la fila', () => {
    renderDetail(dx('J45', FLAGS_OFF));
    expect(screen.queryByText('cie10.exclusive_gender')).not.toBeInTheDocument();
  });

  it('POA y no principal solo salen cuando aplican', () => {
    renderDetail(dx('I25.83', { ...FLAGS_OFF, no_principal: true }));
    expect(screen.getByText('cie10.no_principal')).toBeInTheDocument();
    expect(screen.queryByText('cie10.poa_exempt')).not.toBeInTheDocument();
  });
});

describe('CodeDetail: tarjeta de texto y códigos relacionados', () => {
  it('pinta el texto recibido y los hermanos como enlaces a su ficha', () => {
    renderDetail(dx('J45', FLAGS_OFF), {
      about: 'Se detalla en 4 subcódigos.',
      related: [
        { code: 'J40', description: 'Bronquitis' },
        { code: 'J41', description: null },
      ],
    });
    expect(screen.getByText('Se detalla en 4 subcódigos.')).toBeInTheDocument();
    const j40 = screen.getByRole('link', { name: 'J40' });
    expect(j40).toHaveAttribute('href', '/codes/J40');
    expect(j40).toHaveAttribute('title', 'Bronquitis');
    expect(screen.getByRole('link', { name: 'J41' })).not.toHaveAttribute('title');
  });

  it('sin texto no pinta la tarjeta ni los enlaces', () => {
    renderDetail(dx('J45', FLAGS_OFF), {
      about: null,
      related: [{ code: 'J40', description: null }],
    });
    expect(screen.queryByRole('link', { name: 'J40' })).not.toBeInTheDocument();
  });

  it('sin hermanos pinta el texto y ninguna lista de chips', () => {
    renderDetail(dx('J45', FLAGS_OFF), { about: 'Texto.', related: [] });
    expect(screen.getByText('Texto.')).toBeInTheDocument();
    expect(screen.getByText('Texto.').closest('div')?.querySelector('ul')).toBeNull();
  });
});

describe('CodeDetail: cabecera según el tipo de entrada', () => {
  it.each([
    ['diagnosis', 'cie10.type_diagnosis'],
    ['procedure', 'cie10.type_procedure'],
    ['chemical', 'cie10.type_chemical'],
  ] as const)('un %s lleva la etiqueta %s', (type, etiqueta) => {
    renderDetail({ code: 'X1', description: 'Algo', type, metadata: {} });
    expect(screen.getByText(etiqueta)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('X1');
  });

  it('una categoría sin entrada propia muestra el código y "categoría"', () => {
    renderDetail(null, { code: 'J4' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('J4');
    expect(screen.getAllByText('cie10.category').length).toBeGreaterThan(0);
  });

  it('la ruta enlaza cada ancestro y marca el código actual', () => {
    renderDetail(dx('J45.20', FLAGS_OFF), {
      ancestors: [
        { code: 'J', description: null },
        { code: 'J45', description: 'Asma' },
      ],
    });
    const ruta = screen.getByRole('navigation', { name: 'Ruta' });
    expect(within(ruta).getByRole('link', { name: 'J45' })).toHaveAttribute('href', '/codes/J45');
    expect(within(ruta).getByText('J45.20')).toBeInTheDocument();
  });
});

describe('CodeDetail: procedimientos', () => {
  const proc: Cie10Result = {
    code: '0P8H0',
    description: 'Extirpación',
    type: 'procedure',
    metadata: {
      class_name: 'Médico-quirúrgica',
      subclass_name: 'Cirugía',
      procedure: 'Extirpación',
      localization: 'Fémur',
      approach: 'Abierto',
      device: 'Ninguno',
      calification: 'Sin calificador',
      gender: 'A',
      times_selected: 7,
      definition: 'Cortar una parte de una estructura',
    },
  };

  it('muestra los campos con sus valores y la definición', () => {
    renderDetail(proc);
    expect(screen.getByText('cie10.procedure_details')).toBeInTheDocument();
    expect(screen.getByText('cie10.class').parentElement).toHaveTextContent('Médico-quirúrgica');
    expect(screen.getByText('cie10.localization').parentElement).toHaveTextContent('Fémur');
    expect(screen.getByText('cie10.times_selected').parentElement).toHaveTextContent('7');
    expect(screen.getByText('cie10.definition')).toBeInTheDocument();
    expect(screen.getByText('Cortar una parte de una estructura')).toBeInTheDocument();
  });

  it('sin definición no pinta ese bloque y los campos vacíos no salen', () => {
    renderDetail({ ...proc, metadata: { class_name: 'Médico-quirúrgica' } });
    expect(screen.queryByText('cie10.definition')).not.toBeInTheDocument();
    expect(screen.queryByText('cie10.device')).not.toBeInTheDocument();
  });
});

describe('CodeDetail: sustancias químicas', () => {
  const quim: Cie10Result = {
    code: 'T36',
    description: 'Envenenamiento por penicilinas',
    type: 'chemical',
    metadata: {
      all_codes: ['T36.0X1A', 'T36.0X2A', 'T36.0X3A'],
      notes: 'Incluye derivados',
    },
    substances: ['Amoxicilina', 'Ampicilina'],
  };

  it('lista cada código de variante con su intención, en orden', () => {
    renderDetail(quim);
    expect(screen.getByText('cie10.variant_codes')).toBeInTheDocument();
    const enlace = screen.getByRole('link', { name: 'T36.0X2A' });
    expect(enlace).toHaveAttribute('href', '/codes/T36.0X2A');
    expect(enlace.parentElement).toHaveTextContent('cie10.chem_self_harm');
    expect(screen.getByRole('link', { name: 'T36.0X3A' }).parentElement).toHaveTextContent(
      'cie10.chem_assault'
    );
  });

  it('una variante más allá de las seis intenciones sale sin etiqueta', () => {
    renderDetail({
      ...quim,
      metadata: { all_codes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] },
    });
    expect(screen.getByRole('link', { name: 'G' }).parentElement?.textContent).toBe('G');
  });

  it('muestra las notas y las sustancias con su recuento', () => {
    renderDetail(quim);
    expect(screen.getByText('Incluye derivados')).toBeInTheDocument();
    expect(screen.getByText('cie10.substances (2)')).toBeInTheDocument();
    expect(screen.getByText('Amoxicilina')).toBeInTheDocument();
  });

  it('sin all_codes ni notas no revienta ni pinta variantes', () => {
    renderDetail({ ...quim, metadata: { algo: 1 }, substances: [] });
    expect(screen.queryByRole('link', { name: 'T36.0X1A' })).not.toBeInTheDocument();
    expect(screen.queryByText(/cie10\.substances/)).not.toBeInTheDocument();
  });
});

describe('CodeDetail: jerarquía', () => {
  it('con hijos pinta el bloque de jerarquía', () => {
    renderDetail(dx('J45', FLAGS_OFF), {
      initialChildren: [
        { code: 'J45.2', description: 'Leve', type: 'diagnosis', metadata: {}, is_virtual: false },
      ],
    });
    expect(screen.getByText('cie10.hierarchy')).toBeInTheDocument();
    expect(screen.getByText('J45.2')).toBeInTheDocument();
  });

  it('sin ancestros ni hijos no pinta la jerarquía', () => {
    renderDetail(dx('J45', FLAGS_OFF), { ancestors: [], initialChildren: [] });
    expect(screen.queryByText('cie10.hierarchy')).not.toBeInTheDocument();
  });
});
