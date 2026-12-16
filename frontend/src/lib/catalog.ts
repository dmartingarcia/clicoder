export const CATALOG_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export interface CatalogLetters {
  letters: string[];
  active: string;
}

export function catalogLetters(code: string, type?: string | null): CatalogLetters | null {
  if (type && type !== 'diagnosis') return null;
  const first = code.charAt(0).toUpperCase();
  if (!CATALOG_LETTERS.includes(first)) return null;
  return { letters: CATALOG_LETTERS, active: first };
}
