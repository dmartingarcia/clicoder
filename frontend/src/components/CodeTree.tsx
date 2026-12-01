'use client';

import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { fetchCie10Children, type Cie10Child } from '@/lib/cie10';
import { useI18n } from '@/contexts/I18nContext';

export interface TreeAncestor {
  code: string;
  description: string | null;
}

interface CodeTreeProps {
  ancestors: TreeAncestor[];
  current: TreeAncestor;
  initialChildren: Cie10Child[];
}

const ROW = 'flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm';
const GROUP = 'ml-5 pl-2 border-l border-dashed border-gray-300';

function Description({ text }: { text: string | null }) {
  const { t } = useI18n();
  return text ? (
    <span className="text-xs text-gray-600 leading-snug">{text}</span>
  ) : (
    <span className="text-xs italic text-gray-600">{t('cie10.category')}</span>
  );
}

function ChildNode({ node }: { node: Cie10Child }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [kids, setKids] = useState<Cie10Child[] | null>(null);
  const expandable = node.has_children !== false && (kids === null || kids.length > 0);

  const toggle = useCallback(async () => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (kids !== null) return;
    setLoading(true);
    const res = await fetchCie10Children(node.code);
    setKids(res.children);
    setLoading(false);
  }, [open, kids, node.code]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' && expandable && !open) {
      e.preventDefault();
      void toggle();
    } else if (e.key === 'ArrowLeft' && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <li role="treeitem" aria-expanded={expandable ? open : undefined} aria-selected={false}>
      <div className={`${ROW} hover:bg-gray-50`}>
        {expandable ? (
          <button
            type="button"
            onClick={toggle}
            onKeyDown={onKeyDown}
            aria-label={open ? t('cie10.collapse') : t('cie10.expand')}
            className="h-4 w-4 flex items-center justify-center text-gray-400 hover:text-gray-700"
            data-tree-focus
          >
            {loading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : open ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="h-4 w-4 text-center text-gray-300">•</span>
        )}
        <Link
          href={`/codes/${node.code}`}
          prefetch={false}
          onKeyDown={onKeyDown}
          className="flex items-baseline gap-2 min-w-0"
          data-tree-focus
        >
          <span className="font-mono font-bold shrink-0 min-w-16 text-gray-800">{node.code}</span>
          <Description text={node.description} />
        </Link>
      </div>
      {open && kids && kids.length > 0 && (
        <ul role="group" className={GROUP}>
          {kids.map((k) => (
            <ChildNode key={k.code} node={k} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function CodeTree({ ancestors, current, initialChildren }: CodeTreeProps) {
  const { t } = useI18n();
  const root = useRef<HTMLUListElement>(null);

  // Flechas arriba/abajo: foco entre los elementos visibles del árbol.
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = Array.from(
      root.current?.querySelectorAll<HTMLElement>('[data-tree-focus]') ?? []
    );
    const idx = items.indexOf(document.activeElement as HTMLElement);
    const next = items[idx + (e.key === 'ArrowDown' ? 1 : -1)];
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  // Cadena de ancestros anidada: solo el camino, sin hermanos.
  const renderChain = (i: number) => {
    if (i >= ancestors.length) {
      return (
        <li role="treeitem" aria-expanded aria-selected aria-current="page">
          <div className={`${ROW} bg-blue-50 border border-blue-200`}>
            <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
            <span className="font-mono font-bold text-blue-700 min-w-16">{current.code}</span>
            <span className="text-sm font-semibold text-gray-800">
              <Description text={current.description} />
            </span>
          </div>
          {initialChildren.length > 0 && (
            <ul role="group" className={GROUP}>
              {initialChildren.map((k) => (
                <ChildNode key={k.code} node={k} />
              ))}
            </ul>
          )}
        </li>
      );
    }
    const a = ancestors[i];
    return (
      <li role="treeitem" aria-expanded aria-selected={false}>
        <div className={`${ROW} hover:bg-gray-50`}>
          <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
          <Link
            href={`/codes/${a.code}`}
            prefetch={false}
            className="flex items-baseline gap-2 min-w-0"
            data-tree-focus
          >
            <span className="font-mono font-bold text-gray-800 min-w-16">{a.code}</span>
            <Description text={a.description} />
          </Link>
        </div>
        <ul role="group" className={GROUP}>
          {renderChain(i + 1)}
        </ul>
      </li>
    );
  };

  return (
    <nav aria-label={t('cie10.hierarchy')}>
      <ul role="tree" ref={root} onKeyDown={onKeyDown}>
        {renderChain(0)}
      </ul>
    </nav>
  );
}
