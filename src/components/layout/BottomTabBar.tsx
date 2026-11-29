import {Compass, KeyRound, SearchCheck, SlidersHorizontal} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useCodexStore, type MainTab} from '../../store/useCodexStore';

const TAB_CONFIG: Array<{id: MainTab; labelKey: string; icon: typeof Compass}> = [
  {id: 'atlas', labelKey: 'tabs.atlas', icon: Compass},
  {id: 'cheats', labelKey: 'tabs.cheats', icon: KeyRound},
  {id: 'mysteries', labelKey: 'tabs.mysteries', icon: SearchCheck},
  {id: 'more', labelKey: 'tabs.more', icon: SlidersHorizontal},
];

export function BottomTabBar() {
  const {t} = useTranslation();
  const activeTab = useCodexStore((s) => s.activeTab);
  const setActiveTab = useCodexStore((s) => s.setActiveTab);

  return (
    <nav
      aria-label="Primary Navigation"
      className="safe-bottom sticky bottom-0 z-[900] grid h-16 grid-cols-4 border-t border-white/10 bg-[#0B0614]/95 backdrop-blur-md"
    >
      {TAB_CONFIG.map(({id, labelKey, icon: Icon}) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition ${
              active ? 'text-[#FF2E88]' : 'text-[#B9AECB] hover:text-[#F7F3FF]'
            }`}
          >
            <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
            <span className="text-[11px] font-semibold tracking-wide">{t(labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );
}
