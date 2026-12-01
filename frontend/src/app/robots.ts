import type { MetadataRoute } from 'next';
import { getSitemapPage } from '@/lib/cie10-server';
import { SITE_URL } from '@/lib/site';
import { SITEMAP_PAGE_SIZE } from '@/lib/sitemap-config';

export const dynamic = 'force-dynamic';

// Bots de IA y de scraping: vetados. La barrera real está en proxy.ts; esto es la declaración de intenciones.
const BLOCKED_BOTS = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'CCBot',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'Bytespider',
  'PerplexityBot',
  'Amazonbot',
  'Applebot-Extended',
  'Google-Extended',
  'SemrushBot',
  'AhrefsBot',
  'MJ12bot',
  'DotBot',
  'PetalBot',
  'Diffbot',
  'ImagesiftBot',
  'Omgilibot',
  'cohere-ai',
  'Meta-ExternalAgent',
  'FacebookBot',
  'Bingbot',
  'YandexBot',
  'Baiduspider',
];

export default async function robots(): Promise<MetadataRoute.Robots> {
  let sitemaps = [`${SITE_URL}/sitemap/0.xml`];
  try {
    const { total_pages } = await getSitemapPage(1, SITEMAP_PAGE_SIZE);
    sitemaps = Array.from({ length: total_pages }, (_, i) => `${SITE_URL}/sitemap/${i}.xml`);
  } catch {
    // backend caído: se publica al menos el primer sitemap
  }
  return {
    rules: [
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/', '/exposicion', '/app', '/reset-password', '/confirm-email'],
      },
      { userAgent: BLOCKED_BOTS, disallow: '/' },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/exposicion', '/reset-password', '/confirm-email'],
      },
    ],
    sitemap: sitemaps,
  };
}
