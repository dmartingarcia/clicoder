/** HTML autocontenido para las respuestas del proxy (429 y 403): no puede depender del árbol de React. */

const STYLE = `
:root{color-scheme:light}
*{box-sizing:border-box}
body{margin:0;background:#f3f5ff;color:#0d1030;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.55}
main{max-width:640px;margin:0 auto;padding:88px 28px}
.logo{display:flex;align-items:center;gap:12px;font-weight:800;font-size:22px;letter-spacing:-.03em;margin-bottom:56px}
.tag{font:500 12px ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#646a8f;margin:0}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:46px;line-height:1.05;letter-spacing:-.01em;margin:10px 0 8px}
h1 em{color:#2563eb}
svg{display:block;width:100%;max-width:420px;height:48px;margin:10px 0 22px;color:#2563eb}
svg path{fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
svg circle{fill:currentColor}
p.l{font-size:18px;color:#3a4068;margin:0 0 20px}
dl{background:#fff;border:1px solid #d6dcf4;border-radius:4px;padding:4px 20px;box-shadow:5px 5px 0 #d6dcf4;margin:0 0 26px}
dl div{display:grid;grid-template-columns:120px 1fr;gap:12px;padding:10px 0;border-top:1px solid #d6dcf4;font-size:14.5px}
dl div:first-child{border-top:0}
dt{font:500 11px ui-monospace,monospace;letter-spacing:.07em;text-transform:uppercase;color:#646a8f;padding-top:3px}
dd{margin:0;color:#3a4068}
a.b{display:inline-block;background:#0d1030;color:#fff;text-decoration:none;border-radius:99px;padding:14px 24px;font-size:15px;font-weight:500}
a.s{margin-left:22px;color:#0d1030;font-size:15px}a.b:hover{background:#2563eb}a:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
@media(max-width:560px){h1{font-size:34px}dl div{grid-template-columns:1fr;gap:2px}}
`;

interface Page {
  status: number;
  tag: string;
  title: string;
  lead: string;
  sheet: [string, string][];
  /** Botón principal; por defecto, volver al inicio. */
  action?: { href: string; label: string };
}

function render({ status, tag, title, lead, sheet, action }: Page): string {
  const rows = sheet.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${status} · ${tag} | Clicoder</title><style>${STYLE}</style></head><body><main id="contenido"><div class="logo"><svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" focusable="false"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e7490"/><stop offset="1" stop-color="#14b8a6"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g)"/><rect x="13" y="10" width="38" height="47" rx="6" fill="#f4fbfa"/><rect x="22" y="5" width="20" height="11" rx="4" fill="#0b3b44"/><rect x="27" y="8" width="10" height="4" rx="2" fill="#f4fbfa"/><path d="M23 25v8a9 9 0 0 0 18 0v-8" fill="none" stroke="#0b3b44" stroke-width="3.6" stroke-linecap="round"/><circle cx="23" cy="24" r="2.6" fill="#0b3b44"/><circle cx="41" cy="24" r="2.6" fill="#0b3b44"/><path d="M32 42v3.5c0 3.6 2.6 5.5 6 5.5" fill="none" stroke="#0b3b44" stroke-width="3.6" stroke-linecap="round"/><circle cx="40.5" cy="51" r="4.6" fill="#f59e0b" stroke="#0b3b44" stroke-width="2.4"/></svg>Clicoder</div><p class="tag">Error ${status} · ${tag}</p><h1>${title}</h1><svg viewBox="0 0 420 48" aria-hidden="true" focusable="false"><path d="M0 24 H120 l6 -6 l6 6 H170 l7 -20 l9 40 l7 -20 H260 l8 -6 l10 6 H420"/><circle cx="410" cy="24" r="3.5"/></svg><p class="l">${lead}</p><dl>${rows}</dl><a class="b" href="${action?.href ?? '/'}">${action?.label ?? 'Volver al inicio'}</a>${action ? '<a class="s" href="/">Volver al inicio</a>' : ''}</main></body></html>`;
}

export function tooManyRequestsHtml(waitSeconds: number): string {
  return render({
    status: 429,
    tag: 'Demasiadas consultas',
    title: 'Un momento: <em>respira hondo.</em>',
    lead: `Has hecho muchas consultas seguidas y hemos pausado el acceso unos segundos. Vuelve a intentarlo en ${waitSeconds} segundos.`,
    sheet: [
      ['Código', '429'],
      ['Descripción', 'Demasiadas peticiones'],
      ['Prescripción', `Esperar ${waitSeconds} segundos`],
      ['Consejo', 'Iniciar sesión amplía el límite de consultas'],
    ],
    action: { href: '', label: 'Reintentar' },
  });
}

export function forbiddenHtml(): string {
  return render({
    status: 403,
    tag: 'Acceso restringido',
    title: 'Este acceso <em>no está permitido.</em>',
    lead: 'Las consultas automatizadas a las fichas no están permitidas. Si eres una persona, prueba desde un navegador convencional.',
    sheet: [
      ['Código', '403'],
      ['Descripción', 'Cliente automatizado no autorizado'],
      ['Tratamiento', 'Usar un navegador estándar'],
    ],
  });
}
