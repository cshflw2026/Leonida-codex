import {useEffect, useState, type ChangeEvent} from 'react';
import {Download, Globe, HardDrive, Shield, Smartphone, Upload} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {GlassCard} from '../../components/ui/GlassCard';
import {
  exportBackupEnvelope,
  importBackupEnvelope,
  validateBackupEnvelope,
} from '../../db/backup';
import {useCodexStore} from '../../store/useCodexStore';
import {triggerHaptic} from '../../utils/haptics';
import {
  canInstallPwa,
  promptInstallPwa,
  subscribeInstallPrompt,
} from '../../utils/pwaInstall';

export function SettingsBackupView() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const setLanguage = useCodexStore((s) => s.setLanguage);
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const setSpoilerGuardEnabled = useCodexStore((s) => s.setSpoilerGuardEnabled);
  const storyCompleted = useCodexStore((s) => s.storyCompleted);
  const setStoryCompleted = useCodexStore((s) => s.setStoryCompleted);
  const hydratePreferences = useCodexStore((s) => s.hydratePreferences);

  const [statusMsg, setStatusMsg] = useState<{type: 'ok' | 'err'; text: string} | null>(
    null,
  );
  const [installAvailable, setInstallAvailable] = useState(() => canInstallPwa());
  const [cachedCount, setCachedCount] = useState<number | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeInstallPrompt(() => {
      setInstallAvailable(canInstallPwa());
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    let active = true;
    void window.caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) =>
            window.caches.open(key).then((cache) => cache.keys().then((reqs) => reqs.length)),
          ),
        ),
      )
      .then((counts) => {
        if (active) {
          setCachedCount(counts.reduce((sum, count) => sum + count, 0));
        }
      })
      .catch(() => {
        if (active) setCachedCount(0);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleInstallPwa = async () => {
    triggerHaptic(14);
    await promptInstallPwa();
    setInstallAvailable(canInstallPwa());
  };

  const handleExport = async () => {
    triggerHaptic(14);
    const envelope = await exportBackupEnvelope();
    const json = JSON.stringify(envelope, null, 2);
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gta-vi-codex-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!validateBackupEnvelope(parsed)) {
        setStatusMsg({type: 'err', text: t('settings.importError')});
        return;
      }
      await importBackupEnvelope(parsed);
      await hydratePreferences();
      triggerHaptic(16);
      setStatusMsg({type: 'ok', text: t('settings.importSuccess')});
    } catch {
      setStatusMsg({type: 'err', text: t('settings.importError')});
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-extrabold text-[#F7F3FF]">
        {t('settings.title')}
      </h2>

      <GlassCard className="p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F7F3FF]">
            <Globe className="h-4 w-4 text-[#FF8A3D]" />
            {t('settings.language')}
          </div>
          <div className="flex rounded-xl border border-white/10 bg-black/30 p-1">
            <button
              type="button"
              onClick={() => setLanguage('hr')}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-bold ${
                language === 'hr' ? 'bg-[#FF2E88] text-white' : 'text-[#B9AECB]'
              }`}
            >
              HR
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-bold ${
                language === 'en' ? 'bg-[#FF2E88] text-white' : 'text-[#B9AECB]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-start justify-between gap-3 border-t border-white/10 pt-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F7F3FF]">
              <Shield className="h-4 w-4 text-[#19D3C5]" />
              {t('settings.spoilerGuard')}
            </div>
            <p className="mt-0.5 text-xs text-[#B9AECB]">
              {t('settings.spoilerGuardDesc')}
            </p>
          </div>
          <input
            type="checkbox"
            checked={spoilerGuardEnabled}
            onChange={(e) => setSpoilerGuardEnabled(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[#19D3C5]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-white/10 pt-3">
          <span className="text-sm font-semibold text-[#F7F3FF]">
            {t('settings.storyProgress')}
          </span>
          <input
            type="checkbox"
            checked={storyCompleted}
            onChange={(e) => setStoryCompleted(e.target.checked)}
            className="h-4 w-4 accent-[#FF2E88]"
          />
        </label>
      </GlassCard>

      <GlassCard className="p-4 space-y-3">
        <div className="text-sm font-semibold text-[#F7F3FF]">
          {t('settings.backupTitle')}
        </div>
        <p className="text-xs text-[#B9AECB]">{t('settings.backupDesc')}</p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF2E88] px-4 text-xs font-semibold text-white hover:opacity-90"
          >
            <Download className="h-4 w-4" />
            {t('settings.exportBtn')}
          </button>

          <label className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-[#F7F3FF] hover:bg-white/10">
            <Upload className="h-4 w-4 text-[#19D3C5]" />
            {t('settings.importBtn')}
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(e) => void handleImport(e)}
            />
          </label>
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-semibold ${
              statusMsg.type === 'ok'
                ? 'bg-[#19D3C5]/15 text-[#19D3C5]'
                : 'bg-[#FF2E88]/15 text-[#FF2E88]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </GlassCard>

      <GlassCard className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F7F3FF]">
          <Smartphone className="h-4 w-4 text-[#FF8A3D]" />
          {t('settings.pwaTitle')}
        </div>

        {installAvailable && (
          <button
            type="button"
            onClick={() => void handleInstallPwa()}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF2E88] to-[#FF8A3D] px-4 text-xs font-bold text-white shadow-md transition hover:opacity-95"
          >
            <Smartphone className="h-4 w-4" />
            {t('settings.pwaInstallBtn')}
          </button>
        )}

        <p className="text-xs text-[#B9AECB]">{t('settings.pwaInstalledNote')}</p>

        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs">
          <span className="flex items-center gap-2 text-[#B9AECB]">
            <HardDrive className="h-3.5 w-3.5 text-[#19D3C5]" />
            {t('settings.cacheLabel')}
          </span>
          <span className="font-mono-code font-bold text-[#19D3C5]">
            {cachedCount !== null ? cachedCount : '—'}
          </span>
        </div>
      </GlassCard>

      <div className="text-center text-[11px] text-[#84779C]">
        {t('common.offlineReady')}
      </div>
    </div>
  );
}
