import { cache } from 'react';
import { config } from '@/lib/config';
import { getAncestors } from '@/lib/cie10';
import type { Cie10Result, Cie10ChildrenResult } from '@/lib/cie10';

// Desde el contenedor del frontend el backend se alcanza por la red interna, no por la URL pública.
const apiBase = () => process.env.INTERNAL_API_URL ?? config.apiUrl;
const REVALIDATE_SECONDS = 60 * 60 * 24;

async function request(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${apiBase()}${path}`, { next: { revalidate: REVALIDATE_SECONDS }, ...init });
}

/** null solo si el código no existe (404). Otros fallos lanzan: así ISR no cachea un 404 falso. */
export const getCode = cache(async (code: string): Promise<Cie10Result | null> => {
  const res = await request(`/cie10/codes/${encodeURIComponent(code)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Backend ${res.status} al pedir ${code}`);
  return (await res.json()).result ?? null;
});

export const getChildren = cache(async (code: string): Promise<Cie10ChildrenResult> => {
  const res = await request(`/cie10/codes/${encodeURIComponent(code)}/children`);
  if (!res.ok) throw new Error(`Backend ${res.status} al pedir hijos de ${code}`);
  return res.json();
});

type Dictionary = Record<string, Record<string, string>>;

const getDictionary = cache(async (locale: string): Promise<Dictionary | null> => {
  try {
    const res = await request(`/translations/${locale}`);
    return res.ok ? ((await res.json()) as Dictionary) : null;
  } catch {
    return null;
  }
});

/** Traductor del servidor: null si el backend no responde o el diccionario no trae las frases de las fichas (se omite el texto en vez de mostrar claves). */
export async function getTranslator(
  locale: string
): Promise<((key: string, vars?: Record<string, string | number>) => string) | null> {
  const dict = await getDictionary(locale);
  if (!dict?.cie10?.about_leaf) return null;
  return (key, vars) => {
    const [ns, ...rest] = key.split('.');
    const value = dict[ns]?.[rest.join('.')] ?? key;
    return vars ? value.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : value;
  };
}

export interface AncestorEntry {
  code: string;
  description: string | null;
}

export async function getAncestorEntries(code: string): Promise<AncestorEntry[]> {
  return Promise.all(
    getAncestors(code).map(async (a) => ({
      code: a,
      description: (await getCode(a))?.description ?? null,
    }))
  );
}

export interface SitemapPage {
  codes: { code: string; updated_at: string }[];
  total: number;
  total_pages: number;
}

/** Listado paginado para el sitemap. Protegido con SITEMAP_TOKEN (server a server). */
export async function getSitemapPage(page: number, perPage: number): Promise<SitemapPage> {
  // El token solo viaja por la red interna: nunca se envía a la URL pública del backend.
  if (!process.env.INTERNAL_API_URL) {
    throw new Error('INTERNAL_API_URL no definida: no se envía el token fuera de la red interna');
  }
  const res = await request(`/cie10/codes?page=${page}&per_page=${perPage}`, {
    headers: { 'x-sitemap-token': process.env.SITEMAP_TOKEN ?? '' },
  });
  if (!res.ok) throw new Error(`Backend ${res.status} al listar códigos`);
  return res.json();
}
