import {X} from 'lucide-react';
import {useEffect, type ReactNode} from 'react';
import {useTranslation} from 'react-i18next';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: BottomSheetProps) {
  const {t} = useTranslation();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bottom-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#140B24] border border-white/15 shadow-2xl overflow-hidden">
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden" aria-hidden="true">
          <div className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>
        <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-3 border-b border-white/10">
          <div className="min-w-0">
            <h2
              id="bottom-sheet-title"
              className="font-display text-2xl font-bold tracking-wide text-[#F7F3FF] truncate"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#C4B5DF] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('app.close')}
            className="touch-target flex items-center justify-center rounded-xl text-[#C4B5DF] hover:bg-white/10 hover:text-white shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="px-5 py-3 pb-safe border-t border-white/10 bg-[#0B0614]/80">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
