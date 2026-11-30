import guion from '../../public/exposicion/guion.json';

// Subtítulos de la exposición derivados de guion.json (única fuente editable).
// Los tiempos de cada frase se reparten en la ventana de su diapositiva según su longitud.
// Segundos de silencio al empezar cada diapositiva.
const MARGEN_INICIO = 1.5;
// Fracción final de la ventana de cada diapositiva sin voz.
const MARGEN_FIN = 0.05;

type Cue = { ini: number; fin: number; texto: string };

export function cues(): Cue[] {
  let t0 = 0;
  const out: Cue[] = [];
  for (const d of guion.diapositivas) {
    const dur = d.minutos * 60;
    const util = dur * (1 - MARGEN_FIN) - MARGEN_INICIO;
    const fs = d.texto
      .trim()
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean);
    const total = fs.reduce((a, f) => a + f.length, 0);
    let ini = t0 + MARGEN_INICIO;
    for (const f of fs) {
      const fin = ini + (util * f.length) / total;
      out.push({ ini, fin, texto: f });
      ini = fin;
    }
    t0 += dur;
  }
  return out;
}

const p = (n: number, w = 2) => String(n).padStart(w, '0');

function ts(s: number, sep: ',' | '.'): string {
  const ms = Math.round(s * 1000);
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`;
}

export const srt = () =>
  cues()
    .map((c, n) => `${n + 1}\n${ts(c.ini, ',')} --> ${ts(c.fin, ',')}\n${c.texto}\n`)
    .join('\n');

export const vtt = () =>
  'WEBVTT\n\n' +
  cues()
    .map((c) => `${ts(c.ini, '.')} --> ${ts(c.fin, '.')}\n${c.texto}\n`)
    .join('\n');
