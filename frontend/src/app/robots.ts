import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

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
  'YandexBot',
  'Baiduspider',
];

export default function robots(): MetadataRoute.Robots {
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
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
