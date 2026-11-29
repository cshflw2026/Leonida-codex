import {Eye, EyeOff, Languages} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {PWAInstallButton} from '@/src/components/ui/PWAInstallButton';
import {useCodexStore} from '@/src/store/useCodexStore';

export function MobileTopBar() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const setLanguage = useCodexStore((s) => s.setLanguage);
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const setSpoilerGuardEnabled = useCodexStore((s) => s.setSpoilerGuardEnabled);

  return (
    <header className="sticky top-0 z-30 pt-safe bg-[#0B0614]/90 backdrop-blur-md border-b border-white/10">
      <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-4 px-3 sm:px-6">
        <span className="font-display text-2xl font-extrabold tracking-wide sunset-text-gradient whitespace-nowrap shrink-0">
          {t('app.name')}
        </span>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void setSpoilerGuardEnabled(!spoilerGuardEnabled)}
            aria-pressed={spoilerGuardEnabled}
            className={`touch-target inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              spoilerGuardEnabled
                ? 'bg-[#FFD166]/15 text-[#FFD166] border border-[#FFD166]/30'
                : 'bg-white/5 text-[#C4B5DF] border border-white/10 hover:text-white'
            }`}
          >
            {spoilerGuardEnabled ? (
              <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {spoilerGuardEnabled ? t('top.spoilerOn') : t('top.spoilerOff')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void setLanguage(language === 'hr' ? 'en' : 'hr')}
            aria-label="Language"
            className="touch-target inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 text-xs font-semibold text-[#F7F3FF] hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <Languages className="h-4 w-4 text-[#19D3C5]" aria-hidden="true" />
            <span>{language.toUpperCase()}</span>
          </button>

          <PWAInstallButton />
        </div>
      </div>
    </header>
  );
}
