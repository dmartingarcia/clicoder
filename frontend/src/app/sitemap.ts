import type { MetadataRoute } from 'next';
import { getSitemapPage } from '@/lib/cie10-server';
import { SITE_URL } from '@/lib/site';
import { SITEMAP_PAGE_SIZE } from '@/lib/sitemap-config';

const LEGAL_PATHS = ['/aviso-legal', '/privacidad', '/cookies'];

export const dynamic = 'force-dynamic';

export async function generateSitemaps() {
  try {
    const { total_pages } = await getSitemapPage(1, SITEMAP_PAGE_SIZE);
    return Array.from({ length: total_pages }, (_, id) => ({ id }));
  } catch {
    return [{ id: 0 }];
  }
}

export default async function sitemap(props: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = Number(await props.id);
  const { codes } = await getSitemapPage(id + 1, SITEMAP_PAGE_SIZE);
  const entries: MetadataRoute.Sitemap = codes.map((c) => ({
    url: `${SITE_URL}/codes/${encodeURIComponent(c.code)}`,
    lastModified: c.updated_at,
  }));
  // La landing va solo en el primer sitemap.
  return id === 0
    ? [
        { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
        ...LEGAL_PATHS.map((p) => ({
          url: `${SITE_URL}${p}`,
          changeFrequency: 'yearly' as const,
          priority: 0.2,
        })),
        ...entries,
      ]
    : entries;
}
