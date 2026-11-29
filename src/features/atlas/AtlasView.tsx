import {Filter, List, Map as MapIcon, Search, X} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import regionsRaw from '@/data/regions.json';
import secretsRaw from '@/data/secrets.json';
import {codexDb, type SecretStateRow} from '@/src/db/codexDb';
import {useCodexStore} from '@/src/store/useCodexStore';
import type {Secret} from '@/src/types';
import {FiltersSheet} from './FiltersSheet';
import {LeonidaMap, type MapRegionLabel} from './LeonidaMap';
import {SecretDetailSheet} from './SecretDetailSheet';
import {SecretsList} from './SecretsList';

const ALL_SECRETS = secretsRaw as Secret[];
const ALL_REGIONS = regionsRaw as MapRegionLabel[];

export function AtlasView() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const searchQuery = useCodexStore((s) => s.searchQuery);
  const setSearchQuery = useCodexStore((s) => s.setSearchQuery);
  const selectedCategories = useCodexStore((s) => s.selectedCategories);
  const selectedRegions = useCodexStore((s) => s.selectedRegions);
  const selectedStatuses = useCodexStore((s) => s.selectedStatuses);
  const nightOnlyFilter = useCodexStore((s) => s.nightOnlyFilter);
  const hideFoundFilter = useCodexStore((s) => s.hideFoundFilter);
  const activeSecretId = useCodexStore((s) => s.activeSecretId);
  const setActiveSecretId = useCodexStore((s) => s.setActiveSecretId);

  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [secretStates, setSecretStates] = useState<Record<string, SecretStateRow>>({});

  // Load persisted secret states from Dexie
  useEffect(() => {
    let active = true;
    void codexDb.secretStates.toArray().then((rows) => {
      if (!active) return;
      const map: Record<string, SecretStateRow> = {};
      for (const r of rows) map[r.secretId] = r;
      setSecretStates(map);
    });
    return () => {
      active = false;
    };
  }, []);

  // Support deep link ?secret=<id>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const deepId = params.get('secret');
    if (deepId && ALL_SECRETS.some((s) => s.id === deepId)) {
      setActiveSecretId(deepId);
    }
  }, [setActiveSecretId]);

  const foundMap = useMemo(() => {
    const out: Record<string, boolean> = {};
    for (const [id, row] of Object.entries(secretStates)) {
      if (row.found) out[id] = true;
    }
    return out;
  }, [secretStates]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of ALL_SECRETS) {
      counts[s.category] = (counts[s.category] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredSecrets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_SECRETS.filter((s) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(s.category)) {
        return false;
      }
      if (selectedRegions.length > 0 && !selectedRegions.includes(s.region)) {
        return false;
      }
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(s.status)) {
        return false;
      }
      if (nightOnlyFilter && !s.timeWindow?.nightOnly) {
        return false;
      }
      if (hideFoundFilter && foundMap[s.id]) {
        return false;
      }
      if (q) {
        const title = (language === 'hr' ? s.title.hr : s.title.en).toLowerCase();
        const summary = (language === 'hr' ? s.summary.hr : s.summary.en).toLowerCase();
        if (!title.includes(q) && !summary.includes(q) && !s.region.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [
    searchQuery,
    selectedCategories,
    selectedRegions,
    selectedStatuses,
    nightOnlyFilter,
    hideFoundFilter,
    foundMap,
    language,
  ]);

  const activeFilterCount =
    selectedCategories.length +
    selectedRegions.length +
    selectedStatuses.length +
    (nightOnlyFilter ? 1 : 0) +
    (hideFoundFilter ? 1 : 0);

  const totalFound = Object.values(foundMap).filter(Boolean).length;

  const activeSecret = useMemo(
    () => ALL_SECRETS.find((s) => s.id === activeSecretId) ?? null,
    [activeSecretId],
  );

  const activeIndex = useMemo(() => {
    if (!activeSecret) return -1;
    return filteredSecrets.findIndex((s) => s.id === activeSecret.id);
  }, [activeSecret, filteredSecrets]);

  const handleStep = (delta: -1 | 1) => {
    if (filteredSecrets.length === 0) return;
    const baseIdx = activeIndex >= 0 ? activeIndex : 0;
    const nextIdx = (baseIdx + delta + filteredSecrets.length) % filteredSecrets.length;
    setActiveSecretId(filteredSecrets[nextIdx].id);
  };

  const upsertSecretState = async (
    secretId: string,
    patch: Partial<Pick<SecretStateRow, 'found' | 'favorite' | 'personalNote'>>,
  ) => {
    const existing = secretStates[secretId] ?? {
      secretId,
      found: false,
      favorite: false,
      personalNote: '',
      updatedAt: new Date().toISOString(),
    };
    const next: SecretStateRow = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    setSecretStates((prev) => ({...prev, [secretId]: next}));
    await codexDb.secretStates.put(next);
  };

  return (
    <div
      className={
        isFullscreen && viewMode === 'map'
          ? 'fixed inset-0 z-40 bg-[#0B0614] p-2 sm:p-3 flex flex-col'
          : 'flex flex-col h-[calc(100dvh-124px)] min-h-[500px] gap-3'
      }
    >
      {/* Floating GTABase-inspired Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className="touch-target inline-flex items-center gap-2 rounded-xl bg-[#140B24] border border-white/15 px-3.5 text-xs font-bold tracking-wider text-[#F7F3FF] hover:bg-[#1C1033] shrink-0"
        >
          <Filter className="h-4 w-4 text-[#FF2E88]" aria-hidden="true" />
          <span>{t('atlas.filtersBtn')}</span>
          {activeFilterCount > 0 && (
            <span className="font-mono-code text-[#19D3C5]">({activeFilterCount})</span>
          )}
        </button>

        <div className="relative flex-1 min-w-[160px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9382B3]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('atlas.searchPlaceholder')}
            className="h-[48px] w-full rounded-xl border border-white/15 bg-[#140B24] pl-9 pr-9 text-sm text-[#F7F3FF] placeholder:text-[#9382B3]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t('common.reset')}
              className="absolute right-1 top-1/2 -translate-y-1/2 touch-target flex items-center justify-center text-[#9382B3] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center rounded-xl border border-white/15 bg-[#140B24] p-1 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            aria-pressed={viewMode === 'map'}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
              viewMode === 'map'
                ? 'sunset-gradient text-white'
                : 'text-[#C4B5DF] hover:text-white'
            }`}
          >
            <MapIcon className="h-4 w-4" aria-hidden="true" />
            <span>{t('atlas.mapMode')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsFullscreen(false);
              setViewMode('list');
            }}
            aria-pressed={viewMode === 'list'}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
              viewMode === 'list'
                ? 'sunset-gradient text-white'
                : 'text-[#C4B5DF] hover:text-white'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
            <span>{t('atlas.listMode')}</span>
          </button>
        </div>
      </div>

      {/* Compact Unboxed Progress Metadata */}
      <div className="flex items-center justify-between gap-3 px-1 text-xs text-[#C4B5DF]">
        <div className="flex items-center gap-2">
          <span className="font-mono-code text-[#19D3C5]">
            {totalFound}/{ALL_SECRETS.length}
          </span>
          <span>{t('atlas.foundProgress')}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-code">
            {filteredSecrets.length} {t('atlas.visiblePins')}
          </span>
        </div>
      </div>

      {/* Active Viewport */}
      {viewMode === 'map' ? (
        <div className="flex-1 min-h-0">
          <LeonidaMap
            secrets={filteredSecrets}
            regions={ALL_REGIONS}
            foundMap={foundMap}
            selectedSecretId={activeSecretId}
            onSelectSecret={(s) => setActiveSecretId(s.id)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen((f) => !f)}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-1 pb-4">
          <SecretsList
            secrets={filteredSecrets}
            foundMap={foundMap}
            onSelectSecret={(s) => setActiveSecretId(s.id)}
            onToggleFound={(id, next) => void upsertSecretState(id, {found: next})}
          />
        </div>
      )}

      <FiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        totalMatching={filteredSecrets.length}
        categoryCounts={categoryCounts}
      />

      <SecretDetailSheet
        key={activeSecret?.id ?? 'none'}
        secret={activeSecret}
        onClose={() => setActiveSecretId(null)}
        found={activeSecret ? Boolean(foundMap[activeSecret.id]) : false}
        favorite={activeSecret ? Boolean(secretStates[activeSecret.id]?.favorite) : false}
        personalNote={activeSecret ? (secretStates[activeSecret.id]?.personalNote ?? '') : ''}
        onToggleFound={(id, next) => void upsertSecretState(id, {found: next})}
        onToggleFavorite={(id, next) => void upsertSecretState(id, {favorite: next})}
        onSaveNote={(id, note) => void upsertSecretState(id, {personalNote: note})}
        onFocusOnMap={
          viewMode === 'list'
            ? (s) => {
                setViewMode('map');
                setActiveSecretId(s.id);
              }
            : undefined
        }
        currentIndex={activeIndex >= 0 ? activeIndex : 0}
        totalInView={filteredSecrets.length}
        onStep={handleStep}
      />
    </div>
  );
}
