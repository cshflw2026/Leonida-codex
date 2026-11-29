import {useEffect, useState} from 'react';
import {Award, CheckCircle2, EyeOff, MapPin} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {GlassCard} from '../../components/ui/GlassCard';
import {SpoilerMask} from '../../components/ui/SpoilerMask';
import {TROPHIES} from '../../data/codexData';
import {codexDb} from '../../db/codexDb';
import {useCodexStore} from '../../store/useCodexStore';
import type {TrophyGrade} from '../../types/codex';

const GRADE_COLORS: Record<TrophyGrade, string> = {
  platinum: 'text-[#60A5FA]',
  gold: 'text-[#FFD166]',
  silver: 'text-[#E2E8F0]',
  bronze: 'text-[#FB923C]',
};

export function TrophyRoadmapView() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const setActiveTab = useCodexStore((s) => s.setActiveTab);
  const setSelectedSecretId = useCodexStore((s) => s.setSelectedSecretId);

  const [showHidden, setShowHidden] = useState(true);
  const [unlockedMap, setUnlockedMap] = useState<Map<string, boolean>>(() => new Map());

  useEffect(() => {
    let active = true;
    void codexDb.trophyStates.toArray().then((rows) => {
      if (active) {
        setUnlockedMap(new Map(rows.map((r) => [r.trophyId, r.unlocked])));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleUnlocked = async (trophyId: string) => {
    const current = unlockedMap.get(trophyId) ?? false;
    await codexDb.trophyStates.put({
      trophyId,
      unlocked: !current,
      updatedAt: new Date().toISOString(),
    });
    setUnlockedMap((prev) => {
      const copy = new Map(prev);
      copy.set(trophyId, !current);
      return copy;
    });
  };

  const visible = TROPHIES.filter((tr) => (showHidden ? true : !tr.hidden));
  const unlockedCount = TROPHIES.filter((tr) => unlockedMap.get(tr.id)).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold text-[#F7F3FF]">
          {t('trophies.title')}
        </h2>
        <span className="font-mono-code text-xs font-bold text-[#19D3C5]">
          {t('trophies.unlockedCount')}: {unlockedCount} / {TROPHIES.length}
        </span>
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#140B24] px-3.5">
        <span className="flex items-center gap-2 text-xs font-semibold text-[#F7F3FF]">
          <EyeOff className="h-4 w-4 text-[#7B2FF7]" />
          {t('trophies.showHidden')}
        </span>
        <input
          type="checkbox"
          checked={showHidden}
          onChange={(e) => setShowHidden(e.target.checked)}
          className="h-4 w-4 accent-[#7B2FF7]"
        />
      </label>

      <div className="space-y-3">
        {visible.map((trophy) => {
          const unlocked = unlockedMap.get(trophy.id) ?? false;
          return (
            <GlassCard key={trophy.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                  <Award className={`h-4 w-4 ${GRADE_COLORS[trophy.grade]}`} />
                  <span className={GRADE_COLORS[trophy.grade]}>{trophy.grade}</span>
                  {trophy.hidden && (
                    <span className="text-[#84779C]">· {t('trophies.hiddenLabel')}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void toggleUnlocked(trophy.id)}
                  aria-label={trophy.name[language]}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                    unlocked
                      ? 'border-[#19D3C5] bg-[#19D3C5]/20 text-[#19D3C5]'
                      : 'border-white/10 bg-white/5 text-[#84779C]'
                  }`}
                >
                  <CheckCircle2 className="h-5 w-5" />
                </button>
              </div>

              <SpoilerMask itemId={trophy.id} spoilerLevel={trophy.spoilerLevel}>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-[#F7F3FF]">
                    {trophy.name[language]}
                  </h3>
                  <p className="text-xs text-[#B9AECB]">
                    {trophy.description[language]}
                  </p>
                  {trophy.guideNote && (
                    <div className="rounded-xl border border-white/10 bg-black/25 p-2.5 text-xs text-[#E2D9F3]">
                      <span className="font-semibold text-[#FFD166]">
                        {t('trophies.guide')}:{' '}
                      </span>
                      {trophy.guideNote[language]}
                    </div>
                  )}
                </div>
              </SpoilerMask>

              {trophy.linkedSecretId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSecretId(trophy.linkedSecretId!);
                    setActiveTab('atlas');
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#19D3C5]/40 bg-[#19D3C5]/10 px-3 text-xs font-semibold text-[#19D3C5]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {t('planner.openOnMap')}
                </button>
              )}
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
