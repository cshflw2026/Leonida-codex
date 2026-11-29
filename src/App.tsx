import {useEffect} from 'react';
import {BottomTabBar} from './components/layout/BottomTabBar';
import {MobileTopBar} from './components/layout/MobileTopBar';
import {ensureSeededMysteries} from './db/codexDb';
import {AtlasView} from './features/atlas/AtlasView';
import {CheatVaultView} from './features/cheats/CheatVaultView';
import {MoreHubView} from './features/more/MoreHubView';
import {MysteryBoardView} from './features/mysteries/MysteryBoardView';
import {useCodexStore} from './store/useCodexStore';

export function App() {
  const activeTab = useCodexStore((s) => s.activeTab);
  const hydratePreferences = useCodexStore((s) => s.hydratePreferences);

  useEffect(() => {
    void hydratePreferences();
    void ensureSeededMysteries();
  }, [hydratePreferences]);

  return (
    <div className="flex h-dvh flex-col bg-[#0B0614] text-[#F7F3FF] overflow-hidden">
      <MobileTopBar />
      <main className="relative flex-1 min-h-0 overflow-hidden">
        {activeTab === 'atlas' && <AtlasView />}
        {activeTab === 'cheats' && <CheatVaultView />}
        {activeTab === 'mysteries' && <MysteryBoardView />}
        {activeTab === 'more' && <MoreHubView />}
      </main>
      <BottomTabBar />
    </div>
  );
}

export default App;
