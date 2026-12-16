import { describe, it, expect, afterEach, vi } from 'vitest';
import { FAQ } from '@/lib/faq';
import { LEGAL } from '@/lib/legal';
import { SITEMAP_PAGE_SIZE } from '@/lib/sitemap-config';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('SITE_URL', () => {
  it('en local apunta a localhost con el puerto', async () => {
    vi.stubEnv('DOMAIN', 'localhost');
    vi.stubEnv('PORT', '3200');
    const { SITE_URL, SITE_NAME } = await import('@/lib/site');
    expect(SITE_URL).toBe('http://localhost:3200');
    expect(SITE_NAME).toBe('Clasificador CIE-10');
  });

  it('en producción usa https y el dominio', async () => {
    vi.stubEnv('DOMAIN', 'clicoder.app');
    const { SITE_URL } = await import('@/lib/site');
    expect(SITE_URL).toBe('https://clicoder.app');
  });
});

describe('contenido fijo', () => {
  it('la FAQ no tiene preguntas ni respuestas vacías ni repetidas', () => {
    expect(FAQ.length).toBeGreaterThan(0);
    for (const f of FAQ) {
      expect(f.q.trim()).not.toBe('');
      expect(f.a.trim()).not.toBe('');
    }
    expect(new Set(FAQ.map((f) => f.q)).size).toBe(FAQ.length);
  });

  it('los datos legales están completos', () => {
    expect(LEGAL.email).toContain('@');
    expect(LEGAL.titular).not.toBe('');
    expect(LEGAL.actualizado).toMatch(/\d{4}/);
  });

  it('el sitemap respeta el límite de 50.000 URLs de Google', () => {
    expect(SITEMAP_PAGE_SIZE).toBeGreaterThan(0);
    expect(SITEMAP_PAGE_SIZE).toBeLessThanOrEqual(50_000);
  });
});
