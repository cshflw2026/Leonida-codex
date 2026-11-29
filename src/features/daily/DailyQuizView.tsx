import {useCallback, useEffect, useMemo, useState} from 'react';
import {CheckCircle2, HelpCircle, MapPin, Sparkles, XCircle} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {GlassCard} from '../../components/ui/GlassCard';
import {SpoilerMask} from '../../components/ui/SpoilerMask';
import {QUIZ_QUESTIONS, SECRETS} from '../../data/codexData';
import {codexDb} from '../../db/codexDb';
import {useCodexStore} from '../../store/useCodexStore';

function getDailySecretIndex(total: number): number {
  const now = new Date();
  const daySeed =
    now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  return daySeed % Math.max(1, total);
}

export function DailyQuizView() {
  const {t} = useTranslation();
  const language = useCodexStore((s) => s.language);
  const setActiveTab = useCodexStore((s) => s.setActiveTab);
  const setSelectedSecretId = useCodexStore((s) => s.setSelectedSecretId);

  const featuredSecrets = useMemo(
    () =>
      SECRETS.filter(
        (s) =>
          s.category === 'easter_egg' ||
          s.category === 'ufo_supernatural' ||
          s.category === 'unsolved_mystery' ||
          s.category === 'landmark_poi',
      ),
    [],
  );

  const dailySecret =
    featuredSecrets[getDailySecretIndex(featuredSecrets.length)] ?? SECRETS[0];

  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const loadScore = useCallback(async () => {
    const rows = await codexDb.quizProgress.toArray();
    setCorrectCount(rows.filter((r) => r.answeredCorrectly).length);
  }, []);

  useEffect(() => {
    let active = true;
    void codexDb.quizProgress.toArray().then((rows) => {
      if (active) {
        setCorrectCount(rows.filter((r) => r.answeredCorrectly).length);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const question = QUIZ_QUESTIONS[questionIdx % QUIZ_QUESTIONS.length];

  const handleAnswer = async (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const isCorrect = idx === question.correctIndex;
    await codexDb.quizProgress.put({
      questionId: question.id,
      answeredCorrectly: isCorrect,
      lastAnsweredAt: new Date().toISOString(),
    });
    await loadScore();
  };

  const nextQuestion = () => {
    setSelectedOpt(null);
    setQuestionIdx((i) => (i + 1) % QUIZ_QUESTIONS.length);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <h2 className="font-display text-2xl font-extrabold text-[#F7F3FF] flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#FF8A3D]" />
          {t('daily.dailySecret')}
        </h2>

        {dailySecret && (
          <GlassCard className="p-4 space-y-3 border-[#FF2E88]/30">
            <div className="text-xs text-[#B9AECB]">
              {t(`categories.${dailySecret.category}`)} · {t(`regions.${dailySecret.region}`)}
            </div>
            <SpoilerMask itemId={`daily-${dailySecret.id}`} spoilerLevel={dailySecret.spoilerLevel}>
              <h3 className="font-display text-xl font-bold text-[#F7F3FF]">
                {dailySecret.title[language]}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#E2D9F3]">
                {dailySecret.summary[language]}
              </p>
            </SpoilerMask>
            <button
              type="button"
              onClick={() => {
                setSelectedSecretId(dailySecret.id);
                setActiveTab('atlas');
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#19D3C5]/40 bg-[#19D3C5]/10 px-3 text-xs font-semibold text-[#19D3C5]"
            >
              <MapPin className="h-3.5 w-3.5" />
              {t('planner.openOnMap')}
            </button>
          </GlassCard>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-extrabold text-[#F7F3FF] flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#19D3C5]" />
            {t('daily.quizTitle')}
          </h2>
          <span className="font-mono-code text-xs font-bold text-[#19D3C5]">
            {t('daily.score')}: {correctCount} / {QUIZ_QUESTIONS.length}
          </span>
        </div>

        <GlassCard className="p-4 space-y-3.5">
          <SpoilerMask itemId={question.id} spoilerLevel={question.spoilerLevel}>
            <div className="space-y-3">
              <div className="text-sm font-semibold text-[#F7F3FF]">
                {question.prompt[language]}
              </div>

              <div className="space-y-2">
                {question.options.map((opt, idx) => {
                  const answered = selectedOpt !== null;
                  const isCorrect = idx === question.correctIndex;
                  const isChosen = idx === selectedOpt;

                  let style =
                    'border-white/10 bg-white/5 text-[#F7F3FF] hover:bg-white/10';
                  if (answered && isCorrect) {
                    style = 'border-[#19D3C5] bg-[#19D3C5]/20 text-white';
                  } else if (answered && isChosen && !isCorrect) {
                    style = 'border-[#FF2E88] bg-[#FF2E88]/20 text-white';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => void handleAnswer(idx)}
                      className={`flex min-h-[46px] w-full items-center justify-between rounded-xl border px-3.5 text-left text-xs font-semibold transition ${style}`}
                    >
                      <span>{opt[language]}</span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 text-[#19D3C5] shrink-0" />
                      )}
                      {answered && isChosen && !isCorrect && (
                        <XCircle className="h-4 w-4 text-[#FF2E88] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2 text-xs">
                  <div
                    className={`font-bold ${
                      selectedOpt === question.correctIndex
                        ? 'text-[#19D3C5]'
                        : 'text-[#FF2E88]'
                    }`}
                  >
                    {selectedOpt === question.correctIndex
                      ? t('daily.correct')
                      : t('daily.incorrect')}
                  </div>
                  <p className="text-[#E2D9F3]">{question.explanation[language]}</p>
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="min-h-[40px] rounded-xl bg-[#FF2E88] px-4 text-xs font-semibold text-white"
                  >
                    {t('daily.nextQuestion')}
                  </button>
                </div>
              )}
            </div>
          </SpoilerMask>
        </GlassCard>
      </div>
    </div>
  );
}
