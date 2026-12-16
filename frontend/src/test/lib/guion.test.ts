import { describe, it, expect } from 'vitest';
import { cues, srt, vtt } from '@/lib/guion';
import guion from '../../../public/exposicion/guion.json';

describe('subtítulos de la exposición', () => {
  const todas = cues();

  it('hay al menos una frase por diapositiva, en orden y sin solaparse', () => {
    expect(todas.length).toBeGreaterThanOrEqual(guion.diapositivas.length);
    for (let i = 0; i < todas.length; i++) {
      expect(todas[i].fin).toBeGreaterThan(todas[i].ini);
      if (i > 0) expect(todas[i].ini).toBeGreaterThanOrEqual(todas[i - 1].fin - 1e-9);
    }
  });

  it('empieza tras el silencio inicial y termina dentro de la duración total', () => {
    expect(todas[0].ini).toBeCloseTo(1.5);
    const total = guion.diapositivas.reduce((a, d) => a + d.minutos * 60, 0);
    expect(todas[todas.length - 1].fin).toBeLessThanOrEqual(total);
  });

  it('cada frase cae dentro de la ventana de su diapositiva', () => {
    let t0 = 0;
    let n = 0;
    for (const d of guion.diapositivas) {
      const dur = d.minutos * 60;
      const frases = d.texto
        .trim()
        .split(/(?<=[.!?])\s+/)
        .filter(Boolean);
      for (let i = 0; i < frases.length; i++, n++) {
        expect(todas[n].texto).toBe(frases[i]);
        expect(todas[n].ini).toBeGreaterThanOrEqual(t0);
        expect(todas[n].fin).toBeLessThanOrEqual(t0 + dur);
      }
      t0 += dur;
    }
    expect(n).toBe(todas.length);
  });

  it('srt numera las frases y usa coma en los milisegundos', () => {
    const bloques = srt().trim().split('\n\n');
    expect(bloques).toHaveLength(todas.length);
    expect(bloques[0].split('\n')[0]).toBe('1');
    expect(bloques[0].split('\n')[1]).toMatch(/^\d\d:\d\d:\d\d,\d{3} --> \d\d:\d\d:\d\d,\d{3}$/);
    expect(bloques[0].split('\n').slice(2).join('\n')).toBe(todas[0].texto);
  });

  it('vtt lleva cabecera y usa punto en los milisegundos', () => {
    const v = vtt();
    expect(v.startsWith('WEBVTT\n\n')).toBe(true);
    expect(v).toMatch(/\d\d:\d\d:\d\d\.\d{3} --> \d\d:\d\d:\d\d\.\d{3}/);
    expect(v).toContain(todas[0].texto);
  });
});
