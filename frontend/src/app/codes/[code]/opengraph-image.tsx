import { ImageResponse } from 'next/og';
import { getCode, getChildren } from '@/lib/cie10-server';
import { TYPE_LABEL_ES } from '@/lib/seo';
import { SITE_NAME } from '@/lib/site';

export const alt = 'Código CIE-10';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  const [entry, kids] = await Promise.all([getCode(code), getChildren(code)]);
  const desc = entry?.description ?? 'Categoría';
  const footer = kids.children.length
    ? `${kids.children.length} subcódigos · Clasificación CIE-10`
    : 'Clasificación CIE-10';

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 64,
        color: 'white',
        background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
      }}
    >
      <div
        style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, fontWeight: 600 }}
      >
        <span>{SITE_NAME}</span>
        {entry && (
          <span
            style={{
              border: '2px solid rgba(255,255,255,.4)',
              borderRadius: 99,
              padding: '6px 22px',
              fontSize: 26,
            }}
          >
            {TYPE_LABEL_ES[entry.type]}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 190, fontWeight: 800, lineHeight: 1 }}>{code}</div>
        <div
          style={{
            fontSize: desc.length > 70 ? 40 : 54,
            lineHeight: 1.2,
            marginTop: 12,
            maxWidth: 1060,
          }}
        >
          {desc.length > 120 ? `${desc.slice(0, 117)}…` : desc}
        </div>
      </div>
      <div style={{ fontSize: 26, opacity: 0.8 }}>{footer}</div>
    </div>,
    size
  );
}
