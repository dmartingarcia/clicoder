'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { searchCie10, type Cie10Result } from '@/lib/cie10';

const SUGGESTIONS = ['J45', 'hipertensión', 'fractura fémur', 'hidromorfona', 'neumonía'];
const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

const KIND: Record<Cie10Result['type'], string> = {
  diagnosis: 'Diagnóstico',
  procedure: 'Procedimiento',
  chemical: 'Sustancia',
};

export function LandingSearch() {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<{ term: string; items: Cie10Result[] } | null>(null);
  const term = q.trim();
  const active = term.length >= MIN_CHARS;
  const loading = active && found?.term !== term;

  useEffect(() => {
    if (term.length < MIN_CHARS) return;
    let cancelled = false;
    const id = setTimeout(async () => {
      const items = await searchCie10(term, 6);
      if (!cancelled) setFound({ term, items });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [term]);

  const items = active && found?.term === term ? found.items : [];

  return (
    <div className="lp-search" id="buscar">
      <label htmlFor="lp-q" className="lp-sr">
        Buscar en la CIE-10-ES por código o por palabra
      </label>
      <div className="lp-bin">
        <Search aria-hidden size={22} />
        <input
          id="lp-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Busca por código o palabra…"
          autoComplete="off"
          spellCheck={false}
          aria-controls="lp-results"
        />
      </div>
      <div className="lp-res" id="lp-results" aria-live="polite">
        {!active && <p className="lp-hint">Escribe al menos dos letras para buscar.</p>}
        {loading && <p className="lp-hint">Buscando…</p>}
        {active && !loading && items.length === 0 && (
          <p className="lp-hint">Sin resultados para «{term}».</p>
        )}
        {items.map((r) => (
          <Link
            key={`${r.type}-${r.code}-${r.description}`}
            href={`/codes/${r.code}`}
            prefetch={false}
          >
            <b>{r.code}</b>
            <em>{r.description}</em>
            <span className="lp-kind">{KIND[r.type]}</span>
          </Link>
        ))}
      </div>
      <div className="lp-chips">
        <span>Prueba con</span>
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={() => setQ(s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
