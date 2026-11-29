import {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {BottomTabBar} from '@/src/components/layout/BottomTabBar';
import {MobileTopBar} from '@/src/components/layout/MobileTopBar';
import {OfflineBanner} from '@/src/components/layout/OfflineBanner';
import {GlassCard} from '@/src/components/ui/GlassCard';
import {SpoilerMask} from '@/src/components/ui/SpoilerMask';
import {codexDb} from '@/src/db/codexDb';
import {AtlasView} from '@/src/features/atlas/AtlasView';
import {useCodexStore} from '@/src/store/useCodexStore';

export default function App() {
  const {t} = useTranslation();
  const initialized = useCodexStore((s) => s.initialized);
  const hydrate = useCodexStore((s) => s.hydrate);
  const activeTab = useCodexStore((s) => s.activeTab);
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      await codexDb.open();
      await hydrate();
      if (active) setDbReady(true);
    })();
    return () => {
      active = false;
    };
  }, [hydrate]);

  if (!initialized || !dbReady) {
    return (
      <div className="min-h-screen bg-[#0B0614] text-[#F7F3FF] flex items-center justify-center p-6">
        <p className="text-sm text-[#C4B5DF]">{t('common.loading')}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0614] text-[#F7F3FF] surface-grain flex flex-col">
      <MobileTopBar />
      <OfflineBanner />

      <main className="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-6 pt-3 pb-20">
        {activeTab === 'atlas' && <AtlasView />}

        {activeTab === 'cheats' && (
          <GlassCard className="mt-2">
            <h2 className="font-display text-2xl font-bold text-[#F7F3FF]">
              {t('phases.cheatsPlaceholderTitle')}
            </h2>
            <p className="mt-2 text-sm text-[#C4B5DF]">{t('phases.cheatsPlaceholderDesc')}</p>
          </GlassCard>
        )}

        {activeTab === 'mysteries' && (
          <GlassCard className="mt-2 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#F7F3FF]">
              {t('phases.mysteriesPlaceholderTitle')}
            </h2>
            <p className="text-sm text-[#C4B5DF]">{t('phases.mysteriesPlaceholderDesc')}</p>
            <SpoilerMask itemId="phase1-sample-spoiler" spoilerLevel={1}>
              <p className="text-sm text-[#19D3C5]">Spoiler Guard OK</p>
            </SpoilerMask>
          </GlassCard>
        )}

        {activeTab === 'more' && (
          <GlassCard className="mt-2">
            <h2 className="font-display text-2xl font-bold text-[#F7F3FF]">
              {t('phases.morePlaceholderTitle')}
            </h2>
            <p className="mt-2 text-sm text-[#C4B5DF]">{t('phases.morePlaceholderDesc')}</p>
          </GlassCard>
        )}
      </main>

      <BottomTabBar />
    </div>
  );
}
