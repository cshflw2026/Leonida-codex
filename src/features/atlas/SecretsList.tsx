import {Check, Clock, EyeOff, MapPin} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {useCodexStore} from '@/src/store/useCodexStore';
import type {Secret} from '@/src/types';
import {CATEGORY_VISUALS} from './mapIcons';

const PAGE_SIZE = 50;

interface SecretsListProps {
  secrets: Secret[];
  foundMap: Record<string, boolean>;
  onSelectSecret: (secret: Secret) => void;
  onToggleFound: (secretId: string, nextFound: boolean) => void;
}

export function SecretsList({
  secrets,
  foundMap,
  onSelectSecret,
  onToggleFound,
}: SecretsListProps) {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const revealedIds = useCodexStore((s) => s.revealedIds);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const visibleSecrets = useMemo(
    () => secrets.slice(0, visibleLimit),
    [secrets, visibleLimit],
  );

  if (secrets.length === 0) {
    return (
      <div className="rounded-2xl bg-[#140B24]/80 border border-white/10 p-8 text-center">
        <p className="text-sm text-[#C4B5DF]">{t('atlas.emptyResults')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {visibleSecrets.map((secret) => {
        const vis = CATEGORY_VISUALS[secret.category];
        const found = Boolean(foundMap[secret.id]);
        const masked =
          spoilerGuardEnabled && secret.spoilerLevel > 0 && !revealedIds[secret.id];
        const title = language === 'hr' ? secret.title.hr : secret.title.en;
        const catLabel = language === 'hr' ? vis.labelHr : vis.labelEn;

        return (
          <div
            key={secret.id}
            className="flex items-center gap-3 rounded-2xl bg-[#140B24]/90 border border-white/10 p-3 transition-colors hover:border-white/20"
          >
            <button
              type="button"
              onClick={() => onToggleFound(secret.id, !found)}
              aria-label={`${t('common.found')}: ${title}`}
              aria-pressed={found}
              className={`touch-target flex items-center justify-center rounded-xl border shrink-0 transition-colors ${
                found
                  ? 'border-[#19D3C5] bg-[#19D3C5] text-[#0B0614]'
                  : 'border-white/20 bg-white/5 text-transparent hover:border-white/40'
              }`}
            >
              <Check className="h-5 w-5" strokeWidth={3} />
            </button>

            <button
              type="button"
              onClick={() => onSelectSecret(secret)}
              className="flex-1 min-w-0 text-left py-1"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{backgroundColor: vis.color}}
                  aria-hidden="true"
                />
                <span
                  className={`font-semibold text-sm sm:text-base truncate ${
                    found ? 'line-through text-[#9382B3]' : 'text-[#F7F3FF]'
                  }`}
                >
                  {masked ? t('atlas.maskedTitle') : title}
                </span>
                {masked && (
                  <EyeOff className="h-3.5 w-3.5 text-[#FFD166] shrink-0" aria-hidden="true" />
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C4B5DF]">
                <span>{catLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{t(`common.status.${secret.status}`)}</span>
                {secret.timeWindow?.nightOnly && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#FFD166]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {t('atlas.nightOnly')}
                    </span>
                  </>
                )}
                {secret.coords && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#19D3C5]">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {secret.coords.approximate ? '~' : ''}
                      {Math.round(secret.coords.x)},{Math.round(secret.coords.y)}
                    </span>
                  </>
                )}
              </div>
            </button>
          </div>
        );
      })}

      {visibleLimit < secrets.length && (
        <button
          type="button"
          onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
          className="touch-target w-full rounded-xl border border-white/15 bg-white/5 py-3 text-xs font-semibold text-[#F7F3FF] hover:bg-white/10"
        >
          {t('atlas.loadMore', {remaining: secrets.length - visibleLimit})}
        </button>
      )}
    </div>
  );
}
