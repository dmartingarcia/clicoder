import { describe, it, expect } from 'vitest';
import { catalogLetters, CATALOG_LETTERS } from '@/lib/catalog';

describe('catalogLetters', () => {
  it('lists the 26 initial letters and marks the one of the current code', () => {
    const r = catalogLetters('J45.2', 'diagnosis');
    expect(r?.letters.length).toBe(26);
    expect(r?.letters[0]).toBe('A');
    expect(r?.letters[25]).toBe('Z');
    expect(r?.active).toBe('J');
  });

  it('works for categories without an entry in the catalog', () => {
    expect(catalogLetters('J4', null)?.active).toBe('J');
    expect(catalogLetters('J')?.active).toBe('J');
  });

  it('accepts lowercase codes', () => {
    expect(catalogLetters('e11.9', 'diagnosis')?.active).toBe('E');
  });

  it('does not show letters for procedures or numeric procedure codes', () => {
    expect(catalogLetters('0P8H0', 'procedure')).toBeNull();
    expect(catalogLetters('B20', 'procedure')).toBeNull();
    expect(catalogLetters('0P8H0')).toBeNull();
  });

  it('exposes every letter exactly once', () => {
    expect(new Set(CATALOG_LETTERS).size).toBe(26);
  });
});
