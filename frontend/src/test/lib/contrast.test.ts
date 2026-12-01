import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(__dirname, '../../app/landing.css'), 'utf8');

/** Variables de la paleta, leídas del propio CSS: si alguien las cambia, este test lo comprueba. */
const expand = (hex: string) =>
  hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex;

const vars = Object.fromEntries(
  [...css.matchAll(/--([a-z0-9]+):(#[0-9a-fA-F]{3,6})(?![0-9a-fA-F])/g)].map((m) => [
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
  ['texto principal sobre el fondo', () => v('ink'), () => v('bg'), 4.5],
  ['texto secundario sobre el fondo', () => v('soft'), () => v('bg'), 4.5],
  ['texto atenuado sobre el fondo', () => v('mute'), () => v('bg'), 4.5],
  ['texto atenuado sobre tarjeta', () => v('mute'), () => v('card'), 4.5],
  ['texto atenuado sobre etiqueta', () => v('mute'), () => v('chip'), 4.5],
  ['azul de énfasis sobre el fondo', () => '#1d4fd0', () => v('bg'), 4.5],
  ['azul de énfasis sobre tarjeta', () => '#1d4fd0', () => v('card'), 4.5],
  ['azul de énfasis sobre etiqueta', () => '#1d4fd0', () => v('chip'), 4.5],
  ['azul sobre el fondo (texto de gran tamaño en cursiva)', () => v('blue'), () => v('bg'), 3],
  ['blanco sobre botón primario (hover)', () => '#ffffff', () => '#1d4fd0', 4.5],
  ['blanco sobre botón primario (reposo)', () => '#ffffff', () => v('blue'), 4.5],
  ['blanco sobre botón de la banda final', () => '#1d2f94', () => '#ffffff', 4.5],
  ['blanco sobre la banda final, zona clara', () => '#ffffff', () => '#3560e0', 4.5],
  ['blanco sobre la banda final, zona oscura', () => '#ffffff', () => '#2f2bb0', 4.5],
  ['validado sobre su sello', () => '#15803d', () => '#dcfce7', 4.5],
  ['rechazado sobre su sello', () => '#b91c1c', () => '#fee2e2', 4.5],
  ['párrafo sobre tarjeta oscura (inicio)', () => '#b7c0ee', () => v('navy'), 4.5],
  ['párrafo sobre tarjeta oscura (fin)', () => '#b7c0ee', () => '#17205a', 4.5],
  ['texto atenuado del árbol', () => '#aab3e8', () => '#0a1030', 4.5],
  ['códigos del árbol', () => '#67e8f9', () => '#0a1030', 4.5],
  ['fila actual del árbol', () => v('ink'), () => '#b6eefb', 4.5],
  ['marco del buscador', () => v('blue'), () => v('card'), 3],
  ['filetes y bordes de campos', () => v('ink'), () => v('card'), 3],
];

describe('contraste WCAG 2.2 AA de la landing', () => {
  it('lee la paleta del CSS', () => {
    for (const k of ['bg', 'ink', 'mute', 'blue', 'card', 'navy', 'chip', 'soft']) {
      expect(vars[k]).toBeDefined();
    }
  });

  it.each(PAIRS)('%s', (_name, fg, bg, min) => {
    const ratio = contrast(fg(), bg());
    expect(ratio, `${fg()} sobre ${bg()} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
  });
});
