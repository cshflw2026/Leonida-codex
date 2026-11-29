import {Compass, Gamepad2, MapPin, Search} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useCodexStore} from '@/src/store/useCodexStore';
import type {MainTab} from '@/src/types';

const TAB_ITEMS: Array<{id: MainTab; labelKey: string; icon: typeof MapPin}> = [
  {id: 'atlas', labelKey: 'nav.atlas', icon: MapPin},
  {id: 'cheats', labelKey: 'nav.cheats', icon: Gamepad2},
  {id: 'mysteries', labelKey: 'nav.mysteries', icon: Search},
  {id: 'more', labelKey: 'nav.more', icon: Compass},
];

export function BottomTabBar() {
  const {t} = useTranslation();
  const activeTab = useCodexStore((s) => s.activeTab);
  const setActiveTab = useCodexStore((s) => s.setActiveTab);

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#0B0614]/92 backdrop-blur-md border-t border-white/10 pb-safe"
    >
      <div className="mx-auto grid h-[58px] max-w-2xl grid-cols-4 items-center px-1">
        {TAB_ITEMS.map(({id, labelKey, icon: Icon}) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`touch-target flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors whitespace-nowrap ${
                active
                  ? 'text-[#FF2E88]'
                  : 'text-[#C4B5DF] hover:text-[#F7F3FF]'
              }`}
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={active ? 2.4 : 1.9}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold tracking-tight leading-none">
                {t(labelKey)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
