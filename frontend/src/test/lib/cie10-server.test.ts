import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('react', async () => {
  const real = await vi.importActual<typeof import('react')>('react');
  return { ...real, cache: <T>(fn: T) => fn };
});
vi.mock('@/lib/config', () => ({ config: { apiUrl: 'http://publica' } }));

const fetchMock = vi.fn();
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const fail = (status: number) => ({ ok: false, status, json: async () => ({}) });

const load = () => import('@/lib/cie10-server');

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  delete process.env.INTERNAL_API_URL;
  delete process.env.SITEMAP_TOKEN;
});
afterEach(() => vi.unstubAllGlobals());

describe('getCode', () => {
  it('devuelve el resultado y pide a la URL interna si existe', async () => {
    process.env.INTERNAL_API_URL = 'http://interna';
    fetchMock.mockResolvedValue(ok({ result: { code: 'E11.9' } }));
    const { getCode } = await load();
    expect(await getCode('E11.9')).toEqual({ code: 'E11.9' });
    expect(fetchMock.mock.calls[0][0]).toBe('http://interna/cie10/codes/E11.9');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ next: { revalidate: 86400 } });
  });

  it('usa la URL pública sin INTERNAL_API_URL y codifica el código', async () => {
    fetchMock.mockResolvedValue(ok({ result: null }));
    const { getCode } = await load();
    expect(await getCode('a/b')).toBeNull();
    expect(fetchMock.mock.calls[0][0]).toBe('http://publica/cie10/codes/a%2Fb');
  });

  it('un 404 es null: el código no existe', async () => {
    fetchMock.mockResolvedValue(fail(404));
    const { getCode } = await load();
    expect(await getCode('ZZZ')).toBeNull();
  });

  it('otro fallo lanza, para que no se cachee un 404 falso', async () => {
    fetchMock.mockResolvedValue(fail(500));
    const { getCode } = await load();
    await expect(getCode('J45')).rejects.toThrow('Backend 500');
  });
});

describe('getChildren', () => {
  it('devuelve los hijos', async () => {
    fetchMock.mockResolvedValue(ok({ children: [{ code: 'J45.2' }] }));
    const { getChildren } = await load();
    expect(await getChildren('J45')).toEqual({ children: [{ code: 'J45.2' }] });
    expect(fetchMock.mock.calls[0][0]).toBe('http://publica/cie10/codes/J45/children');
  });

  it('lanza si el backend falla', async () => {
    fetchMock.mockResolvedValue(fail(502));
    const { getChildren } = await load();
    await expect(getChildren('J45')).rejects.toThrow('Backend 502');
  });
});

describe('getTranslator', () => {
  const dict = {
    cie10: { about_leaf: 'Código {code}', two: '{a} y {b}', plain: 'Texto' },
    otro: { clave: 'Valor' },
  };

  it('traduce con variables y deja visible la variable que falta', async () => {
    fetchMock.mockResolvedValue(ok(dict));
    const { getTranslator } = await load();
    const tr = (await getTranslator('es'))!;
    expect(tr('cie10.about_leaf', { code: 'E11' })).toBe('Código E11');
    expect(tr('cie10.two', { a: 1 })).toBe('1 y {b}');
    expect(tr('cie10.plain')).toBe('Texto');
    expect(tr('otro.clave')).toBe('Valor');
    expect(tr('cie10.no_existe')).toBe('cie10.no_existe');
    expect(fetchMock.mock.calls[0][0]).toBe('http://publica/translations/es');
  });

  it('es null si el diccionario no trae las frases de las fichas', async () => {
    fetchMock.mockResolvedValue(ok({ cie10: {} }));
    const { getTranslator } = await load();
    expect(await getTranslator('es')).toBeNull();
  });

  it('es null si el backend responde con error o no responde', async () => {
    const { getTranslator } = await load();
    fetchMock.mockResolvedValueOnce(fail(500));
    expect(await getTranslator('es')).toBeNull();
    fetchMock.mockRejectedValueOnce(new Error('caído'));
    expect(await getTranslator('es')).toBeNull();
  });
});

describe('getAncestorEntries', () => {
  it('trae la descripción de cada ancestro, null si no la tiene', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith('/J45') ? ok({ result: { code: 'J45', description: 'Asma' } }) : fail(404)
    );
    const { getAncestorEntries } = await load();
    const res = await getAncestorEntries('J45.20');
    expect(res.find((a) => a.code === 'J45')).toEqual({ code: 'J45', description: 'Asma' });
    expect(res.every((a) => a.description === null || a.code === 'J45')).toBe(true);
  });
});

describe('getSitemapPage', () => {
  it('pide la página con el token, solo por la red interna', async () => {
    process.env.INTERNAL_API_URL = 'http://interna';
    process.env.SITEMAP_TOKEN = 'secreto';
    fetchMock.mockResolvedValue(ok({ codes: [], total: 0, total_pages: 0 }));
    const { getSitemapPage } = await load();
    await getSitemapPage(2, 100);
    expect(fetchMock.mock.calls[0][0]).toBe('http://interna/cie10/codes?page=2&per_page=100');
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ 'x-sitemap-token': 'secreto' });
  });

  it('nunca manda el token a la URL pública', async () => {
    process.env.SITEMAP_TOKEN = 'secreto';
    const { getSitemapPage } = await load();
    await expect(getSitemapPage(1, 10)).rejects.toThrow('INTERNAL_API_URL');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lanza si el backend falla', async () => {
    process.env.INTERNAL_API_URL = 'http://interna';
    fetchMock.mockResolvedValue(fail(401));
    const { getSitemapPage } = await load();
    await expect(getSitemapPage(1, 10)).rejects.toThrow('Backend 401');
  });
});
