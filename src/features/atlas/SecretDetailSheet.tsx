import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  ExternalLink,
  MapPin,
  Star,
} from 'lucide-react';
import {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {BottomSheet} from '@/src/components/ui/BottomSheet';
import {SpoilerMask} from '@/src/components/ui/SpoilerMask';
import {useCodexStore} from '@/src/store/useCodexStore';
import type {Secret} from '@/src/types';
import {CATEGORY_VISUALS} from './mapIcons';

interface SecretDetailSheetProps {
  secret: Secret | null;
  onClose: () => void;
  found: boolean;
  favorite: boolean;
  personalNote: string;
  onToggleFound: (secretId: string, nextFound: boolean) => void;
  onToggleFavorite: (secretId: string, nextFav: boolean) => void;
  onSaveNote: (secretId: string, note: string) => void;
  onFocusOnMap?: (secret: Secret) => void;
  currentIndex: number;
  totalInView: number;
  onStep: (delta: -1 | 1) => void;
}

export function SecretDetailSheet({
  secret,
  onClose,
  found,
  favorite,
  personalNote,
  onToggleFound,
  onToggleFavorite,
  onSaveNote,
  onFocusOnMap,
  currentIndex,
  totalInView,
  onStep,
}: SecretDetailSheetProps) {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const [noteDraft, setNoteDraft] = useState(personalNote);

  if (!secret) return null;

  const vis = CATEGORY_VISUALS[secret.category];
  const title = language === 'hr' ? secret.title.hr : secret.title.en;
  const categoryLabel = language === 'hr' ? vis.labelHr : vis.labelEn;
  const summary = language === 'hr' ? secret.summary.hr : secret.summary.en;
  const reward = secret.reward
    ? language === 'hr'
      ? secret.reward.hr
      : secret.reward.en
    : t('common.unknown');
  const timeText = secret.timeWindow
    ? language === 'hr'
      ? secret.timeWindow.hr
      : secret.timeWindow.en
    : t('common.unknown');

  return (
    <BottomSheet
      open={Boolean(secret)}
      onClose={onClose}
      title={title}
      subtitle={`${categoryLabel} · ${t(`common.status.${secret.status}`)} · ${t(`common.confidence.${secret.confidence}`)}`}
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(secret.id, !favorite)}
            aria-pressed={favorite}
            aria-label={t('atlas.favorite')}
            className={`touch-target flex items-center justify-center rounded-xl border px-3 ${
              favorite
                ? 'border-[#FFD166]/50 bg-[#FFD166]/15 text-[#FFD166]'
                : 'border-white/10 bg-white/5 text-[#C4B5DF]'
            }`}
          >
            <Star className="h-4 w-4" fill={favorite ? 'currentColor' : 'none'} />
          </button>

          {onFocusOnMap && secret.coords && (
            <button
              type="button"
              onClick={() => onFocusOnMap(secret)}
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#F7F3FF] hover:bg-white/10"
            >
              <Crosshair className="h-4 w-4 text-[#19D3C5]" aria-hidden="true" />
              <span>{t('atlas.focusMap')}</span>
            </button>
          )}

          {totalInView > 1 && (
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => onStep(-1)}
                aria-label={t('atlas.prevPin')}
                className="touch-target flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#F7F3FF] hover:bg-white/10"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs font-mono-code text-[#C4B5DF]">
                {currentIndex + 1} / {totalInView}
              </span>
              <button
                type="button"
                onClick={() => onStep(1)}
                aria-label={t('atlas.nextPin')}
                className="touch-target flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#F7F3FF] hover:bg-white/10"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* GTABase-inspired tactile FOUND toggle */}
        <button
          type="button"
          onClick={() => onToggleFound(secret.id, !found)}
          aria-pressed={found}
          className={`touch-target w-full flex items-center justify-between rounded-xl px-4 py-3 border transition-colors ${
            found
              ? 'border-[#19D3C5]/60 bg-[#19D3C5]/15 text-[#19D3C5]'
              : 'border-white/15 bg-white/5 text-[#F7F3FF] hover:bg-white/8'
          }`}
        >
          <span className="text-sm font-semibold tracking-wide">{t('common.found')}</span>
          <span
            className={`h-6 w-6 rounded-md flex items-center justify-center border ${
              found
                ? 'border-[#19D3C5] bg-[#19D3C5] text-[#0B0614]'
                : 'border-white/30 bg-transparent'
            }`}
          >
            {found && <Check className="h-4 w-4" strokeWidth={3} />}
          </span>
        </button>

        <SpoilerMask itemId={secret.id} spoilerLevel={secret.spoilerLevel}>
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-[#E7DFF7]">{summary}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="rounded-xl bg-[#0B0614]/70 border border-white/10 p-3">
                <div className="text-[#9382B3] flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#FFD166]" aria-hidden="true" />
                  <span>{t('atlas.timeWindowLabel')}</span>
                </div>
                <div className="mt-1 font-medium text-[#F7F3FF]">{timeText}</div>
              </div>

              <div className="rounded-xl bg-[#0B0614]/70 border border-white/10 p-3">
                <div className="text-[#9382B3] flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#FF2E88]" aria-hidden="true" />
                  <span>{t('atlas.rewardLabel')}</span>
                </div>
                <div className="mt-1 font-medium text-[#F7F3FF]">{reward}</div>
              </div>
            </div>
          </div>
        </SpoilerMask>

        {secret.coords ? (
          <div className="text-xs text-[#C4B5DF] flex flex-wrap items-center gap-2 pt-1">
            <span className="font-mono-code">
              XY: {Math.round(secret.coords.x)}, {Math.round(secret.coords.y)}
            </span>
            {secret.coords.approximate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#FFD166]">{t('common.approximate')}</span>
              </>
            )}
          </div>
        ) : (
          <div className="text-xs text-[#9382B3]">
            {t('atlas.coordsLabel')}: {t('common.unknown')}
          </div>
        )}

        {secret.conflicts && secret.conflicts.length > 0 && (
          <div className="rounded-xl border border-[#FFD166]/30 bg-[#FFD166]/10 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FFD166]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('atlas.sourceConflict')}</span>
            </div>
            {secret.conflicts.map((c, idx) => (
              <p key={idx} className="text-xs text-[#E7DFF7]">
                {c.sourceA}: &ldquo;{c.claimA}&rdquo; vs {c.sourceB}: &ldquo;{c.claimB}&rdquo;
              </p>
            ))}
          </div>
        )}

        <div className="space-y-2 pt-1">
          <label
            htmlFor={`note-${secret.id}`}
            className="block text-xs font-semibold text-[#9382B3]"
          >
            {t('atlas.personalNote')}
          </label>
          <div className="flex gap-2">
            <input
              id={`note-${secret.id}`}
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={t('atlas.personalNotePlaceholder')}
              className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-[#0B0614] px-3 text-sm text-[#F7F3FF] placeholder:text-[#9382B3]"
            />
            <button
              type="button"
              onClick={() => onSaveNote(secret.id, noteDraft)}
              className="touch-target rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/15"
            >
              {t('common.save')}
            </button>
          </div>
        </div>

        <div className="border-t border-white/10 pt-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#9382B3]">
            <span>{t('common.sources')}</span>
            <span>
              {t('common.lastVerified')}: {secret.lastVerified}
            </span>
          </div>
          <ul className="space-y-1">
            {secret.sources.map((src, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-2 text-xs text-[#C4B5DF]"
              >
                <span className="inline-flex items-center gap-1 truncate">
                  <ExternalLink className="h-3 w-3 shrink-0 text-[#9382B3]" aria-hidden="true" />
                  <span className="truncate">
                    {src.name} ({src.url.replace(/^https?:\/\//, '').split('/')[0]})
                  </span>
                </span>
                <span className="font-mono-code text-[11px] text-[#9382B3] shrink-0">
                  {src.retrievedAt}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </BottomSheet>
  );
}
