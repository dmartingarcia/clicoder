// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getSitemapPage = vi.fn();
vi.mock('@/lib/cie10-server', () => ({ getSitemapPage }));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('DOMAIN', 'clicoder.test');
});
afterEach(() => vi.unstubAllEnvs());

describe('sitemap.xml', () => {
  it('lista cada sitemap con el dominio público', async () => {
    getSitemapPage.mockResolvedValue({ total_pages: 3, codes: [] });
    const { GET } = await import('@/app/sitemap-index.xml/route');
    const res = await GET();
    const xml = await res.text();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/xml');
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([
      'https://clicoder.test/sitemap/0.xml',
      'https://clicoder.test/sitemap/1.xml',
      'https://clicoder.test/sitemap/2.xml',
    ]);
  });

  it('pide que se reintente si el backend no responde', async () => {
    getSitemapPage.mockRejectedValue(new Error('caído'));
    const { GET } = await import('@/app/sitemap-index.xml/route');
    expect((await GET()).status).toBe(503);
  });
});

describe('robots.txt', () => {
  it('anuncia el índice y deja a Googlebot leerlo', async () => {
    const robots = (await import('@/app/robots')).default();
    expect(robots.sitemap).toBe('https://clicoder.test/sitemap.xml');
  });
});

describe('SITE_URL', () => {
  it('no se queda vacía si DOMAIN llega en blanco', async () => {
    vi.stubEnv('DOMAIN', '');
    const { SITE_URL } = await import('@/lib/site');
    expect(SITE_URL).toMatch(/^http:\/\/localhost:/);
  });
});
