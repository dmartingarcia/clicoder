import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

const estado = { locale: 'en', ready: true, traducido: true };

vi.mock('@/contexts/I18nContext', () => ({
  useI18n: () => ({
    locale: estado.locale,
    ready: estado.ready,
    setLocale: vi.fn(),
    t: (key: string, vars?: Record<string, string | number>) => {
      const plantilla =
        key === 'cie10.about_leaf' ? (estado.traducido ? 'English leaf sentence' : key) : key;
      if (!vars) return plantilla;
      return plantilla.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
    },
  }),
  I18nProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('@/lib/config', () => ({ config: { apiUrl: 'http://localhost:4000' } }));

import { CodeDetail } from '@/components/CodeDetail';

const entry = {
  code: 'J45.20',
  description: 'Asma',
  type: 'diagnosis' as const,
  metadata: {
    perinatal: false,
    pediatric: false,
    maternity: false,
    adult: false,
    exclusive_gender: '',
    no_principal: false,
    poa_exempt: false,
  },
};

const pintar = () =>
  render(
    <CodeDetail
      code="J45.20"
      entry={entry}
      initialChildren={[]}
      ancestors={[{ code: 'J45', description: 'Asma' }]}
      about="Texto del servidor en español"
    />
  );

beforeEach(() => {
  estado.locale = 'en';
  estado.ready = true;
  estado.traducido = true;
});

describe('CodeDetail: texto de la tarjeta según el idioma', () => {
  it('en español usa el texto que viene del servidor', () => {
    estado.locale = 'es';
    pintar();
    expect(screen.getByText('Texto del servidor en español')).toBeInTheDocument();
  });

  it('en otro idioma con el diccionario cargado lo compone en ese idioma', () => {
    pintar();
    expect(screen.queryByText('Texto del servidor en español')).not.toBeInTheDocument();
    expect(screen.getByText(/English leaf sentence/)).toBeInTheDocument();
  });

  it('mientras no hay traducciones no enseña claves: cae al texto en español', () => {
    estado.traducido = false;
    pintar();
    expect(screen.getByText('Texto del servidor en español')).toBeInTheDocument();
    expect(screen.queryByText(/about_leaf/)).not.toBeInTheDocument();
  });

  it('si el diccionario aún no está listo, usa el texto en español', () => {
    estado.ready = false;
    pintar();
    expect(screen.getByText('Texto del servidor en español')).toBeInTheDocument();
  });
});
