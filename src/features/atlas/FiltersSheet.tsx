import {Moon, RotateCcw} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {BottomSheet} from '@/src/components/ui/BottomSheet';
import {useCodexStore} from '@/src/store/useCodexStore';
import type {LeonidaRegion, SecretCategory, SecretStatus} from '@/src/types';
import {CATEGORY_VISUALS} from './mapIcons';

const ALL_CATEGORIES = Object.keys(CATEGORY_VISUALS) as SecretCategory[];

const ALL_REGIONS: Array<{id: LeonidaRegion; hr: string; en: string}> = [
  {id: 'vice_city', hr: 'Vice City', en: 'Vice City'},
  {id: 'vice_dale_county', hr: 'Vice-Dale County', en: 'Vice-Dale County'},
  {id: 'leonida_keys', hr: 'Leonida Keys', en: 'Leonida Keys'},
  {id: 'grassrivers', hr: 'Grassrivers', en: 'Grassrivers'},
  {id: 'port_gellhorn', hr: 'Port Gellhorn', en: 'Port Gellhorn'},
  {id: 'ambrosia', hr: 'Ambrosia', en: 'Ambrosia'},
  {id: 'mount_kalaga', hr: 'Mount Kalaga', en: 'Mount Kalaga'},
  {id: 'kelly_county', hr: 'Kelly County', en: 'Kelly County'},
  {id: 'leonard_county', hr: 'Leonard County', en: 'Leonard County'},
  {id: 'mariana_county', hr: 'Mariana County', en: 'Mariana County'},
  {id: 'offshore', hr: 'Otvoreno more', en: 'Offshore'},
];

const ALL_STATUSES: SecretStatus[] = ['confirmed', 'reported', 'unsolved'];

interface FiltersSheetProps {
  open: boolean;
  onClose: () => void;
  totalMatching: number;
  categoryCounts: Record<string, number>;
}

export function FiltersSheet({
  open,
  onClose,
  totalMatching,
  categoryCounts,
}: FiltersSheetProps) {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const selectedCategories = useCodexStore((s) => s.selectedCategories);
  const selectedRegions = useCodexStore((s) => s.selectedRegions);
  const selectedStatuses = useCodexStore((s) => s.selectedStatuses);
  const nightOnlyFilter = useCodexStore((s) => s.nightOnlyFilter);
  const hideFoundFilter = useCodexStore((s) => s.hideFoundFilter);

  const toggleCategory = useCodexStore((s) => s.toggleCategory);
  const toggleRegion = useCodexStore((s) => s.toggleRegion);
  const toggleStatus = useCodexStore((s) => s.toggleStatus);
  const setNightOnlyFilter = useCodexStore((s) => s.setNightOnlyFilter);
  const setHideFoundFilter = useCodexStore((s) => s.setHideFoundFilter);
  const resetMapFilters = useCodexStore((s) => s.resetMapFilters);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('atlas.filtersTitle')}
      subtitle={t('atlas.matchingCount', {count: totalMatching})}
      footer={
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={resetMapFilters}
            className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#C4B5DF] hover:text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t('common.reset')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="touch-target flex-1 rounded-xl sunset-gradient px-4 py-2.5 text-sm font-semibold text-white"
          >
            {t('atlas.applyFilters', {count: totalMatching})}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setNightOnlyFilter(!nightOnlyFilter)}
            aria-pressed={nightOnlyFilter}
            className={`touch-target flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium border transition-colors ${
              nightOnlyFilter
                ? 'border-[#FFD166]/50 bg-[#FFD166]/15 text-[#FFD166]'
                : 'border-white/10 bg-white/5 text-[#C4B5DF]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Moon className="h-4 w-4" aria-hidden="true" />
              {t('atlas.nightOnly')}
            </span>
            <span className="text-xs font-mono-code">{nightOnlyFilter ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setHideFoundFilter(!hideFoundFilter)}
            aria-pressed={hideFoundFilter}
            className={`touch-target flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium border transition-colors ${
              hideFoundFilter
                ? 'border-[#19D3C5]/50 bg-[#19D3C5]/15 text-[#19D3C5]'
                : 'border-white/10 bg-white/5 text-[#C4B5DF]'
            }`}
          >
            <span>{t('atlas.hideFound')}</span>
            <span className="text-xs font-mono-code">{hideFoundFilter ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-[#9382B3] mb-2.5">
            {t('atlas.categories')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ALL_CATEGORIES.map((cat) => {
              const vis = CATEGORY_VISUALS[cat];
              const active = selectedCategories.includes(cat);
              const count = categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  aria-pressed={active}
                  className={`touch-target flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm border transition-colors ${
                    active
                      ? 'border-white/40 bg-white/12 text-white'
                      : 'border-white/10 bg-white/5 text-[#C4B5DF] hover:bg-white/8'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0"
                      style={{backgroundColor: vis.color}}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {language === 'hr' ? vis.labelHr : vis.labelEn}
                    </span>
                  </span>
                  <span className="text-xs font-mono-code text-[#9382B3] shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-[#9382B3] mb-2.5">
            {t('atlas.regions')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {ALL_REGIONS.map((reg) => {
              const active = selectedRegions.includes(reg.id);
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => toggleRegion(reg.id)}
                  aria-pressed={active}
                  className={`touch-target rounded-xl px-3 py-2 text-xs font-medium border transition-colors ${
                    active
                      ? 'border-[#FF2E88] bg-[#FF2E88]/20 text-white'
                      : 'border-white/10 bg-white/5 text-[#C4B5DF] hover:text-white'
                  }`}
                >
                  {language === 'hr' ? reg.hr : reg.en}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-[#9382B3] mb-2.5">
            {t('atlas.statusLabel')}
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {ALL_STATUSES.map((st) => {
              const active = selectedStatuses.includes(st);
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleStatus(st)}
                  aria-pressed={active}
                  className={`touch-target rounded-xl px-3 py-2 text-xs font-medium border transition-colors ${
                    active
                      ? 'border-[#19D3C5] bg-[#19D3C5]/20 text-[#19D3C5]'
                      : 'border-white/10 bg-white/5 text-[#C4B5DF]'
                  }`}
                >
                  {t(`common.status.${st}`)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
