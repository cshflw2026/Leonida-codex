import {Award, CalendarClock, Settings, Sparkles} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useCodexStore, type MoreSubTab} from '../../store/useCodexStore';
import {DailyQuizView} from '../daily/DailyQuizView';
import {SettingsBackupView} from '../daily/SettingsBackupView';
import {TonightPlannerView} from '../planner/TonightPlannerView';
import {TrophyRoadmapView} from '../trophies/TrophyRoadmapView';

const SUB_TABS: Array<{id: MoreSubTab; key: string; icon: typeof CalendarClock}> = [
  {id: 'planner', key: 'moreTabs.planner', icon: CalendarClock},
  {id: 'trophies', key: 'moreTabs.trophies', icon: Award},
  {id: 'daily', key: 'moreTabs.daily', icon: Sparkles},
  {id: 'settings', key: 'moreTabs.settings', icon: Settings},
];

export function MoreHubView() {
  const {t} = useTranslation();
  const moreSubTab = useCodexStore((s) => s.moreSubTab);
  const setMoreSubTab = useCodexStore((s) => s.setMoreSubTab);

  return (
    <div className="h-full overflow-y-auto px-3.5 py-3 space-y-4">
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/10 bg-[#140B24] p-1">
        {SUB_TABS.map(({id, key, icon: Icon}) => {
          const active = moreSubTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMoreSubTab(id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[46px] rounded-xl px-1 text-[11px] font-semibold transition ${
                active
                  ? 'bg-[#FF2E88] text-white'
                  : 'text-[#B9AECB] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-full">{t(key)}</span>
            </button>
          );
        })}
      </div>

      {moreSubTab === 'planner' && <TonightPlannerView />}
      {moreSubTab === 'trophies' && <TrophyRoadmapView />}
      {moreSubTab === 'daily' && <DailyQuizView />}
      {moreSubTab === 'settings' && <SettingsBackupView />}
    </div>
  );
}
