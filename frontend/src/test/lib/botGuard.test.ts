import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  classifyUserAgent,
  isRealGooglebot,
  rateLimit,
  clientIp,
  verifySession,
  resetBotGuardState,
} from '@/lib/botGuard';

const CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

beforeEach(() => resetBotGuardState());

describe('classifyUserAgent', () => {
  it('lets normal browsers through', () => {
    expect(classifyUserAgent(CHROME)).toBe('browser');
  });

  it('identifies Googlebot and link-preview crawlers', () => {
    expect(classifyUserAgent(GOOGLEBOT)).toBe('googlebot');
    expect(
      classifyUserAgent('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)')
    ).toBe('googlebot');
    expect(classifyUserAgent('WhatsApp/2.23.20 A')).toBe('preview');
    expect(classifyUserAgent('facebookexternalhit/1.1')).toBe('preview');
  });

  it.each([
    null,
    '',
    'curl/8.4.0',
    'python-requests/2.31.0',
    'Scrapy/2.11 (+https://scrapy.org)',
    'Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com/gptbot)',
    'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
    'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
    'Mozilla/5.0 (Windows NT 6.1) PhantomJS/2.1.1 Safari/538.1',
    'Go-http-client/2.0',
  ])('blocks %s', (ua) => {
    expect(classifyUserAgent(ua)).toBe('blocked');
  });
});

describe('isRealGooglebot', () => {
  const resolver = (reverse: string[], lookup: string[]) => ({
    reverse: vi.fn().mockResolvedValue(reverse),
    lookup: vi.fn().mockResolvedValue(lookup.map((address) => ({ address, family: 4 }))),
  });

  it('accepts an IP whose reverse DNS is googlebot.com and resolves back to it', async () => {
    const r = resolver(['crawl-66-249-66-1.googlebot.com'], ['66.249.66.1']);
    expect(await isRealGooglebot('66.249.66.1', r as never)).toBe(true);
  });

  it('accepts an IP whose reverse DNS is search.msn.com (Bingbot) and resolves back to it', async () => {
    const r = resolver(['msnbot-40-77-167-1.search.msn.com'], ['40.77.167.1']);
    expect(await isRealGooglebot('40.77.167.1', r as never)).toBe(true);
  });

  it('rejects a spoofed UA: reverse DNS is not Google', async () => {
    const r = resolver(['evil.example.com'], ['1.2.3.4']);
    expect(await isRealGooglebot('1.2.3.4', r as never)).toBe(false);
  });

  it('rejects a forged reverse record that does not resolve back to the IP', async () => {
    const r = resolver(['crawl.googlebot.com'], ['66.249.66.1']);
    expect(await isRealGooglebot('9.9.9.9', r as never)).toBe(false);
  });

  it('rejects when DNS fails', async () => {
    const r = { reverse: vi.fn().mockRejectedValue(new Error('ENOTFOUND')), lookup: vi.fn() };
    expect(await isRealGooglebot('5.5.5.5', r as never)).toBe(false);
  });

  it('shares one DNS query between simultaneous requests from the same IP', async () => {
    const r = resolver(['a.googlebot.com'], ['8.8.4.4']);
    const results = await Promise.all([
      isRealGooglebot('8.8.4.4', r as never),
      isRealGooglebot('8.8.4.4', r as never),
      isRealGooglebot('8.8.4.4', r as never),
    ]);
    expect(results).toEqual([true, true, true]);
    expect(r.reverse).toHaveBeenCalledTimes(1);
  });

  describe('negative cache TTLs', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('retries soon after a transient DNS failure instead of banning for a day', async () => {
      const flaky = {
        reverse: vi.fn().mockRejectedValue(Object.assign(new Error('t'), { code: 'ETIMEOUT' })),
        lookup: vi.fn(),
      };
      expect(await isRealGooglebot('2.2.2.2', flaky as never)).toBe(false);
      vi.advanceTimersByTime(6 * 60 * 1000);
      const ok = resolver(['x.googlebot.com'], ['2.2.2.2']);
      expect(await isRealGooglebot('2.2.2.2', ok as never)).toBe(true);
    });

    it('keeps a definitive "no reverse record" for an hour', async () => {
      const none = {
        reverse: vi.fn().mockRejectedValue(Object.assign(new Error('n'), { code: 'ENOTFOUND' })),
        lookup: vi.fn(),
      };
      await isRealGooglebot('3.3.3.3', none as never);
      vi.advanceTimersByTime(30 * 60 * 1000);
      await isRealGooglebot('3.3.3.3', none as never);
      expect(none.reverse).toHaveBeenCalledTimes(1);
    });
  });

  it('caches the verdict', async () => {
    const r = resolver(['a.googlebot.com'], ['7.7.7.7']);
    await isRealGooglebot('7.7.7.7', r as never);
    await isRealGooglebot('7.7.7.7', r as never);
    expect(r.reverse).toHaveBeenCalledTimes(1);
  });
});

describe('rateLimit', () => {
  it('allows up to max then returns seconds to wait', () => {
    for (let i = 0; i < 3; i++) expect(rateLimit('ip', 3, 60_000, 1000 + i)).toBe(0);
    expect(rateLimit('ip', 3, 60_000, 2000)).toBeGreaterThan(0);
  });

  it('frees the window after it elapses and isolates IPs', () => {
    for (let i = 0; i < 3; i++) rateLimit('a', 3, 1000, 0);
    expect(rateLimit('a', 3, 1000, 500)).toBeGreaterThan(0);
    expect(rateLimit('b', 3, 1000, 500)).toBe(0);
    expect(rateLimit('a', 3, 1000, 1500)).toBe(0);
  });
});

describe('clientIp', () => {
  it('takes the last X-Forwarded-For hop (added by the trusted proxy, not spoofable)', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '6.6.6.6, 1.1.1.1' }))).toBe('1.1.1.1');
  });
  it('prefers CF-Connecting-IP (the real client behind Cloudflare)', () => {
    const h = new Headers({
      'cf-connecting-ip': '2.2.2.2',
      'x-forwarded-for': '9.9.9.9, 172.18.0.5',
    });
    expect(clientIp(h)).toBe('2.2.2.2');
  });
  it('falls back to unknown', () => {
    expect(clientIp(new Headers())).toBe('unknown');
  });
});

describe('verifySession', () => {
  const okFetch = () =>
    vi.fn().mockResolvedValue({ ok: true, json: async () => ({ user_id: 'u-1' }) } as Response);

  it('returns the user id for a token the backend accepts and sends it as Bearer', async () => {
    const f = okFetch();
    expect(await verifySession('tok', 'http://api', f)).toBe('u-1');
    expect(f).toHaveBeenCalledWith(
      'http://api/auth/session',
      expect.objectContaining({ headers: { authorization: 'Bearer tok' } })
    );
  });

  it('returns null for a rejected token', async () => {
    const f = vi.fn().mockResolvedValue({ ok: false, status: 401 } as Response);
    expect(await verifySession('bad', 'http://api', f)).toBeNull();
  });

  it('treats an unreachable backend as anonymous', async () => {
    const f = vi.fn().mockRejectedValue(new Error('down'));
    expect(await verifySession('tok', 'http://api', f)).toBeNull();
  });

  it('caches the result so the backend is not hit on every request', async () => {
    const f = okFetch();
    await verifySession('tok2', 'http://api', f);
    await verifySession('tok2', 'http://api', f);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
