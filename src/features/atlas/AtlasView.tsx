import {useMemo, useRef} from 'react';
import {
  Compass,
  Filter,
  List,
  Map as MapIcon,
  Minus,
  Plus,
  Route,
  Search,
  X,
} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {getCollectibleSubtype, SECRETS} from '../../data/codexData';
import {useCodexStore} from '../../store/useCodexStore';
import type {SecretCategory} from '../../types/secret';
import {CustomPinSheet} from './CustomPinSheet';
import {FiltersSheet} from './FiltersSheet';
import {LeonidaMap, type LeonidaMapHandle} from './LeonidaMap';
import {SecretDetailSheet} from './SecretDetailSheet';
import {SecretsListView} from './SecretsListView';
import {useSecretProgress} from './useSecretProgress';

const QUICK_CHIPS: Array<{
  id: string;
  labelHr: string;
  labelEn: string;
  cats?: SecretCategory[];
  subtype?: 'flamingo';
}> = [
  {id: 'all', labelHr: 'Sve', labelEn: 'All'},
  {
    id: 'ufo_mystery',
    labelHr: 'NLO & Misteriji',
    labelEn: 'UFO & Mysteries',
    cats: ['ufo_supernatural', 'unsolved_mystery'],
  },
  {id: 'easter', labelHr: 'Uskršnja jaja', labelEn: 'Easter Eggs', cats: ['easter_egg']},
  {id: 'safehouse', labelHr: 'Sigurne kuće', labelEn: 'Safehouses', cats: ['safehouse']},
  {id: 'vehicles', labelHr: 'Vozila', labelEn: 'Vehicles', cats: ['vehicle_spawn']},
  {id: 'flamingos', labelHr: 'Flamingosi', labelEn: 'Flamingos', subtype: 'flamingo'},
  {id: 'stunt', labelHr: 'Skokovi', labelEn: 'Stunts', cats: ['stunt_jump']},
];

const REGION_JUMPS: Array<{id: string; label: string; x: number; y: number; zoom: number}> = [
  {id: 'vc', label: 'Vice City', x: 10132, y: 9135, zoom: 4},
  {id: 'keys', label: 'Keys', x: 8908, y: 12714, zoom: 4},
  {id: 'grass', label: 'Grassrivers', x: 8180, y: 11827, zoom: 4},
  {id: 'pg', label: 'Port Gellhorn', x: 6247, y: 6229, zoom: 4},
  {id: 'kalaga', label: 'Kalaga', x: 8199, y: 4464, zoom: 4},
  {id: 'ambrosia', label: 'Ambrosia', x: 8679, y: 6274, zoom: 4},
];

export function AtlasView() {
  const {t} = useTranslation();
  const mapRef = useRef<LeonidaMapHandle | null>(null);

  const language = useCodexStore((s) => s.language);
  const atlasViewMode = useCodexStore((s) => s.atlasViewMode);
  const setAtlasViewMode = useCodexStore((s) => s.setAtlasViewMode);
  const searchQuery = useCodexStore((s) => s.searchQuery);
  const setSearchQuery = useCodexStore((s) => s.setSearchQuery);
  const selectedCategories = useCodexStore((s) => s.selectedCategories);
  const setCategories = useCodexStore((s) => s.setCategories);
  const collectibleSubtype = useCodexStore((s) => s.collectibleSubtype);
  const setCollectibleSubtype = useCodexStore((s) => s.setCollectibleSubtype);
  const selectedRegions = useCodexStore((s) => s.selectedRegions);
  const nightOnlyFilter = useCodexStore((s) => s.nightOnlyFilter);
  const foundFilter = useCodexStore((s) => s.foundFilter);
  const showRegionLabels = useCodexStore((s) => s.showRegionLabels);
  const setFiltersOpen = useCodexStore((s) => s.setFiltersOpen);
  const selectedSecretId = useCodexStore((s) => s.selectedSecretId);
  const setSelectedSecretId = useCodexStore((s) => s.setSelectedSecretId);
  const mapJumpTarget = useCodexStore((s) => s.mapJumpTarget);
  const triggerMapJump = useCodexStore((s) => s.triggerMapJump);
  const plannerRouteIds = useCodexStore((s) => s.plannerRouteIds);
  const setPlannerRouteIds = useCodexStore((s) => s.setPlannerRouteIds);
  const setNewPinDraftCoords = useCodexStore((s) => s.setNewPinDraftCoords);
  const setSelectedCustomPinId = useCodexStore((s) => s.setSelectedCustomPinId);

  const {
    states: progressMap,
    customPins,
    toggleFound,
    toggleFavorite,
    saveNote,
    addCustomPin,
    deleteCustomPin,
  } = useSecretProgress();

  const filteredSecrets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SECRETS.filter((secret) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(secret.category)) {
        return false;
      }
      if (collectibleSubtype !== 'all') {
        const sub = getCollectibleSubtype(secret);
        if (sub !== collectibleSubtype) return false;
      }
      if (selectedRegions.length > 0 && !selectedRegions.includes(secret.region)) {
        return false;
      }
      if (nightOnlyFilter && !secret.timeWindow?.nightOnly) {
        return false;
      }
      const st = progressMap.get(secret.id);
      if (foundFilter === 'found' && !st?.found) return false;
      if (foundFilter === 'unfound' && st?.found) return false;
      if (foundFilter === 'favorites' && !st?.favorite) return false;

      if (q) {
        const haystack = `${secret.title.hr} ${secret.title.en} ${secret.summary.hr} ${secret.summary.en} ${secret.region}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    searchQuery,
    selectedCategories,
    collectibleSubtype,
    selectedRegions,
    nightOnlyFilter,
    foundFilter,
    progressMap,
  ]);

  const foundCount = useMemo(() => {
    let count = 0;
    progressMap.forEach((v) => {
      if (v.found) count += 1;
    });
    return count;
  }, [progressMap]);

  const activeFilterCount =
    selectedCategories.length +
    (collectibleSubtype !== 'all' ? 1 : 0) +
    selectedRegions.length +
    (nightOnlyFilter ? 1 : 0) +
    (foundFilter !== 'all' ? 1 : 0);

  const isQuickChipActive = (chip: (typeof QUICK_CHIPS)[number]) => {
    if (chip.id === 'all') {
      return selectedCategories.length === 0 && collectibleSubtype === 'all';
    }
    if (chip.subtype) {
      return collectibleSubtype === chip.subtype && selectedCategories.length === 0;
    }
    if (chip.cats) {
      return (
        collectibleSubtype === 'all' &&
        selectedCategories.length === chip.cats.length &&
        chip.cats.every((c) => selectedCategories.includes(c))
      );
    }
    return false;
  };

  const applyQuickChip = (chip: (typeof QUICK_CHIPS)[number]) => {
    if (chip.id === 'all') {
      setCategories([]);
      setCollectibleSubtype('all');
      return;
    }
    if (chip.subtype) {
      setCategories([]);
      setCollectibleSubtype(chip.subtype);
      return;
    }
    if (chip.cats) {
      setCollectibleSubtype('all');
      setCategories(chip.cats);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0614]">
      {/* Floating Top Search + Quick Filter Chips + Region Jump Chips */}
      <div className="pointer-events-none absolute inset-x-0 top-2.5 z-[800] px-3 flex flex-col gap-1.5">
        <div className="pointer-events-auto mx-auto flex w-full max-w-2xl items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B9AECB]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('common.searchPlaceholder')}
              className="h-11 w-full rounded-2xl border border-white/15 bg-[#140B24]/92 pl-9 pr-9 text-sm text-[#F7F3FF] placeholder:text-[#84779C] backdrop-blur-md shadow-lg focus:border-[#FF2E88] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#B9AECB] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="hidden sm:flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#140B24]/90 px-3 h-11 font-mono-code text-xs text-[#B9AECB] backdrop-blur-md">
            <strong className="text-[#F7F3FF]">{filteredSecrets.length}</strong>
            <span>/ {SECRETS.length}</span>
            <span className="text-[#19D3C5]">· ✓ {foundCount}</span>
          </div>
        </div>

        {/* Quick Category Bar */}
        <div className="pointer-events-auto mx-auto flex w-full max-w-2xl gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {QUICK_CHIPS.map((chip) => {
            const active = isQuickChipActive(chip);
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => applyQuickChip(chip)}
                className={`h-8 shrink-0 rounded-xl border px-2.5 text-[11px] font-semibold backdrop-blur-md transition ${
                  active
                    ? 'border-[#FF2E88] bg-[#FF2E88]/85 text-white shadow-md shadow-[#FF2E88]/25'
                    : 'border-white/15 bg-[#140B24]/85 text-[#E2D9F3] hover:bg-[#1D1133]'
                }`}
              >
                {language === 'hr' ? chip.labelHr : chip.labelEn}
              </button>
            );
          })}
        </div>

        {/* Quick Region Jump Bar (Map mode only) */}
        {atlasViewMode === 'map' && (
          <div className="pointer-events-auto mx-auto flex w-full max-w-2xl items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[10px] font-mono-code uppercase tracking-wider text-[#FFD166] bg-[#140B24]/85 border border-white/10 rounded-lg px-2 py-1 shrink-0">
              {t('atlas.quickJump')}:
            </span>
            {REGION_JUMPS.map((rj) => (
              <button
                key={rj.id}
                type="button"
                onClick={() => triggerMapJump(rj.x, rj.y, rj.zoom)}
                className="h-7 shrink-0 rounded-lg border border-white/10 bg-[#140B24]/85 px-2.5 text-[11px] font-semibold text-[#B9AECB] hover:border-[#19D3C5]/50 hover:text-white backdrop-blur-md transition"
              >
                {rj.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Map or List Canvas */}
      {atlasViewMode === 'map' ? (
        <LeonidaMap
          ref={mapRef}
          secrets={filteredSecrets}
          progressMap={progressMap}
          customPins={customPins}
          plannerRouteIds={plannerRouteIds}
          selectedSecretId={selectedSecretId}
          showRegionLabels={showRegionLabels}
          mapJumpTarget={mapJumpTarget}
          onSelectSecret={(id) => setSelectedSecretId(id)}
          onSelectCustomPin={(id) => setSelectedCustomPinId(id)}
          onRequestNewPin={(coords) => setNewPinDraftCoords(coords)}
        />
      ) : (
        <SecretsListView
          secrets={filteredSecrets}
          progressMap={progressMap}
          onSelectSecret={(id) => setSelectedSecretId(id)}
          onToggleFound={(id) => void toggleFound(id)}
        />
      )}

      {/* Bottom-left compact count + long-press hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[800] flex flex-col gap-1.5 items-start">
        {plannerRouteIds.length > 0 && (
          <button
            type="button"
            onClick={() => setPlannerRouteIds([])}
            className="pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#FF2E88]/60 bg-[#140B24]/92 px-3 text-xs font-semibold text-white backdrop-blur-md shadow-lg"
          >
            <Route className="h-3.5 w-3.5 text-[#FF8A3D]" />
            <span>{t('atlas.clearRoute')}</span>
            <X className="h-3.5 w-3.5 text-[#B9AECB]" />
          </button>
        )}
        <div className="rounded-xl border border-white/10 bg-[#0B0614]/82 px-2.5 py-1.5 text-[11px] font-mono-code text-[#B9AECB] backdrop-blur-md">
          <span>
            {filteredSecrets.length} / {SECRETS.length}
          </span>
          <span className="text-[#19D3C5]"> · ✓ {foundCount}</span>
          {customPins.length > 0 && (
            <span className="text-[#FFD166]"> · ⚑ {customPins.length}</span>
          )}
        </div>
      </div>

      {/* Bottom-right Thumb-First One-Handed Glass Dock */}
      <div className="pointer-events-auto absolute bottom-3 right-3 z-[800] flex flex-col items-end gap-2">
        {atlasViewMode === 'map' && (
          <div className="flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#140B24]/92 backdrop-blur-md shadow-xl">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Zoom in"
              className="flex h-12 w-12 items-center justify-center border-b border-white/10 text-[#F7F3FF] hover:bg-white/10 active:bg-white/15"
            >
              <Plus className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Zoom out"
              className="flex h-12 w-12 items-center justify-center border-b border-white/10 text-[#F7F3FF] hover:bg-white/10 active:bg-white/15"
            >
              <Minus className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.resetView()}
              title={t('atlas.resetView')}
              aria-label={t('atlas.resetView')}
              className="flex h-12 w-12 items-center justify-center text-[#19D3C5] hover:bg-white/10 active:bg-white/15"
            >
              <Compass className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-label={t('atlas.filters')}
            className="relative flex h-12 items-center gap-1.5 rounded-2xl border border-white/15 bg-[#140B24]/92 px-3.5 text-xs font-semibold text-[#F7F3FF] backdrop-blur-md shadow-xl hover:border-[#FF2E88]/60"
          >
            <Filter className="h-4 w-4 text-[#FF2E88]" />
            <span>{t('atlas.filters')}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FF2E88] px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setAtlasViewMode(atlasViewMode === 'map' ? 'list' : 'map')
            }
            aria-label={atlasViewMode === 'map' ? t('atlas.listView') : t('atlas.mapView')}
            className="flex h-12 items-center gap-1.5 rounded-2xl border border-white/15 bg-[#140B24]/92 px-3.5 text-xs font-semibold text-[#F7F3FF] backdrop-blur-md shadow-xl hover:border-[#19D3C5]/60"
          >
            {atlasViewMode === 'map' ? (
              <>
                <List className="h-4 w-4 text-[#19D3C5]" />
                <span>{t('atlas.listView')}</span>
              </>
            ) : (
              <>
                <MapIcon className="h-4 w-4 text-[#19D3C5]" />
                <span>{t('atlas.mapView')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <FiltersSheet progressMap={progressMap} />
      <SecretDetailSheet
        filteredSecrets={filteredSecrets}
        progressMap={progressMap}
        onToggleFound={(id) => void toggleFound(id)}
        onToggleFavorite={(id) => void toggleFavorite(id)}
        onSaveNote={(id, note) => void saveNote(id, note)}
      />
      <CustomPinSheet
        customPins={customPins}
        onAddPin={addCustomPin}
        onDeletePin={deleteCustomPin}
      />
    </div>
  );
}
