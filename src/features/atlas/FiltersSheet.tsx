import {useMemo} from 'react';
import {Moon, RotateCcw} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {BottomSheet} from '../../components/ui/BottomSheet';
import {
  CATEGORY_META,
  getCollectibleSubtype,
  SECRETS,
  type CollectibleSubtype,
} from '../../data/codexData';
import {ALL_CATEGORIES, useCodexStore, type FoundFilter} from '../../store/useCodexStore';
import type {SecretStateRecord} from '../../types/codex';
import type {LeonidaRegion} from '../../types/secret';

const ALL_REGIONS: LeonidaRegion[] = [
  'vice_city',
  'vice_dale_county',
  'leonida_keys',
  'grassrivers',
  'port_gellhorn',
  'ambrosia',
  'mount_kalaga',
  'leonard_county',
  'kelly_county',
  'mariana_county',
  'offshore',
];

const COLLECTIBLE_SUBTYPES: CollectibleSubtype[] = [
  'all',
  'flamingo',
  'doubloon',
  'card',
  'watch',
  'other',
];

interface FiltersSheetProps {
  progressMap: Map<string, SecretStateRecord>;
}

export function FiltersSheet({progressMap}: FiltersSheetProps) {
  const {t} = useTranslation();
  const filtersOpen = useCodexStore((s) => s.filtersOpen);
  const setFiltersOpen = useCodexStore((s) => s.setFiltersOpen);
  const selectedCategories = useCodexStore((s) => s.selectedCategories);
  const toggleCategory = useCodexStore((s) => s.toggleCategory);
  const collectibleSubtype = useCodexStore((s) => s.collectibleSubtype);
  const setCollectibleSubtype = useCodexStore((s) => s.setCollectibleSubtype);
  const selectedRegions = useCodexStore((s) => s.selectedRegions);
  const toggleRegion = useCodexStore((s) => s.toggleRegion);
  const nightOnlyFilter = useCodexStore((s) => s.nightOnlyFilter);
  const setNightOnlyFilter = useCodexStore((s) => s.setNightOnlyFilter);
  const foundFilter = useCodexStore((s) => s.foundFilter);
  const setFoundFilter = useCodexStore((s) => s.setFoundFilter);
  const showRegionLabels = useCodexStore((s) => s.showRegionLabels);
  const setShowRegionLabels = useCodexStore((s) => s.setShowRegionLabels);
  const resetAtlasFilters = useCodexStore((s) => s.resetAtlasFilters);

  const stats = useMemo(() => {
    const catStats: Record<string, {found: number; total: number}> = {};
    const regStats: Record<string, {found: number; total: number}> = {};
    const subStats: Record<string, {found: number; total: number}> = {
      all: {found: 0, total: 0},
      flamingo: {found: 0, total: 0},
      doubloon: {found: 0, total: 0},
      card: {found: 0, total: 0},
      watch: {found: 0, total: 0},
      other: {found: 0, total: 0},
    };
    let totalFound = 0;

    for (const cat of ALL_CATEGORIES) {
      catStats[cat] = {found: 0, total: 0};
    }
    for (const reg of ALL_REGIONS) {
      regStats[reg] = {found: 0, total: 0};
    }

    for (const s of SECRETS) {
      const isFound = progressMap.get(s.id)?.found ?? false;
      if (isFound) totalFound += 1;

      const c = catStats[s.category];
      if (c) {
        c.total += 1;
        if (isFound) c.found += 1;
      }

      const r = regStats[s.region];
      if (r) {
        r.total += 1;
        if (isFound) r.found += 1;
      }

      const sub = getCollectibleSubtype(s);
      if (sub) {
        subStats.all.total += 1;
        subStats[sub].total += 1;
        if (isFound) {
          subStats.all.found += 1;
          subStats[sub].found += 1;
        }
      }
    }

    return {catStats, regStats, subStats, totalFound};
  }, [progressMap]);

  const totalPct =
    SECRETS.length > 0 ? Math.round((stats.totalFound / SECRETS.length) * 100) : 0;

  const progressOptions: Array<{id: FoundFilter; label: string}> = [
    {id: 'all', label: t('atlas.all')},
    {id: 'unfound', label: t('atlas.unfound')},
    {id: 'found', label: t('atlas.foundOnly')},
    {id: 'favorites', label: t('atlas.favoritesOnly')},
  ];

  return (
    <BottomSheet
      open={filtersOpen}
      onClose={() => setFiltersOpen(false)}
      title={t('atlas.filters')}
    >
      <div className="space-y-5">
        {/* Overall Leonida Completion Progress */}
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F7F3FF]">
              {t('atlas.overallProgress')}
            </span>
            <span className="font-mono-code font-bold text-[#19D3C5]">
              {stats.totalFound} / {SECRETS.length} ({totalPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF2E88] via-[#FF8A3D] to-[#19D3C5] transition-all"
              style={{width: `${totalPct}%`}}
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#B9AECB]">
            {t('atlas.progressFilter')}
          </span>
          <button
            type="button"
            onClick={resetAtlasFilters}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-semibold text-[#B9AECB] hover:text-white transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('common.reset')}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {progressOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFoundFilter(opt.id)}
              className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold transition ${
                foundFilter === opt.id
                  ? 'border-[#FF2E88] bg-[#FF2E88]/20 text-white'
                  : 'border-white/10 bg-white/5 text-[#B9AECB]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <label className="flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5">
            <span className="flex items-center gap-2 text-sm text-[#F7F3FF]">
              <Moon className="h-4 w-4 text-[#FFD166]" />
              {t('atlas.nightOnly')}
            </span>
            <input
              type="checkbox"
              checked={nightOnlyFilter}
              onChange={(e) => setNightOnlyFilter(e.target.checked)}
              className="h-4 w-4 accent-[#FF2E88]"
            />
          </label>

          <label className="flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5">
            <span className="text-sm text-[#F7F3FF]">{t('atlas.regionLabels')}</span>
            <input
              type="checkbox"
              checked={showRegionLabels}
              onChange={(e) => setShowRegionLabels(e.target.checked)}
              className="h-4 w-4 accent-[#19D3C5]"
            />
          </label>
        </div>

        {/* Category Filters with Progress Bars */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#B9AECB]">
            {t('atlas.categoryStats')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ALL_CATEGORIES.map((cat) => {
              const active = selectedCategories.includes(cat);
              const meta = CATEGORY_META[cat];
              const st = stats.catStats[cat] ?? {found: 0, total: 0};
              const pct = st.total > 0 ? Math.round((st.found / st.total) * 100) : 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition ${
                    active
                      ? 'border-[#FF2E88] bg-[#FF2E88]/15 text-white'
                      : 'border-white/10 bg-white/5 text-[#B9AECB]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2 text-xs font-semibold">
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#0B0614]"
                        style={{backgroundColor: meta.color}}
                      >
                        {meta.glyph}
                      </span>
                      <span className="truncate text-[#F7F3FF]">
                        {t(`categories.${cat}`)}
                      </span>
                    </span>
                    <span className="font-mono-code text-[11px] text-[#B9AECB] shrink-0">
                      {st.found}/{st.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collectible Sub-Filters */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#B9AECB]">
            {t('collectibleSubtypes.title')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COLLECTIBLE_SUBTYPES.map((sub) => {
              const active = collectibleSubtype === sub;
              const st = stats.subStats[sub];
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setCollectibleSubtype(sub)}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-[#19D3C5] bg-[#19D3C5]/20 text-white'
                      : 'border-white/10 bg-white/5 text-[#B9AECB]'
                  }`}
                >
                  {t(`collectibleSubtypes.${sub}`)}{' '}
                  <span className="font-mono-code text-[11px] opacity-80">
                    {st.found}/{st.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Regions with Found / Total */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#B9AECB]">
            {t('atlas.regionStats')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ALL_REGIONS.map((reg) => {
              const active = selectedRegions.includes(reg);
              const st = stats.regStats[reg] ?? {found: 0, total: 0};
              const pct = st.total > 0 ? Math.round((st.found / st.total) * 100) : 0;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => toggleRegion(reg)}
                  className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3 text-left text-xs font-semibold transition ${
                    active
                      ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-white'
                      : 'border-white/10 bg-white/5 text-[#B9AECB]'
                  }`}
                >
                  <span className="truncate text-[#F7F3FF]">{t(`regions.${reg}`)}</span>
                  <span className="font-mono-code text-[11px] shrink-0">
                    {st.found}/{st.total} ({pct}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
