import { NextResponse, type NextRequest } from 'next/server';
import { forbiddenHtml, tooManyRequestsHtml } from '@/lib/errorPages';
import {
  classifyUserAgent,
  clientIp,
  isRealGooglebot,
  rateLimit,
  verifySession,
} from '@/lib/botGuard';

// Anónimos y rastreadores de vista previa: estricto. Usuarios logueados (token válido): más holgado, por usuario.
const ANON_MAX_PER_MINUTE = 10;
const USER_MAX_PER_MINUTE = 60;
const SESSION_COOKIE = 'cie10_session';

const wantsHtml = (req: NextRequest) => (req.headers.get('accept') ?? '').includes('text/html');

/** Página con temática para navegadores; texto plano para clientes que no piden HTML. */
function deny(req: NextRequest, status: 403 | 429, waitSeconds = 0) {
  const headers: Record<string, string> =
    status === 429 ? { 'Retry-After': String(waitSeconds) } : {};
  if (!wantsHtml(req)) {
    return new NextResponse(status === 429 ? 'Too Many Requests' : 'Forbidden', {
      status,
      headers,
    });
  }
  const html = status === 429 ? tooManyRequestsHtml(waitSeconds) : forbiddenHtml();
  return new NextResponse(html, {
    status,
    headers: {
      ...headers,
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

const apiBase = () => process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '';

/** Anti-scraping de las fichas: solo Googlebot verificado, vistas previas al compartir y navegadores con ritmo humano. */
export async function proxy(req: NextRequest) {
  const ip = clientIp(req.headers);
  const kind = classifyUserAgent(req.headers.get('user-agent'));

  if (kind === 'blocked') return deny(req, 403);

  if (kind === 'googlebot') {
    if (!(await isRealGooglebot(ip))) return deny(req, 403);
    // Googlebot verificado: sin límite
    return NextResponse.next();
  }

  const token = kind === 'browser' ? req.cookies.get(SESSION_COOKIE)?.value : undefined;
  const userId = token ? await verifySession(decodeURIComponent(token), apiBase()) : null;

  const wait = userId
    ? rateLimit(`user:${userId}`, USER_MAX_PER_MINUTE, 60_000)
    : rateLimit(`ip:${ip}`, ANON_MAX_PER_MINUTE, 60_000);
  if (wait > 0) return deny(req, 429, wait);
  return NextResponse.next();
}

export const config = {
  matcher: ['/codes/:path*'],
};
