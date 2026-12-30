import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  reactCompiler: true,
  images: { unoptimized: true },
  // Presentación de la defensa del TFG: ruta sin enlazar desde la app y fuera de buscadores.
  async rewrites() {
    return {
      // Next reserva /sitemap.xml aunque generateSitemaps solo cree /sitemap/N.xml: se atiende antes de llegar a él.
      beforeFiles: [{ source: '/sitemap.xml', destination: '/sitemap-index.xml' }],
      afterFiles: [{ source: '/exposicion', destination: '/exposicion/index.html' }],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: '/exposicion/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Cache-Control', value: 'no-cache, must-revalidate' },
        ],
      },
      {
        source: '/exposicion',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Cache-Control', value: 'no-cache, must-revalidate' },
        ],
      },
    ];
  },
};

export default nextConfig;
