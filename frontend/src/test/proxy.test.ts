// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const verifySession = vi.fn();
const isRealGooglebot = vi.fn();

vi.mock('@/lib/botGuard', async () => {
  const real = await vi.importActual<typeof import('@/lib/botGuard')>('@/lib/botGuard');
  return { ...real, verifySession, isRealGooglebot };
});

const { proxy, config } = await import('@/proxy');
const { resetBotGuardState } = await import('@/lib/botGuard');

const CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

function req(headers: Record<string, string> = {}, cookie?: string) {
  const h = new Headers({ 'user-agent': CHROME, 'cf-connecting-ip': '5.5.5.5', ...headers });
  if (cookie) h.set('cookie', cookie);
  return new NextRequest('http://localhost/codes/E11.9', { headers: h });
}

const passes = (res: Response) => res.headers.get('x-middleware-next') === '1';

beforeEach(() => {
  resetBotGuardState();
  verifySession.mockReset();
  isRealGooglebot.mockReset();
});

describe('proxy de /codes', () => {
  it('solo se aplica a las fichas', () => {
    expect(config.matcher).toEqual(['/codes/:path*']);
  });

  it('deja pasar a un navegador normal', async () => {
    expect(passes(await proxy(req()))).toBe(true);
  });

  it('bloquea con 403 a un cliente automático, en texto plano si no pide HTML', async () => {
    const res = await proxy(req({ 'user-agent': 'curl/8.4.0' }));
    expect(res.status).toBe(403);
    expect(await res.text()).toBe('Forbidden');
  });

  it('bloquea con 403 y página con temática si el cliente pide HTML', async () => {
    const res = await proxy(req({ 'user-agent': 'python-requests/2.31', accept: 'text/html' }));
    expect(res.status).toBe(403);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect((await res.text()).toLowerCase()).toContain('<html');
  });

  it('un Googlebot falso (DNS no verifica) recibe 403', async () => {
    isRealGooglebot.mockResolvedValue(false);
    const res = await proxy(req({ 'user-agent': GOOGLEBOT }));
    expect(res.status).toBe(403);
    expect(isRealGooglebot).toHaveBeenCalledWith('5.5.5.5');
  });

  it('un Googlebot verificado pasa sin límite de ritmo', async () => {
    isRealGooglebot.mockResolvedValue(true);
    for (let i = 0; i < 30; i++) {
      expect(passes(await proxy(req({ 'user-agent': GOOGLEBOT })))).toBe(true);
    }
  });

  it('un anónimo recibe 429 con Retry-After a partir de la petición 11', async () => {
    for (let i = 0; i < 10; i++) expect(passes(await proxy(req()))).toBe(true);
    const res = await proxy(req());
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(await res.text()).toBe('Too Many Requests');
  });

  it('el 429 sale como página con temática si piden HTML', async () => {
    for (let i = 0; i < 10; i++) await proxy(req());
    const res = await proxy(req({ accept: 'text/html,application/xhtml+xml' }));
    expect(res.status).toBe(429);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('retry-after')).not.toBeNull();
  });

  it('el límite es por IP: otra IP no se ve afectada', async () => {
    for (let i = 0; i < 11; i++) await proxy(req());
    expect(passes(await proxy(req({ 'cf-connecting-ip': '6.6.6.6' })))).toBe(true);
  });

  it('un usuario con sesión válida tiene 60 por minuto, por usuario y no por IP', async () => {
    verifySession.mockResolvedValue('user-1');
    const cookie = 'cie10_session=tok%20en';
    for (let i = 0; i < 60; i++) expect(passes(await proxy(req({}, cookie)))).toBe(true);
    expect((await proxy(req({}, cookie))).status).toBe(429);
    expect(verifySession).toHaveBeenCalledWith('tok en', expect.any(String));
  });

  it('con una cookie que el backend rechaza se le trata como anónimo', async () => {
    verifySession.mockResolvedValue(null);
    const cookie = 'cie10_session=mala';
    for (let i = 0; i < 10; i++) await proxy(req({}, cookie));
    expect((await proxy(req({}, cookie))).status).toBe(429);
  });

  it('las vistas previas al compartir no usan la cookie de sesión', async () => {
    await proxy(req({ 'user-agent': 'WhatsApp/2.23.20 A' }, 'cie10_session=tok'));
    expect(verifySession).not.toHaveBeenCalled();
  });
});
