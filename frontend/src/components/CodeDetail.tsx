'use client';

import Link from 'next/link';
import type { Cie10Result, Cie10Child } from '@/lib/cie10';
import { CodeTree, type TreeAncestor } from '@/components/CodeTree';
import { useI18n } from '@/contexts/I18nContext';
import { buildAbout } from '@/lib/seo';
import { catalogLetters } from '@/lib/catalog';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  ArrowLeft,
  Stethoscope,
  Activity,
  FlaskConical,
  ChevronRight,
  FolderOpen,
} from 'lucide-react';

const TYPE_COLORS = {
  diagnosis: 'border-l-blue-400 bg-blue-50',
  procedure: 'border-l-indigo-400 bg-indigo-50',
  chemical: 'border-l-amber-400 bg-amber-50',
} as const;

const TYPE_ICONS = {
  diagnosis: Stethoscope,
  procedure: Activity,
  chemical: FlaskConical,
} as const;

function MetaRow({
  label,
  value,
  always = false,
}: {
  label: string;
  value: string | number | boolean | null | undefined;
  always?: boolean;
}) {
  if (!always && (value === null || value === undefined || value === '' || value === false))
    return null;
  return (
    <div className="flex gap-2 py-1 border-b border-gray-100 last:border-0 text-sm">
      <span className="text-gray-500 w-40 shrink-0">{label}</span>
      <span className="text-gray-800 font-medium">{String(value)}</span>
    </div>
  );
}

function DiagnosisDetail({ meta }: { meta: Record<string, unknown> }) {
  const { t } = useI18n();
  const flag = (v: unknown) => (v === true ? '✓' : null);
  const mark = (v: unknown) => (v === true ? '✓' : '✗');
  const ages = [meta.perinatal, meta.pediatric, meta.maternity, meta.adult];
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
        {t('cie10.age_groups')}
      </h2>
      <div className="bg-white rounded-lg p-3 space-y-0">
        <MetaRow label={t('cie10.perinatal')} value={mark(meta.perinatal)} always />
        <MetaRow label={t('cie10.pediatric')} value={mark(meta.pediatric)} always />
        <MetaRow label={t('cie10.maternity')} value={mark(meta.maternity)} always />
        <MetaRow label={t('cie10.adult')} value={mark(meta.adult)} always />
        {!ages.some((v) => v === true) && (
          <p className="pt-2 text-xs text-gray-500">{t('cie10.age_none')}</p>
        )}
        <MetaRow
          label={t('cie10.exclusive_gender')}
          value={
            meta.exclusive_gender === 'F'
              ? t('cie10.gender_female')
              : meta.exclusive_gender === 'M'
                ? t('cie10.gender_male')
                : (meta.exclusive_gender as string)
          }
        />
        <MetaRow label={t('cie10.poa_exempt')} value={flag(meta.poa_exempt)} />
        <MetaRow label={t('cie10.no_principal')} value={flag(meta.no_principal)} />
      </div>
    </div>
  );
}

function ProcedureDetail({ meta }: { meta: Record<string, unknown> }) {
  const { t } = useI18n();
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
        {t('cie10.procedure_details')}
      </h2>
      <div className="bg-white rounded-lg p-3 space-y-0">
        <MetaRow label={t('cie10.class')} value={meta.class_name as string} />
        <MetaRow label={t('cie10.subclass')} value={meta.subclass_name as string} />
        <MetaRow label={t('cie10.procedure')} value={meta.procedure as string} />
        <MetaRow label={t('cie10.localization')} value={meta.localization as string} />
        <MetaRow label={t('cie10.approach')} value={meta.approach as string} />
        <MetaRow label={t('cie10.device')} value={meta.device as string} />
        <MetaRow label={t('cie10.calification')} value={meta.calification as string} />
        <MetaRow label={t('cie10.gender')} value={meta.gender as string} />
        <MetaRow label={t('cie10.times_selected')} value={meta.times_selected as number} />
      </div>
      {Boolean(meta.definition) && (
        <div className="mt-3 bg-white rounded-lg p-3">
          <p className="text-xs text-gray-500 mb-1">{t('cie10.definition')}</p>
          <p className="text-sm text-gray-700">{meta.definition as string}</p>
        </div>
      )}
    </div>
  );
}

function ChemicalDetail({ meta }: { meta: Record<string, unknown> }) {
  const { t } = useI18n();
  const allCodes = Array.isArray(meta.all_codes) ? (meta.all_codes as string[]) : [];
  const intents = [
    t('cie10.chem_accidental'),
    t('cie10.chem_self_harm'),
    t('cie10.chem_assault'),
    t('cie10.chem_undetermined'),
    t('cie10.chem_adverse'),
    t('cie10.chem_underdosing'),
  ];
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
        {t('cie10.variant_codes')}
      </h2>
      <div className="bg-white rounded-lg p-3 space-y-2">
        {allCodes.map((code, i) => (
          <div key={code} className="flex items-center gap-3">
            <Link
              href={`/codes/${code}`}
              className="font-mono font-bold text-amber-700 hover:underline text-sm"
            >
              {code}
            </Link>
            <span className="text-xs text-gray-500">{intents[i] ?? ''}</span>
          </div>
        ))}
      </div>
      {Boolean(meta.notes) && (
        <div className="mt-3 bg-white rounded-lg p-3">
          <p className="text-xs text-gray-500 mb-1">{t('cie10.notes')}</p>
          <p className="text-sm text-gray-700">{meta.notes as string}</p>
        </div>
      )}
    </div>
  );
}

interface CodeDetailProps {
  code: string;
  entry: Cie10Result | null;
  initialChildren: Cie10Child[];
  ancestors: TreeAncestor[];
  about?: string | null;
  related?: TreeAncestor[];
}

export function CodeDetail({
  code,
  entry,
  initialChildren: children,
  ancestors,
  about,
  related = [],
}: CodeDetailProps) {
  const { t, locale, ready } = useI18n();

  const translated = ready && t('cie10.about_leaf') !== 'cie10.about_leaf';
  const aboutText =
    locale === 'es' || !translated
      ? about
      : buildAbout(
          code,
          entry,
          {
            parent: ancestors.length > 0 ? ancestors[ancestors.length - 1] : null,
            children: children.map((c) => ({ code: c.code, description: c.description ?? null })),
          },
          t
        );

  const letters = catalogLetters(code, entry?.type);

  const colorClass = entry
    ? (TYPE_COLORS[entry.type] ?? 'border-l-gray-300 bg-gray-50')
    : 'border-l-gray-300 bg-gray-50';
  const Icon = entry ? (TYPE_ICONS[entry.type] ?? Stethoscope) : FolderOpen;

  const typeLabel = entry
    ? entry.type === 'diagnosis'
      ? t('cie10.type_diagnosis')
      : entry.type === 'procedure'
        ? t('cie10.type_procedure')
        : t('cie10.type_chemical')
    : null;

  return (
    <main id="contenido" className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <nav aria-label="Ruta" className="flex items-center gap-1 text-sm text-gray-600 flex-wrap">
          <Link href="/" prefetch={false} className="hover:text-gray-700 flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> {t('cie10.back')}
          </Link>
          {ancestors.map(({ code: ancestor }) => (
            <span key={ancestor} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              <Link
                href={`/codes/${ancestor}`}
                prefetch={false}
                className="font-mono hover:text-gray-800 hover:underline"
              >
                {ancestor}
              </Link>
            </span>
          ))}
          <span className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3" />
            <span className="font-mono font-semibold text-gray-800">{code}</span>
          </span>
        </nav>

        {letters && (
          <nav aria-label={t('cie10.letters')}>
            <ul className="flex flex-wrap gap-1">
              {letters.letters.map((l) => (
                <li key={l}>
                  <Link
                    href={`/codes/${l}`}
                    prefetch={false}
                    aria-current={l === letters.active ? 'true' : undefined}
                    className={`flex h-7 w-7 items-center justify-center rounded font-mono text-xs font-semibold ${
                      l === letters.active
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {entry ? (
          <Card className={`p-6 border-l-4 ${colorClass}`}>
            <div className="flex items-start gap-4">
              <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-sm shrink-0">
                <Icon className="h-5 w-5 text-gray-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h1 className="font-mono font-bold text-xl text-gray-800">{entry.code}</h1>
                  {typeLabel && (
                    <Badge variant="outline" className="text-xs">
                      {typeLabel}
                    </Badge>
                  )}
                </div>
                <p className="text-gray-700 text-base leading-relaxed">{entry.description}</p>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="p-6 border-l-4 border-l-gray-300 bg-gray-50">
            <div className="flex items-start gap-4">
              <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-sm shrink-0">
                <FolderOpen className="h-5 w-5 text-gray-500" aria-hidden />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="font-mono font-bold text-xl text-gray-800">{code}</h1>
                <p className="text-sm text-gray-600 mt-1">{t('cie10.category')}</p>
              </div>
            </div>
          </Card>
        )}

        {aboutText && (
          <Card className="p-4">
            <p className="text-sm text-gray-600 leading-relaxed">{aboutText}</p>
            {related.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {related.map((r) => (
                  <li key={r.code}>
                    <Link
                      href={`/codes/${r.code}`}
                      prefetch={false}
                      title={r.description ?? undefined}
                      className="font-mono text-xs text-gray-700 bg-gray-100 hover:bg-gray-200 rounded px-2 py-1"
                    >
                      {r.code}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {entry?.metadata && Object.keys(entry.metadata).length > 0 && (
          <Card className="p-4">
            {entry.type === 'diagnosis' && <DiagnosisDetail meta={entry.metadata} />}
            {entry.type === 'procedure' && <ProcedureDetail meta={entry.metadata} />}
            {entry.type === 'chemical' && <ChemicalDetail meta={entry.metadata} />}
          </Card>
        )}

        {entry?.substances && entry.substances.length > 0 && (
          <Card className="p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">
              {t('cie10.substances')} ({entry.substances.length})
            </h2>
            <ul className="flex flex-wrap gap-1.5">
              {entry.substances.map((name) => (
                <li
                  key={name}
                  className="text-xs text-gray-700 bg-gray-100 rounded px-2 py-1 leading-snug"
                >
                  {name}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {(ancestors.length > 0 || children.length > 0) && (
          <Card className="p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3 flex items-center gap-1">
              <FolderOpen className="h-3.5 w-3.5" />
              {t('cie10.hierarchy')}
            </h2>
            <CodeTree
              ancestors={ancestors}
              current={{ code, description: entry?.description ?? null }}
              initialChildren={children}
            />
          </Card>
        )}
      </div>
    </main>
  );
}
