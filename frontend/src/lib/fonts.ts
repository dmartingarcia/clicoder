import { Instrument_Serif } from 'next/font/google';

/** Serif editorial de la landing y de las páginas de error. Una sola instancia compartida. */
export const serif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-serif',
});
