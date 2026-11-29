import {useState} from 'react';
import {Check, Copy} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import type {Direction} from '../../types/cheat';
import {triggerHaptic} from '../../utils/haptics';

const DIRECTION_GLYPHS: Record<Direction, {label: string; tone: string}> = {
  UP: {label: '▲', tone: 'text-[#F7F3FF] border-white/20 bg-white/5'},
  DOWN: {label: '▼', tone: 'text-[#F7F3FF] border-white/20 bg-white/5'},
  LEFT: {label: '◀', tone: 'text-[#F7F3FF] border-white/20 bg-white/5'},
  RIGHT: {label: '▶', tone: 'text-[#F7F3FF] border-white/20 bg-white/5'},
  L1: {label: 'L1', tone: 'text-[#19D3C5] border-[#19D3C5]/40 bg-[#19D3C5]/10'},
  R1: {label: 'R1', tone: 'text-[#19D3C5] border-[#19D3C5]/40 bg-[#19D3C5]/10'},
  L2: {label: 'L2', tone: 'text-[#FFD166] border-[#FFD166]/40 bg-[#FFD166]/10'},
  R2: {label: 'R2', tone: 'text-[#FFD166] border-[#FFD166]/40 bg-[#FFD166]/10'},
  CROSS: {label: '✕', tone: 'text-[#60A5FA] border-[#60A5FA]/40 bg-[#60A5FA]/10'},
  CIRCLE: {label: '●', tone: 'text-[#FF2E88] border-[#FF2E88]/40 bg-[#FF2E88]/10'},
  SQUARE: {label: '■', tone: 'text-[#C084FC] border-[#C084FC]/40 bg-[#C084FC]/10'},
  TRIANGLE: {label: '△', tone: 'text-[#34D399] border-[#34D399]/40 bg-[#34D399]/10'},
};

interface DpadSequenceProps {
  input: Direction[] | null;
}

export function DpadSequence({input}: DpadSequenceProps) {
  const {t} = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!input || input.length === 0) {
    return (
      <div className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-mono-code text-[#B9AECB]">
        {t('common.unknown')}
      </div>
    );
  }

  const handleCopy = async () => {
    const text = input.join(' ');
    triggerHaptic(14);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored cleanly in restricted iframes
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {input.map((step, idx) => {
          const cfg = DIRECTION_GLYPHS[step];
          return (
            <span
              key={`${step}-${idx}`}
              className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg border px-1.5 font-mono-code text-xs font-bold ${cfg.tone}`}
            >
              {cfg.label}
            </span>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-[#B9AECB] hover:bg-white/10 hover:text-white transition"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#19D3C5]" />
            <span className="text-[#19D3C5]">{t('common.copied')}</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>{t('cheats.tapToCopy')}</span>
          </>
        )}
      </button>
    </div>
  );
}
