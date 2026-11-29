import type {ReactNode} from 'react';
import {Eye, ShieldAlert} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useCodexStore} from '../../store/useCodexStore';
import {isSpoilerMasked} from '../../utils/spoiler';

interface SpoilerMaskProps {
  itemId: string;
  spoilerLevel: 0 | 1 | 2;
  children: ReactNode;
  compact?: boolean;
}

export function SpoilerMask({itemId, spoilerLevel, children, compact = false}: SpoilerMaskProps) {
  const {t} = useTranslation();
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const revealedIds = useCodexStore((s) => s.revealedIds);
  const revealItem = useCodexStore((s) => s.revealItem);

  const masked = isSpoilerMasked(spoilerLevel, spoilerGuardEnabled, revealedIds, itemId);
  if (!masked) {
    return <>{children}</>;
  }

  return (
    <div
      className={`relative rounded-xl border border-[#7B2FF7]/40 bg-[#1B1030]/95 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-[#FFD166] mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-[#F7F3FF]">
            {t('common.spoilerProtected')}
          </div>
          {!compact && (
            <p className="mt-1 text-xs text-[#B9AECB]">{t('common.spoilerHint')}</p>
          )}
          <button
            type="button"
            onClick={() => revealItem(itemId)}
            className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#FF2E88]/40 bg-[#FF2E88]/15 px-3 py-1.5 text-xs font-semibold text-[#F7F3FF] hover:bg-[#FF2E88]/25 active:scale-[0.98] transition"
          >
            <Eye className="h-3.5 w-3.5 text-[#FF2E88]" />
            {t('common.revealOnce')}
          </button>
        </div>
      </div>
    </div>
  );
}
