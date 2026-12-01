const DOMAIN = process.env.DOMAIN ?? 'localhost';

/** URL pública del sitio (canonical, OpenGraph, sitemap), derivada de DOMAIN. Solo servidor, en runtime. */
export const SITE_URL =
  DOMAIN === 'localhost' ? `http://localhost:${process.env.PORT ?? 3000}` : `https://${DOMAIN}`;
export const SITE_NAME = 'Clasificador CIE-10';
