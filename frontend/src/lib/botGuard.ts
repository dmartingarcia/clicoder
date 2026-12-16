import { promises as dns } from 'node:dns';

export type UaClass = 'googlebot' | 'preview' | 'blocked' | 'browser';

// Solo se deja pasar a Googlebot (indexación) y a los rastreadores de vista previa al compartir enlaces.
const PREVIEW_BOTS =
  /facebookexternalhit|whatsapp|twitterbot|linkedinbot|slackbot|telegrambot|discordbot/i;

// Herramientas de scraping, clientes HTTP crudos y bots de IA / SEO.
// HeadlessChrome no se veta a propósito: es el UA por defecto de Playwright (e2e y vídeos de demo) y es trivial de cambiar.
const BLOCKED =
  /curl|wget|python|scrapy|aiohttp|httpx|requests|urllib|httpclient|java\/|go-http|okhttp|axios|node-fetch|undici|libwww|perl|ruby|php\/|phantomjs|gptbot|chatgpt|oai-searchbot|ccbot|claudebot|claude-web|anthropic|bytespider|perplexity|amazonbot|applebot|semrush|ahrefs|mj12|dotbot|petalbot|diffbot|imagesift|omgili|cohere|meta-externalagent|facebookbot|yandex|baiduspider|duckduckbot|sogou|seznam|scraper|crawler|spider|\bbot\b/i;

export function classifyUserAgent(ua: string | null): UaClass {
  if (!ua || ua.trim().length < 10) return 'blocked';
  if (/googlebot|bingbot/i.test(ua)) return 'googlebot';
  if (PREVIEW_BOTS.test(ua)) return 'preview';
  if (BLOCKED.test(ua)) return 'blocked';
  return 'browser';
}

type Resolver = Pick<typeof dns, 'reverse' | 'lookup'>;

const GOOGLE_HOST = /\.(googlebot\.com|google\.com|search\.msn\.com)$/i;
const verdicts = new Map<string, { ok: boolean; expires: number }>();
const inflight = new Map<string, Promise<boolean>>();
// Googlebot confirmado: un día.
const TTL_OK_MS = 24 * 60 * 60 * 1000;
// El DNS respondió y no es Google: una hora.
const TTL_NOT_GOOGLE_MS = 60 * 60 * 1000;
// Fallo de DNS: reintentar pronto, para no vetar a un Googlebot real un día entero.
const TTL_ERROR_MS = 5 * 60 * 1000;

async function verify(ip: string, resolver: Resolver): Promise<{ ok: boolean; ttl: number }> {
  try {
    const hosts = await resolver.reverse(ip);
    for (const host of hosts) {
      if (!GOOGLE_HOST.test(host)) continue;
      const addrs = await resolver.lookup(host, { all: true });
      if (addrs.some((a) => a.address === ip)) return { ok: true, ttl: TTL_OK_MS };
    }
    return { ok: false, ttl: TTL_NOT_GOOGLE_MS };
  } catch (err) {
    // ENOTFOUND/ENODATA = la IP no tiene registro inverso: respuesta definitiva. El resto, fallo transitorio.
    const code = (err as NodeJS.ErrnoException).code;
    const definitive = code === 'ENOTFOUND' || code === 'ENODATA';
    return { ok: false, ttl: definitive ? TTL_NOT_GOOGLE_MS : TTL_ERROR_MS };
  }
}

/** DNS inverso + directo (el método que documenta Google): la IP debe resolver a *.googlebot.com y volver a la misma IP. */
export async function isRealGooglebot(ip: string, resolver: Resolver = dns): Promise<boolean> {
  const cached = verdicts.get(ip);
  if (cached && cached.expires > Date.now()) return cached.ok;

  // Peticiones simultáneas de la misma IP comparten una única consulta DNS.
  const pending = inflight.get(ip);
  if (pending) return pending;

  const job = verify(ip, resolver)
    .then(({ ok, ttl }) => {
      if (verdicts.size > 5000) verdicts.clear();
      verdicts.set(ip, { ok, expires: Date.now() + ttl });
      return ok;
    })
    .finally(() => inflight.delete(ip));
  inflight.set(ip, job);
  return job;
}

const sessions = new Map<string, { userId: string | null; expires: number }>();
const SESSION_OK_TTL_MS = 5 * 60 * 1000;
const SESSION_FAIL_TTL_MS = 60 * 1000;

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

/** Id del usuario si el token es válido para el backend; null si no. Cachea el resultado unos minutos. */
export async function verifySession(
  token: string,
  apiBase: string,
  doFetch: Fetcher = fetch
): Promise<string | null> {
  const cached = sessions.get(token);
  if (cached && cached.expires > Date.now()) return cached.userId;

  let userId: string | null = null;
  let ttl = SESSION_FAIL_TTL_MS;
  try {
    const res = await doFetch(`${apiBase}/auth/session`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.ok) {
      userId = ((await res.json()) as { user_id?: string }).user_id ?? null;
      if (userId) ttl = SESSION_OK_TTL_MS;
    }
  } catch {
    // Backend inalcanzable: se trata como anónimo (límite estricto).
  }
  if (sessions.size > 5000) sessions.clear();
  sessions.set(token, { userId, expires: Date.now() + ttl });
  return userId;
}

const hits = new Map<string, number[]>();

/** Ventana deslizante en memoria. Devuelve segundos de espera si se excede, o 0. */
export function rateLimit(key: string, max: number, windowMs: number, now = Date.now()): number {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return Math.ceil((windowMs - (now - recent[0])) / 1000);
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 20000) {
    for (const [k, v] of hits) if (now - v[v.length - 1] >= windowMs) hits.delete(k);
  }
  return 0;
}

export function clientIp(headers: Headers): string {
  const cf = headers.get('cf-connecting-ip')?.trim();
  if (cf) return cf;
  // El último salto lo añade el proxy de confianza (Traefik); los anteriores los controla el cliente.
  const fwd = headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',').pop()!.trim();
  return headers.get('x-real-ip') ?? 'unknown';
}

export function resetBotGuardState() {
  verdicts.clear();
  inflight.clear();
  sessions.clear();
  hits.clear();
}
