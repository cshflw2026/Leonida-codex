import type {ReactNode} from 'react';
import {AnimatePresence, motion, useReducedMotion, type PanInfo} from 'motion/react';
import {X} from 'lucide-react';
import {useTranslation} from 'react-i18next';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function BottomSheet({open, onClose, title, children}: BottomSheetProps) {
  const {t} = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 500) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="bottom-sheet-backdrop"
          initial={{opacity: prefersReducedMotion ? 1 : 0}}
          animate={{opacity: 1}}
          exit={{opacity: prefersReducedMotion ? 1 : 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.18}}
          className="fixed inset-0 z-[1100] flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            key="bottom-sheet-panel"
            initial={prefersReducedMotion ? false : {y: '100%'}}
            animate={{y: 0}}
            exit={prefersReducedMotion ? undefined : {y: '100%'}}
            transition={{type: 'spring', stiffness: 360, damping: 34}}
            drag={prefersReducedMotion ? false : 'y'}
            dragConstraints={{top: 0, bottom: 0}}
            dragElastic={{top: 0, bottom: 0.35}}
            onDragEnd={handleDragEnd}
            className="w-full max-w-2xl max-h-[84vh] flex flex-col rounded-t-3xl border-t border-x border-white/15 bg-[#140B24] shadow-2xl shadow-black safe-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center pt-2">
              <span className="h-1 w-10 rounded-full bg-white/25" />
            </div>
            <div className="flex items-center justify-between px-5 pt-2 pb-2 border-b border-white/10 shrink-0">
              {title ? (
                <h2 className="font-display text-xl font-bold tracking-wide text-[#F7F3FF] truncate">
                  {title}
                </h2>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close')}
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#B9AECB] hover:bg-white/10 hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
