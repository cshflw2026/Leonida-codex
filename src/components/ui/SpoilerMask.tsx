import {Eye, EyeOff} from 'lucide-react';
import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {useCodexStore} from '@/src/store/useCodexStore';

interface SpoilerMaskProps {
  itemId: string;
  spoilerLevel: 0 | 1 | 2;
  children: ReactNode;
}

export function SpoilerMask({itemId, spoilerLevel, children}: SpoilerMaskProps) {
  const {t} = useTranslation();
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const revealed = useCodexStore((s) => Boolean(s.revealedIds[itemId]));
  const revealItem = useCodexStore((s) => s.revealItem);

  const isHidden = spoilerGuardEnabled && spoilerLevel > 0 && !revealed;

  if (!isHidden) {
    return <>{children}</>;
  }

  return (
    <div className="relative rounded-xl border border-[#FFD166]/25 bg-[#1C1033]/70 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-sm text-[#FFD166]">
          <EyeOff className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('common.spoilerWarning', {level: spoilerLevel})}</span>
        </div>
        <button
          type="button"
          onClick={() => revealItem(itemId)}
          className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-[#FFD166]/40 bg-[#FFD166]/10 px-4 py-2 text-xs font-semibold text-[#FFD166] hover:bg-[#FFD166]/20 transition-colors whitespace-nowrap shrink-0"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          <span>{t('common.revealSpoiler')}</span>
        </button>
      </div>
    </div>
  );
}
