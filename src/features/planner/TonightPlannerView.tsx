import {useMemo, useState} from 'react';
import {Clock, MapPin, Moon, Route, Sparkles} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {GlassCard} from '../../components/ui/GlassCard';
import {SpoilerMask} from '../../components/ui/SpoilerMask';
import {SECRETS} from '../../data/codexData';
import {useCodexStore} from '../../store/useCodexStore';
import type {LeonidaRegion} from '../../types/secret';
import {triggerHaptic} from '../../utils/haptics';
import {buildTonightPlan} from '../../utils/planner';
import {useSecretProgress} from '../atlas/useSecretProgress';

const BUDGET_PRESETS = [30, 60, 90, 120];
const REGIONS: Array<LeonidaRegion | 'all'> = [
  'all',
  'vice_city',
  'grassrivers',
  'port_gellhorn',
  'leonida_keys',
  'mount_kalaga',
  'ambrosia',
  'kelly_county',
];

export function TonightPlannerView() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const setActiveTab = useCodexStore((s) => s.setActiveTab);
  const setAtlasViewMode = useCodexStore((s) => s.setAtlasViewMode);
  const setSelectedSecretId = useCodexStore((s) => s.setSelectedSecretId);
  const setPlannerRouteIds = useCodexStore((s) => s.setPlannerRouteIds);
  const {states} = useSecretProgress();

  const [budgetMinutes, setBudgetMinutes] = useState(60);
  const [prioritizeNight, setPrioritizeNight] = useState(true);
  const [regionFilter, setRegionFilter] = useState<LeonidaRegion | 'all'>('all');

  const foundIds = useMemo(() => {
    const set = new Set<string>();
    states.forEach((v, k) => {
      if (v.found) set.add(k);
    });
    return set;
  }, [states]);

  const plan = useMemo(
    () =>
      buildTonightPlan(SECRETS, {
        budgetMinutes,
        prioritizeNight,
        regionFilter,
        foundIds,
      }),
    [budgetMinutes, prioritizeNight, regionFilter, foundIds],
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#F7F3FF]">
          {t('planner.title')}
        </h2>
        <p className="text-xs text-[#B9AECB]">{t('planner.subtitle')}</p>
      </div>

      <GlassCard className="p-4 space-y-3.5">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#B9AECB]">
            {t('planner.budgetLabel')}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {BUDGET_PRESETS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setBudgetMinutes(mins)}
                className={`min-h-[42px] rounded-xl border font-mono-code text-xs font-bold transition ${
                  budgetMinutes === mins
                    ? 'border-[#FF2E88] bg-[#FF2E88]/20 text-white'
                    : 'border-white/10 bg-white/5 text-[#B9AECB]'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3">
          <span className="flex items-center gap-2 text-xs font-semibold text-[#F7F3FF]">
            <Moon className="h-4 w-4 text-[#FFD166]" />
            {t('planner.nightPriority')}
          </span>
          <input
            type="checkbox"
            checked={prioritizeNight}
            onChange={(e) => setPrioritizeNight(e.target.checked)}
            className="h-4 w-4 accent-[#FF2E88]"
          />
        </label>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#B9AECB]">
            {t('planner.regionFocus')}
          </label>
          <select
            value={regionFilter}
            onChange={(e) =>
              setRegionFilter(e.target.value as LeonidaRegion | 'all')
            }
            className="min-h-[44px] w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-[#F7F3FF]"
          >
            <option value="all">{t('planner.anyRegion')}</option>
            {REGIONS.filter((r) => r !== 'all').map((r) => (
              <option key={r} value={r}>
                {t(`regions.${r}`)}
              </option>
            ))}
          </select>
        </div>
      </GlassCard>

      <div className="flex items-center justify-between text-xs text-[#B9AECB] px-1">
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[#FF8A3D]" />
          {plan.items.length} {t('planner.targets')}
        </span>
        <span className="font-mono-code text-[#19D3C5]">
          {t('planner.estimatedTotal')}: ~{plan.totalMinutes} min
        </span>
      </div>

      {plan.items.length === 0 ? (
        <GlassCard className="p-4 text-center text-xs text-[#B9AECB]">
          {t('planner.emptyPlan')}
        </GlassCard>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(14);
              setPlannerRouteIds(plan.items.map((item) => item.id));
              setSelectedSecretId(plan.items[0].id);
              setAtlasViewMode('map');
              setActiveTab('atlas');
            }}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF2E88] via-[#FF8A3D] to-[#FFD166] px-4 text-xs font-bold text-[#0B0614] shadow-lg transition hover:opacity-95"
          >
            <Route className="h-4 w-4" />
            {t('planner.drawRouteOnMap')}
          </button>

          {plan.items.map((item, idx) => (
            <GlassCard key={item.id} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#B9AECB]">
                <span>
                  #{idx + 1} · {t(`categories.${item.category}`)} · {t(`regions.${item.region}`)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-code text-[#FFD166]">
                  <Clock className="h-3 w-3" />
                  {item.estimatedMinutes ?? 10}m
                </span>
              </div>

              <SpoilerMask itemId={item.id} spoilerLevel={item.spoilerLevel} compact>
                <h3 className="font-display text-lg font-bold text-[#F7F3FF]">
                  {item.title[language]}
                </h3>
                <p className="mt-1 text-xs text-[#B9AECB] line-clamp-2">
                  {item.summary[language]}
                </p>
              </SpoilerMask>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setSelectedSecretId(item.id);
                  setAtlasViewMode('map');
                  setActiveTab('atlas');
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#19D3C5]/40 bg-[#19D3C5]/10 px-3 text-xs font-semibold text-[#19D3C5]"
              >
                <MapPin className="h-3.5 w-3.5" />
                {t('planner.openOnMap')}
              </button>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
