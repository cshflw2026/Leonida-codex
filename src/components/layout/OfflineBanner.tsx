import {WifiOff} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useOnlineStatus} from '@/src/hooks/useOnlineStatus';

export function OfflineBanner() {
  const {t} = useTranslation();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-[#1C1033] border-b border-[#19D3C5]/30 px-4 py-1.5 text-xs font-medium text-[#19D3C5]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{t('app.offlineReady')}</span>
    </div>
  );
}
