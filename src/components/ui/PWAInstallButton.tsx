import {Download, X} from 'lucide-react';
import {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {usePWAInstall} from '@/src/hooks/usePWAInstall';

export function PWAInstallButton() {
  const {t} = useTranslation();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="touch-target inline-flex items-center gap-1.5 rounded-xl sunset-gradient px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>{t('app.installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F7F3FF] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 text-[#19D3C5]" aria-hidden="true" />
          <span>{t('app.installApp')}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl bg-[#140B24] border border-white/15 p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <h2 id="ios-install-title" className="font-display text-2xl font-bold text-[#F7F3FF]">
                  {t('app.installIosTitle')}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t('app.close')}
                  className="touch-target flex items-center justify-center rounded-xl text-[#C4B5DF] hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-2 text-sm text-[#C4B5DF]">
                <p>{t('app.installIosStep1')}</p>
                <p>{t('app.installIosStep2')}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="touch-target mt-5 w-full rounded-xl bg-white/10 py-3 text-sm font-semibold text-[#F7F3FF] hover:bg-white/15"
              >
                {t('app.close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
