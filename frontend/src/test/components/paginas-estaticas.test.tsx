import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';

vi.mock('next/font/google', () => ({
  Instrument_Serif: () => ({ variable: '--font-serif-test' }),
}));

import { ErrorShell } from '@/components/ErrorShell';
import { LegalPage } from '@/components/LegalPage';
import { Logo } from '@/components/Logo';
import { HeaderCta } from '@/components/landing/HeaderCta';
import { serif } from '@/lib/fonts';
import { LEGAL } from '@/lib/legal';

describe('Logo', () => {
  it('respeta el tamaño y se oculta a los lectores de pantalla', () => {
    const { container } = render(<Logo size={40} />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('width', '40');
    expect(svg).toHaveAttribute('height', '40');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('el tamaño por defecto es 44', () => {
    const { container } = render(<Logo />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '44');
  });

  it('dos logos en la misma página no comparten el id del degradado', () => {
    const { container } = render(
      <>
        <Logo />
        <Logo />
      </>
    );
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
    expect(container.querySelector('rect')!.getAttribute('fill')).toBe(`url(#${ids[0]})`);
  });
});

describe('fuente', () => {
  it('expone la variable CSS de la serif', () => {
    expect(serif.variable).toBe('--font-serif-test');
  });
});

describe('ErrorShell', () => {
  it('pinta etiqueta, titular, texto, ficha y acciones', () => {
    render(
      <ErrorShell
        tag="ERROR 404 · NO ENCONTRADO"
        title="Página no encontrada"
        lead="No existe esa ruta."
        sheet={[
          ['Código', '404'],
          ['Estado', 'Sin datos'],
        ]}
        actions={<button>Inicio</button>}
      >
        <p>Extra</p>
      </ErrorShell>
    );
    expect(screen.getByText('ERROR 404 · NO ENCONTRADO')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Página no encontrada');
    expect(screen.getByText('No existe esa ruta.')).toBeInTheDocument();
    const dl = screen.getByText('Código').closest('dl')!;
    expect(within(dl).getByText('404')).toBeInTheDocument();
    expect(within(dl).getByText('Sin datos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Inicio' })).toBeInTheDocument();
    expect(screen.getByText('Extra')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Clicoder/ })).toHaveAttribute('href', '/');
  });

  it('sin ficha ni acciones no pinta esos bloques', () => {
    const { container } = render(<ErrorShell tag="t" title="x" lead="y" />);
    expect(container.querySelector('dl')).toBeNull();
    expect(container.querySelector('.lp-cta')).toBeNull();
  });

  it('el pulso plano y el irregular dibujan trazos distintos', () => {
    const plano = render(<ErrorShell tag="t" title="x" lead="y" />);
    const dPlano = plano.container.querySelector('.lp-ecg path')!.getAttribute('d');
    plano.unmount();
    const irr = render(<ErrorShell tag="t" title="x" lead="y" pulse="irregular" />);
    expect(irr.container.querySelector('.lp-ecg path')!.getAttribute('d')).not.toBe(dPlano);
    expect(irr.container.querySelector('.lp-ecg circle')).toHaveAttribute('cx', '424');
  });
});

describe('LegalPage', () => {
  it('muestra el título, la fecha de actualización, el contenido y la navegación legal', () => {
    render(
      <LegalPage title="Privacidad">
        <p>Contenido legal</p>
      </LegalPage>
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Privacidad');
    expect(screen.getByText(`Última actualización: ${LEGAL.actualizado}`)).toBeInTheDocument();
    expect(screen.getByText('Contenido legal')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Documentos legales' });
    const hrefs = within(nav)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/aviso-legal', '/privacidad', '/cookies', '/']);
  });
});

describe('HeaderCta', () => {
  beforeEach(() => localStorage.clear());

  it('invita a acceder si no hay sesión', () => {
    render(<HeaderCta />);
    const link = screen.getByRole('link', { name: 'Acceder' });
    expect(link).toHaveAttribute('href', '/app');
  });

  it('con sesión guardada lleva directo a la app', () => {
    localStorage.setItem('cie10_auth', '{"token":"x"}');
    render(<HeaderCta />);
    expect(screen.getByRole('link', { name: 'Ir a la app' })).toHaveAttribute('href', '/app');
  });

  it('si el almacenamiento falla, cuenta como sin sesión', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    render(<HeaderCta />);
    expect(screen.getByRole('link', { name: 'Acceder' })).toBeInTheDocument();
    spy.mockRestore();
  });
});
