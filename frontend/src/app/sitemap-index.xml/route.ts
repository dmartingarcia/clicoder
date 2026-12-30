import { getSitemapPage } from '@/lib/cie10-server';
import { SITE_URL } from '@/lib/site';
import { SITEMAP_PAGE_SIZE } from '@/lib/sitemap-config';

export const dynamic = 'force-dynamic';

/** Índice de los sitemaps: Next no lo genera con generateSitemaps, y /sitemap.xml es lo que se da de alta en Search Console. */
export async function GET() {
  let pages: number;
  try {
    pages = (await getSitemapPage(1, SITEMAP_PAGE_SIZE)).total_pages;
  } catch {
    // Un índice incompleto haría creer a Google que faltan fichas: mejor que lo reintente.
    return new Response('Service Unavailable', { status: 503, headers: { 'Retry-After': '300' } });
  }
  const entries = Array.from(
    { length: pages },
    (_, i) => `  <sitemap><loc>${SITE_URL}/sitemap/${i}.xml</loc></sitemap>`
  );
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</sitemapindex>',
    '',
  ].join('\n');
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
