import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(__dirname, '../../app/landing.css'), 'utf8');

/** Variables de la paleta, leídas del propio CSS: si alguien las cambia, este test lo comprueba. */
const expand = (hex: string) =>
  hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex;

const vars = Object.fromEntries(
  [...css.matchAll(/--([a-z]+):(#[0-9a-fA-F]{3,6})(?![0-9a-fA-F])/g)].map((m) => [
    m[1],
    expand(m[2]),
  ])
);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const v = (name: string) => {
  expect(vars[name], `variable --${name} no encontrada en landing.css`).toBeDefined();
  return vars[name];
};

// [descripción, color de texto, fondo, mínimo]. 4.5 = AA texto normal; 3 = AA texto grande y componentes.
const PAIRS: [string, () => string, () => string, number][] = [
  ['texto principal sobre papel', () => v('ink'), () => v('paper'), 4.5],
  ['texto atenuado sobre papel', () => v('mute'), () => v('paper'), 4.5],
  ['texto atenuado sobre tarjeta', () => v('mute'), () => v('card'), 4.5],
  ['texto secundario sobre papel', () => v('soft'), () => v('paper'), 4.5],
  ['acento sobre papel', () => v('accent'), () => v('paper'), 4.5],
  ['acento sobre tarjeta', () => v('accent'), () => v('card'), 4.5],
  ['acento sobre el degradado del héroe', () => v('accent'), () => '#ebefff', 4.5],
  ['texto atenuado sobre el degradado del héroe', () => v('mute'), () => '#ebefff', 4.5],
  ['blanco sobre botón (reposo)', () => '#ffffff', () => v('ink'), 4.5],
  ['blanco sobre botón (hover)', () => '#ffffff', () => v('accent'), 4.5],
  ['texto sobre resaltado', () => v('ink'), () => v('mark'), 4.5],
  ['rechazado sobre tarjeta', () => '#b4341c', () => v('card'), 4.5],
  ['rechazado sobre su caja', () => '#b4341c', () => '#fdf3ef', 4.5],
  ['texto sobre la caja de rechazo', () => v('soft'), () => '#fdf3ef', 4.5],
  ['texto atenuado sobre fila resaltada', () => v('mute'), () => '#eef2ff', 4.5],
  ['acento sobre fila resaltada', () => v('accent'), () => '#eef2ff', 4.5],
  ['párrafo sobre bloque oscuro', () => '#b9c1ee', () => v('dark'), 4.5],
  ['rótulo sobre bloque oscuro', () => '#8f98cf', () => v('dark'), 4.5],
  ['texto atenuado del árbol', () => '#8f98cf', () => '#131a49', 4.5],
  ['códigos del árbol', () => '#67e8f9', () => '#131a49', 4.5],
  ['texto de la fila actual del árbol', () => v('ink'), () => v('mark'), 4.5],
  ['filetes y bordes de campos', () => v('ink'), () => v('card'), 3],
];

describe('contraste WCAG 2.2 AA de la landing', () => {
  it('lee la paleta del CSS', () => {
    for (const k of ['paper', 'ink', 'mute', 'accent', 'card', 'dark', 'mark', 'soft']) {
      expect(vars[k]).toBeDefined();
    }
  });

  it.each(PAIRS)('%s', (_name, fg, bg, min) => {
    const ratio = contrast(fg(), bg());
    expect(ratio, `${fg()} sobre ${bg()} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
  });

  it('el borde del buscador (ink) se distingue del fondo', () => {
    expect(contrast(v('ink'), v('card'))).toBeGreaterThanOrEqual(3);
  });
});
