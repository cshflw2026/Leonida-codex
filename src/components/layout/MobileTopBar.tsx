import {Shield, ShieldOff, Globe} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useCodexStore} from '../../store/useCodexStore';

export function MobileTopBar() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const setLanguage = useCodexStore((s) => s.setLanguage);
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const setSpoilerGuardEnabled = useCodexStore((s) => s.setSpoilerGuardEnabled);

  return (
    <header className="safe-top sticky top-0 z-[900] flex h-14 items-center justify-between border-b border-white/10 bg-[#0B0614]/92 px-3.5 backdrop-blur-md">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sunset-gradient shadow-md shadow-[#FF2E88]/25">
          <span className="font-display text-sm font-extrabold tracking-wider text-white">VI</span>
        </div>
        <div className="min-w-0 leading-tight">
          <div className="font-display text-lg font-extrabold tracking-wide text-[#F7F3FF] truncate">
            {t('app.name')}
          </div>
          <div className="text-[11px] text-[#B9AECB] truncate">{t('app.subtitle')}</div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setSpoilerGuardEnabled(!spoilerGuardEnabled)}
          title={spoilerGuardEnabled ? t('common.spoilerGuardOn') : t('common.spoilerGuardOff')}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
            spoilerGuardEnabled
              ? 'border-[#7B2FF7]/50 bg-[#7B2FF7]/20 text-[#F7F3FF]'
              : 'border-white/15 bg-white/5 text-[#B9AECB]'
          }`}
        >
          {spoilerGuardEnabled ? (
            <Shield className="h-3.5 w-3.5 text-[#19D3C5]" />
          ) : (
            <ShieldOff className="h-3.5 w-3.5 text-[#FFD166]" />
          )}
          <span className="hidden xs:inline">
            {spoilerGuardEnabled ? 'SG ON' : 'SG OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setLanguage(language === 'hr' ? 'en' : 'hr')}
          aria-label={t('settings.language')}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 font-mono-code text-xs font-bold uppercase text-[#F7F3FF] hover:bg-white/10 transition"
        >
          <Globe className="h-3.5 w-3.5 text-[#FF8A3D]" />
          {language.toUpperCase()}
        </button>
      </div>
    </header>
  );
}
