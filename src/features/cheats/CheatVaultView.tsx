import {useEffect, useMemo, useState} from 'react';
import {AlertTriangle, CheckCircle2, Lock, Minus, Plus, Search, Unlock} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {DpadSequence} from '../../components/ui/DpadSequence';
import {GlassCard} from '../../components/ui/GlassCard';
import {CHEATS, COUNTERS} from '../../data/codexData';
import {codexDb} from '../../db/codexDb';
import {useCodexStore} from '../../store/useCodexStore';
import type {CheatCategory} from '../../types/cheat';
import {triggerHaptic} from '../../utils/haptics';

const CHEAT_TABS: Array<{id: 'all' | CheatCategory; key: string}> = [
  {id: 'all', key: 'cheats.allCategories'},
  {id: 'player', key: 'cheats.player'},
  {id: 'weapons_combat', key: 'cheats.weapons_combat'},
  {id: 'vehicles', key: 'cheats.vehicles'},
  {id: 'world_weather', key: 'cheats.world_weather'},
  {id: 'wanted_money', key: 'cheats.wanted_money'},
];

export function CheatVaultView() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const storyCompleted = useCodexStore((s) => s.storyCompleted);
  const setStoryCompleted = useCodexStore((s) => s.setStoryCompleted);

  const [subMode, setSubMode] = useState<'cheats' | 'counters'>('cheats');
  const [category, setCategory] = useState<'all' | CheatCategory>('all');
  const [query, setQuery] = useState('');
  const [counterValues, setCounterValues] = useState<Map<string, number>>(() => new Map());

  useEffect(() => {
    let active = true;
    void codexDb.counterStates.toArray().then((rows) => {
      if (active) {
        setCounterValues(new Map(rows.map((r) => [r.counterId, r.current])));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const adjustCounter = async (counterId: string, maxTarget: number, delta: number) => {
    triggerHaptic(12);
    const current = counterValues.get(counterId) ?? 0;
    const nextVal = Math.max(0, Math.min(maxTarget, current + delta));
    await codexDb.counterStates.put({
      counterId,
      current: nextVal,
      updatedAt: new Date().toISOString(),
    });
    setCounterValues((prev) => {
      const copy = new Map(prev);
      copy.set(counterId, nextVal);
      return copy;
    });
  };

  const filteredCheats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEATS.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (q) {
        const text = `${c.name.hr} ${c.name.en} ${c.effect.hr} ${c.effect.en}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [category, query]);

  return (
    <div className="h-full overflow-y-auto px-3.5 py-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold tracking-wide text-[#F7F3FF]">
          {t('cheats.title')}
        </h1>
        <div className="flex rounded-xl border border-white/10 bg-[#140B24] p-1">
          <button
            type="button"
            onClick={() => setSubMode('cheats')}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition ${
              subMode === 'cheats' ? 'bg-[#FF2E88] text-white' : 'text-[#B9AECB]'
            }`}
          >
            {t('tabs.cheats')}
          </button>
          <button
            type="button"
            onClick={() => setSubMode('counters')}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition ${
              subMode === 'counters' ? 'bg-[#19D3C5] text-[#0B0614]' : 'text-[#B9AECB]'
            }`}
          >
            Brojači / Counters
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#FFD166]/35 bg-[#FFD166]/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#F7F3FF]">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[#FFD166] mt-0.5" />
        <span>{t('cheats.warning')}</span>
      </div>

      {subMode === 'cheats' ? (
        <div className="space-y-3.5">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#140B24] px-3.5">
            <span className="text-xs font-semibold text-[#F7F3FF] flex items-center gap-2">
              {storyCompleted ? (
                <Unlock className="h-4 w-4 text-[#19D3C5]" />
              ) : (
                <Lock className="h-4 w-4 text-[#FFD166]" />
              )}
              {t('cheats.storyCompleted')}
            </span>
            <input
              type="checkbox"
              checked={storyCompleted}
              onChange={(e) => setStoryCompleted(e.target.checked)}
              className="h-4 w-4 accent-[#19D3C5]"
            />
          </label>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B9AECB]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('common.searchPlaceholder')}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#140B24] pl-9 pr-3 text-sm text-[#F7F3FF] placeholder:text-[#84779C] focus:border-[#FF2E88] focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {CHEAT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[38px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition ${
                  category === tab.id
                    ? 'border-[#FF2E88] bg-[#FF2E88]/20 text-white'
                    : 'border-white/10 bg-[#140B24] text-[#B9AECB]'
                }`}
              >
                {t(tab.key)}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredCheats.map((cheat) => {
              const counterVal = cheat.unlock.counterId
                ? (counterValues.get(cheat.unlock.counterId) ?? 0)
                : 0;
              const threshold = cheat.unlock.threshold ?? 0;
              const counterMet = threshold > 0 && counterVal >= threshold;

              return (
                <GlassCard key={cheat.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-bold text-[#F7F3FF]">
                        {cheat.name[language]}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#B9AECB]">
                        {cheat.effect[language]}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-mono-code text-[#B9AECB]">
                      {t(`confidence.${cheat.confidence}`)}
                    </span>
                  </div>

                  <DpadSequence input={cheat.input} />

                  <div className="rounded-xl border border-white/10 bg-black/25 p-2.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#84779C] font-semibold">
                        {t('cheats.unlockRequirement')}
                      </span>
                      {counterMet && (
                        <span className="inline-flex items-center gap-1 text-[#19D3C5] font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('cheats.unlocked')}
                        </span>
                      )}
                    </div>
                    <div className="text-[#F7F3FF]">
                      {cheat.unlock.text
                        ? cheat.unlock.text[language]
                        : t('common.unknown')}
                    </div>
                    {cheat.unlock.counterId && threshold > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#FF2E88] to-[#19D3C5] transition-all"
                            style={{
                              width: `${Math.min(100, (counterVal / threshold) * 100)}%`,
                            }}
                          />
                        </div>
                        <div className="font-mono-code text-[11px] text-[#B9AECB]">
                          {counterVal} / {threshold}
                        </div>
                      </div>
                    )}
                  </div>

                  {cheat.conflicts.length > 0 && (
                    <div className="rounded-xl border border-[#FFD166]/30 bg-[#FFD166]/10 p-2.5 text-xs text-[#FFD166]">
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {t('common.conflict')}
                      </div>
                      {cheat.conflicts.map((c, idx) => (
                        <div key={idx} className="mt-1 text-[#F7F3FF]">
                          {c.sourceA}: {c.claimA} · {c.sourceB}: {c.claimB}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-[#84779C]">
                    {t('common.sources')}: {cheat.sources.map((s) => s.name).join(' · ')}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#19D3C5]/30 bg-[#19D3C5]/10 px-3.5 py-2 text-xs text-[#19D3C5]">
            {t('cheats.syncedHint')}
          </div>
          {COUNTERS.map((counter) => {
            const val = counterValues.get(counter.id) ?? 0;
            const pct = Math.min(100, Math.round((val / counter.target) * 100));
            return (
              <GlassCard key={counter.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-bold text-[#F7F3FF]">
                      {counter.name[language]}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#B9AECB]">
                      {counter.description[language]}
                    </p>
                  </div>
                  <div className="font-mono-code text-lg font-bold text-[#19D3C5] shrink-0">
                    {val} / {counter.target}
                  </div>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF2E88] via-[#FF8A3D] to-[#19D3C5] transition-all"
                    style={{width: `${pct}%`}}
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#84779C]">
                    {t('cheats.linkedCheats')}: {counter.linkedCheatIds.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void adjustCounter(counter.id, counter.target, -1)}
                      aria-label="Decrement"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void adjustCounter(counter.id, counter.target, 1)}
                      aria-label="Increment"
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF2E88] text-white hover:opacity-90"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
