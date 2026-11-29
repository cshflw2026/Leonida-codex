import {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  Star,
} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {BottomSheet} from '../../components/ui/BottomSheet';
import {SpoilerMask} from '../../components/ui/SpoilerMask';
import {CATEGORY_META, SECRETS} from '../../data/codexData';
import {useCodexStore} from '../../store/useCodexStore';
import type {SecretStateRecord} from '../../types/codex';
import type {Secret} from '../../types/secret';
import {isSpoilerMasked} from '../../utils/spoiler';

interface SecretDetailSheetProps {
  filteredSecrets: Secret[];
  progressMap: Map<string, SecretStateRecord>;
  onToggleFound: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onSaveNote: (id: string, note: string) => void;
}

export function SecretDetailSheet({
  filteredSecrets,
  progressMap,
  onToggleFound,
  onToggleFavorite,
  onSaveNote,
}: SecretDetailSheetProps) {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const revealedIds = useCodexStore((s) => s.revealedIds);
  const selectedSecretId = useCodexStore((s) => s.selectedSecretId);
  const setSelectedSecretId = useCodexStore((s) => s.setSelectedSecretId);

  const currentIndex = filteredSecrets.findIndex((s) => s.id === selectedSecretId);
  const secret =
    currentIndex >= 0
      ? filteredSecrets[currentIndex]
      : SECRETS.find((s) => s.id === selectedSecretId);
  const record = secret ? progressMap.get(secret.id) : undefined;

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const noteDraft = secret ? (noteDrafts[secret.id] ?? record?.personalNote ?? '') : '';

  const nearbySecrets = useMemo(() => {
    if (!secret?.coords) return [];
    const {x, y} = secret.coords;
    return SECRETS.filter(
      (other) =>
        other.id !== secret.id &&
        other.coords !== null &&
        !(progressMap.get(other.id)?.found ?? false),
    )
      .map((other) => {
        const dx = other.coords!.x - x;
        const dy = other.coords!.y - y;
        const distMeters = Math.round(Math.hypot(dx, dy) * 1.5);
        return {secret: other, distMeters};
      })
      .sort((a, b) => a.distMeters - b.distMeters)
      .slice(0, 3);
  }, [secret, progressMap]);

  if (!secret) return null;

  const meta = CATEGORY_META[secret.category];
  const isFound = record?.found ?? false;
  const isFav = record?.favorite ?? false;

  const stepSecret = (delta: number) => {
    if (filteredSecrets.length === 0) return;
    const baseIdx = currentIndex >= 0 ? currentIndex : 0;
    const nextIdx =
      (baseIdx + delta + filteredSecrets.length) % filteredSecrets.length;
    setSelectedSecretId(filteredSecrets[nextIdx].id);
  };

  return (
    <BottomSheet
      open={Boolean(secret)}
      onClose={() => setSelectedSecretId(null)}
      title={t(`categories.${secret.category}`)}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#B9AECB]">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#0B0614]"
              style={{backgroundColor: meta.color}}
            >
              {meta.glyph}
            </span>
            <span className="truncate">
              {t(`regions.${secret.region}`)} · {t(`confidence.${secret.confidence}`)}
            </span>
          </div>
          {filteredSecrets.length > 0 && currentIndex >= 0 && (
            <div className="flex items-center gap-1 shrink-0 font-mono-code">
              <button
                type="button"
                onClick={() => stepSecret(-1)}
                aria-label={t('atlas.prev')}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-1.5 text-xs">
                {currentIndex + 1} / {filteredSecrets.length}
              </span>
              <button
                type="button"
                onClick={() => stepSecret(1)}
                aria-label={t('atlas.next')}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <SpoilerMask itemId={secret.id} spoilerLevel={secret.spoilerLevel}>
          <div className="space-y-3">
            <h3 className="font-display text-2xl font-extrabold leading-tight text-[#F7F3FF]">
              {secret.title[language]}
            </h3>
            <p className="text-sm leading-relaxed text-[#E2D9F3]">
              {secret.summary[language]}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center gap-1.5 text-[#B9AECB] font-semibold">
                  <Clock className="h-3.5 w-3.5 text-[#FFD166]" />
                  {t('atlas.timeWindow')}
                </div>
                <div className="mt-1 text-[#F7F3FF]">
                  {secret.timeWindow ? secret.timeWindow[language] : t('common.unknown')}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center gap-1.5 text-[#B9AECB] font-semibold">
                  <MapPin className="h-3.5 w-3.5 text-[#19D3C5]" />
                  {t('atlas.coordinates')}
                </div>
                <div className="mt-1 font-mono-code text-[#F7F3FF]">
                  {secret.coords
                    ? `${Math.round(secret.coords.x)}, ${Math.round(secret.coords.y)} · ${
                        secret.coords.approximate ? t('atlas.approximate') : t('atlas.exact')
                      }`
                    : t('common.unknown')}
                </div>
              </div>
            </div>

            {secret.reward && (
              <div className="rounded-xl border border-[#19D3C5]/30 bg-[#19D3C5]/10 p-3 text-xs">
                <span className="font-semibold text-[#19D3C5]">{t('atlas.reward')}: </span>
                <span className="text-[#F7F3FF]">{secret.reward[language]}</span>
              </div>
            )}

            {secret.conflicts && secret.conflicts.length > 0 && (
              <div className="rounded-xl border border-[#FFD166]/40 bg-[#FFD166]/10 p-3 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#FFD166]">
                  <AlertTriangle className="h-4 w-4" />
                  {t('common.conflict')}
                </div>
                {secret.conflicts.map((c, idx) => (
                  <div key={idx} className="text-[#F7F3FF] space-y-0.5">
                    <div>
                      <span className="text-[#FFD166]">{c.sourceA}:</span> {c.claimA}
                    </div>
                    <div>
                      <span className="text-[#FFD166]">{c.sourceB}:</span> {c.claimB}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SpoilerMask>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onToggleFound(secret.id)}
            className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-sm transition ${
              isFound
                ? 'bg-[#19D3C5] text-[#0B0614]'
                : 'border border-white/15 bg-white/5 text-[#F7F3FF] hover:bg-white/10'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {isFound ? t('common.found') : t('common.markFound')}
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(secret.id)}
            aria-label={t('common.favorite')}
            className={`min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-xl border transition ${
              isFav
                ? 'border-[#FFD166] bg-[#FFD166]/20 text-[#FFD166]'
                : 'border-white/15 bg-white/5 text-[#B9AECB] hover:text-white'
            }`}
          >
            <Star className={`h-5 w-5 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#B9AECB]">
            {t('atlas.personalNote')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteDraft}
              onChange={(e) =>
                setNoteDrafts((prev) => ({...prev, [secret.id]: e.target.value}))
              }
              placeholder={t('atlas.notePlaceholder')}
              className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-[#F7F3FF] placeholder:text-[#84779C] focus:border-[#FF2E88] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onSaveNote(secret.id, noteDraft)}
              className="min-h-[44px] rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
            >
              {t('common.save')}
            </button>
          </div>
        </div>

        {/* Nearby unfound radar */}
        {nearbySecrets.length > 0 && (
          <div className="space-y-2 border-t border-white/10 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B9AECB]">
              <Compass className="h-3.5 w-3.5 text-[#FF8A3D]" />
              {t('atlas.nearby')}
            </div>
            <div className="space-y-1.5">
              {nearbySecrets.map(({secret: other, distMeters}) => {
                const otherMeta = CATEGORY_META[other.category];
                const masked = isSpoilerMasked(
                  other.spoilerLevel,
                  spoilerGuardEnabled,
                  revealedIds,
                  other.id,
                );
                const distLabel =
                  distMeters >= 1000
                    ? `${(distMeters / 1000).toFixed(1)} km`
                    : `${distMeters} m`;
                return (
                  <button
                    key={other.id}
                    type="button"
                    onClick={() => setSelectedSecretId(other.id)}
                    className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-left text-xs hover:bg-white/10 transition"
                  >
                    <span className="flex items-center gap-2 min-w-0 truncate">
                      <span
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-[#0B0614]"
                        style={{backgroundColor: otherMeta.color}}
                      >
                        {otherMeta.glyph}
                      </span>
                      <span className="truncate text-[#F7F3FF]">
                        {masked ? t('common.spoilerProtected') : other.title[language]}
                      </span>
                    </span>
                    <span className="font-mono-code text-[11px] text-[#19D3C5] shrink-0">
                      {distLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="border-t border-white/10 pt-3 text-[11px] text-[#84779C]">
          <span>{t('common.sources')}: </span>
          {secret.sources.map((s) => s.name).join(' · ')} · {secret.lastVerified}
        </div>
      </div>
    </BottomSheet>
  );
}
