import {useState} from 'react';
import {CheckCircle2, Moon, ShieldAlert} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {CATEGORY_META} from '../../data/codexData';
import {useCodexStore} from '../../store/useCodexStore';
import {isSpoilerMasked} from '../../utils/spoiler';
import type {Secret} from '../../types/secret';
import type {SecretStateRecord} from '../../types/codex';

interface SecretsListViewProps {
  secrets: Secret[];
  progressMap: Map<string, SecretStateRecord>;
  onSelectSecret: (id: string) => void;
  onToggleFound: (id: string) => void;
}

const PAGE_SIZE = 60;

export function SecretsListView({
  secrets,
  progressMap,
  onSelectSecret,
  onToggleFound,
}: SecretsListViewProps) {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const spoilerGuardEnabled = useCodexStore((s) => s.spoilerGuardEnabled);
  const revealedIds = useCodexStore((s) => s.revealedIds);
  const [limit, setLimit] = useState(PAGE_SIZE);

  if (secrets.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#B9AECB]">
        {t('atlas.noResults')}
      </div>
    );
  }

  const visible = secrets.slice(0, limit);

  return (
    <div className="h-full overflow-y-auto px-3.5 pt-20 pb-6 space-y-2.5">
      {visible.map((secret) => {
        const meta = CATEGORY_META[secret.category];
        const isFound = progressMap.get(secret.id)?.found ?? false;
        const masked = isSpoilerMasked(
          secret.spoilerLevel,
          spoilerGuardEnabled,
          revealedIds,
          secret.id,
        );

        return (
          <div
            key={secret.id}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#140B24] p-3"
          >
            <button
              type="button"
              onClick={() => onSelectSecret(secret.id)}
              className="flex-1 min-w-0 text-left"
            >
              <div className="flex items-center gap-2 text-[11px] text-[#B9AECB]">
                <span
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-[#0B0614]"
                  style={{backgroundColor: meta.color}}
                >
                  {meta.glyph}
                </span>
                <span className="truncate">
                  {t(`categories.${secret.category}`)} · {t(`regions.${secret.region}`)}
                </span>
                {secret.timeWindow?.nightOnly && (
                  <Moon className="h-3 w-3 shrink-0 text-[#FFD166]" />
                )}
              </div>
              <div className="mt-1 font-semibold text-sm text-[#F7F3FF] truncate flex items-center gap-1.5">
                {masked ? (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 text-[#FFD166] shrink-0" />
                    <span className="text-[#B9AECB]">{t('common.spoilerProtected')}</span>
                  </>
                ) : (
                  secret.title[language]
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleFound(secret.id)}
              aria-label={t('common.markFound')}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                isFound
                  ? 'border-[#19D3C5] bg-[#19D3C5]/20 text-[#19D3C5]'
                  : 'border-white/10 bg-white/5 text-[#84779C] hover:text-white'
              }`}
            >
              <CheckCircle2 className="h-5 w-5" />
            </button>
          </div>
        );
      })}

      {secrets.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE_SIZE)}
          className="w-full min-h-[48px] rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-[#F7F3FF] hover:bg-white/10"
        >
          +{Math.min(PAGE_SIZE, secrets.length - limit)} ({secrets.length - limit} remaining)
        </button>
      )}
    </div>
  );
}
