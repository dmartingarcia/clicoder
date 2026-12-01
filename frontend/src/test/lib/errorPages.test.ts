import { describe, it, expect } from 'vitest';
import { forbiddenHtml, tooManyRequestsHtml } from '@/lib/errorPages';

describe('páginas de error del proxy', () => {
  it('429: HTML completo con la espera y sin indexar', () => {
    const html = tooManyRequestsHtml(42);
    expect(html).toMatch(/^<!doctype html><html lang="es">/);
    expect(html).toContain('Esperar 42 segundos');
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain('<main id="contenido">');
    expect(html.match(/<h1>/g)).toHaveLength(1);
  });

  it('429: no recarga sola (WCAG 2.2.1) y ofrece reintentar a mano', () => {
    const html = tooManyRequestsHtml(42);
    expect(html).not.toContain('http-equiv="refresh"');
    expect(html).toContain('<a class="b" href="">Reintentar</a>');
    expect(html).toContain('href="/">Volver al inicio</a>');
  });

  it('403: explica el motivo y no recarga', () => {
    const html = forbiddenHtml();
    expect(html).toContain('Cliente automatizado no autorizado');
    expect(html).not.toContain('http-equiv="refresh"');
    expect(html).toContain('<h1>');
  });

  it('el decorativo no se anuncia a lectores de pantalla', () => {
    expect(tooManyRequestsHtml(5)).toContain('<svg viewBox="0 0 420 48" aria-hidden="true"');
  });
});
