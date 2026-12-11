import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Info,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { fetchTopicQuestions } from '../services/api.ts';
import type {
  DifficultyFilter,
  QuizQuestion,
  StudentProgressMap,
  TopicDefinition,
} from '../types/quiz.ts';
import { recordCompletedRound, resetTopicCycle, selectQuizRound } from '../utils/quizEngine.ts';

interface QuizPlayerProps {
  topic: TopicDefinition;
  nextTopic?: TopicDefinition | null;
  initialDifficulty?: DifficultyFilter;
  progress: StudentProgressMap;
  onSaveProgress: (nextProgress: StudentProgressMap) => void;
  onRecordRoundStats: (entry: {
    topicId: string;
    topicTitle: string;
    category: string;
    difficulty: DifficultyFilter;
    score: number;
    total: number;
  }) => void;
  onNextQuiz?: (nextTopic: TopicDefinition) => void;
  onBack: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const DIFFICULTY_OPTIONS: { id: DifficultyFilter; label: string }[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

export function QuizPlayer({
  topic,
  nextTopic,
  initialDifficulty = 'all',
  progress,
  onSaveProgress,
  onRecordRoundStats,
  onNextQuiz,
  onBack,
}: QuizPlayerProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [allQuestions, setAllQuestions] = useState<QuizQuestion[]>([]);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>(initialDifficulty);
  const [roundQuestions, setRoundQuestions] = useState<QuizQuestion[]>([]);
  const [cycleResetNotice, setCycleResetNotice] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const startRoundFromPool = (
    pool: QuizQuestion[],
    currentProgress: StudentProgressMap,
    chosenDiff: DifficultyFilter
  ) => {
    const selection = selectQuizRound(pool, currentProgress[topic.id], chosenDiff);
    setRoundQuestions(selection.questions);
    setCycleResetNotice(selection.cycleReset);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers({});
    setFinished(false);
    setShowReview(false);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setDifficulty(initialDifficulty);
    fetchTopicQuestions(topic.id)
      .then((res) => {
        if (!active) return;
        setAllQuestions(res.questions);
        startRoundFromPool(res.questions, progress, initialDifficulty);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load quiz questions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id]);

  const tierCounts = useMemo(() => {
    return {
      all: allQuestions.length,
      easy: allQuestions.filter((q) => q.difficulty === 'easy').length,
      medium: allQuestions.filter((q) => q.difficulty === 'medium').length,
      hard: allQuestions.filter((q) => q.difficulty === 'hard').length,
    };
  }, [allQuestions]);

  const handleChangeDifficulty = (nextDiff: DifficultyFilter) => {
    setDifficulty(nextDiff);
    startRoundFromPool(allQuestions, progress, nextDiff);
  };

  const handleResetDifficultyCycle = () => {
    const cleared = resetTopicCycle(progress, topic.id);
    onSaveProgress(cleared);
    startRoundFromPool(allQuestions, cleared, difficulty);
  };

  const handleSelectAnswer = (optionIdx: number) => {
    if (selectedOption !== null || finished) return;
    const currentQ = roundQuestions[currentIndex];
    if (!currentQ) return;

    setSelectedOption(optionIdx);
    const updatedAnswers = { ...answers, [currentQ.id]: optionIdx };
    setAnswers(updatedAnswers);
  };

  const handleNextOrFinish = () => {
    if (selectedOption === null) return;
    if (currentIndex + 1 < roundQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    const finalScore = roundQuestions.reduce((acc, q) => {
      return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
    }, 0);

    const nextProgress = recordCompletedRound(
      progress,
      topic.id,
      roundQuestions.map((q) => q.id),
      finalScore,
      roundQuestions.length,
      allQuestions,
      cycleResetNotice
    );
    onSaveProgress(nextProgress);
    onRecordRoundStats({
      topicId: topic.id,
      topicTitle: topic.title,
      category: topic.category,
      difficulty,
      score: finalScore,
      total: roundQuestions.length,
    });
    setFinished(true);
  };

  const handleRestartQuiz = () => {
    startRoundFromPool(allQuestions, progress, difficulty);
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-300">
            Entering GNOSIS Arena for <strong className="text-white">{topic.title}</strong>...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div role="alert" className="bg-rose-950/60 border border-rose-400/40 rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-rose-200">Could not load quiz</h2>
          <p className="text-sm text-rose-100">{error}</p>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-4 py-2 bg-[#0b132b] border border-rose-400/40 text-rose-100 text-sm font-semibold rounded-xl cursor-pointer"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (roundQuestions.length === 0) {
    const hasQuestionsInOtherTiers = allQuestions.length > 0 && difficulty !== 'all';
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-300 min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Topics</span>
        </button>

        <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            {hasQuestionsInOtherTiers
              ? `No unused ${difficulty.toUpperCase()} questions left in this cycle`
              : `No approved questions in ${topic.title} yet`}
          </h2>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            {hasQuestionsInOtherTiers
              ? 'Switch difficulty level or reset the topic cycle to play fresh questions.'
              : 'Submit questions for this topic and wait for admin approval to start playing.'}
          </p>
          {hasQuestionsInOtherTiers && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleChangeDifficulty('all')}
                className="min-h-[44px] px-5 py-2 bg-gradient-to-r from-amber-300 to-amber-400 text-[#050a18] text-sm font-bold rounded-xl cursor-pointer"
              >
                Play All Levels ({allQuestions.length})
              </button>
              <button
                type="button"
                onClick={handleResetDifficultyCycle}
                className="min-h-[44px] px-5 py-2 bg-[#070d1f] border border-sky-400/35 text-sky-200 text-sm font-semibold rounded-xl cursor-pointer"
              >
                Reset Topic Cycle
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // RESULTS SCREEN
  if (finished) {
    const score = roundQuestions.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const total = roundQuestions.length;
    const incorrectCount = total - score;
    const pct = Math.round((score / total) * 100);
    const updatedRec = progress[topic.id];
    const usedCount = updatedRec ? updatedRec.usedQuestionIds.length : 0;
    const remainingCount = Math.max(0, allQuestions.length - usedCount);

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-300 min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Arena Topics</span>
        </button>

        <div className="bg-[#0b132b]/95 border border-amber-400/35 rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-sky-400/15">
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                {topic.subtitle} · {difficulty === 'all' ? 'Mixed Difficulty' : `${difficulty} Level`}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {topic.title}
              </h1>
            </div>
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center">
                <Trophy className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <div className="font-mono text-3xl font-bold text-amber-300 tabular-nums">
                  {score} / {total}
                </div>
                <div className="text-xs font-semibold text-sky-200 tabular-nums">
                  {pct}% Accuracy
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="bg-[#070d1f] border border-sky-400/20 rounded-xl p-3.5">
              <div className="text-xs text-slate-400">Correct</div>
              <div className="font-mono text-xl font-bold text-emerald-300 tabular-nums mt-0.5">
                {score}
              </div>
            </div>
            <div className="bg-[#070d1f] border border-sky-400/20 rounded-xl p-3.5">
              <div className="text-xs text-slate-400">Incorrect</div>
              <div className="font-mono text-xl font-bold text-rose-300 tabular-nums mt-0.5">
                {incorrectCount}
              </div>
            </div>
            <div className="bg-[#070d1f] border border-sky-400/20 rounded-xl p-3.5">
              <div className="text-xs text-slate-400">Unused Left</div>
              <div className="font-mono text-xl font-bold text-sky-300 tabular-nums mt-0.5">
                {remainingCount === 0 ? `${allQuestions.length} (Reset)` : remainingCount}
              </div>
            </div>
            <div className="bg-[#070d1f] border border-sky-400/20 rounded-xl p-3.5">
              <div className="text-xs text-slate-400">Bank Size</div>
              <div className="font-mono text-xl font-bold text-white tabular-nums mt-0.5">
                {allQuestions.length}
              </div>
            </div>
          </div>

          {remainingCount === 0 && (
            <div className="bg-emerald-500/15 border border-emerald-400/35 rounded-xl p-4 text-sm text-emerald-100 flex items-start gap-2.5">
              <Sparkles className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                You completed every question in <strong>{topic.title}</strong>! Your topic cycle has
                been automatically reset so your next round starts fresh.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRestartQuiz}
              className="min-h-[48px] px-6 py-3 bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:brightness-105 text-[#050a18] text-sm font-bold rounded-xl transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Restart Quiz</span>
            </button>

            {nextTopic && onNextQuiz && (
              <button
                type="button"
                onClick={() => onNextQuiz(nextTopic)}
                className="min-h-[48px] px-5 py-3 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/45 text-sm font-semibold rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Next Quiz: {nextTopic.title}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowReview((prev) => !prev)}
              className="min-h-[48px] px-5 py-3 bg-[#070d1f] hover:bg-[#101c3d] text-white border border-sky-400/30 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              {showReview ? 'Hide Answer Review' : 'Review Answers & Explanations'}
            </button>

            <button
              type="button"
              onClick={onBack}
              className="min-h-[48px] px-4 py-3 text-slate-300 hover:text-amber-300 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Choose Another Topic
            </button>
          </div>
        </div>

        {/* Question-by-Question Review with Explanations */}
        {showReview && (
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Round Review</h2>
            {roundQuestions.map((q, idx) => {
              const userChoice = answers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="bg-[#0b132b] border border-sky-400/20 rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-white">
                      {idx + 1}. {q.question}
                    </p>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 shrink-0">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        Incorrect
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-300 space-y-1">
                    <div>
                      Your answer:{' '}
                      <span
                        className={
                          isCorrect ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'
                        }
                      >
                        {userChoice !== undefined
                          ? `${OPTION_LETTERS[userChoice]}. ${q.options[userChoice]}`
                          : 'Not answered'}
                      </span>
                    </div>
                    {!isCorrect && (
                      <div>
                        Correct answer:{' '}
                        <span className="text-emerald-300 font-semibold">
                          {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                        </span>
                      </div>
                    )}
                    {q.explanation && (
                      <div className="pt-1.5 text-sky-200/90 flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ACTIVE QUIZ QUESTION VIEW
  const currentQ = roundQuestions[currentIndex];
  const progressPct = Math.round(((currentIndex + 1) / roundQuestions.length) * 100);
  const isAnswered = selectedOption !== null;
  const isRight = isAnswered && selectedOption === currentQ.correctIndex;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-300 min-h-[44px] self-start cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Exit Arena</span>
        </button>

        <div className="sm:text-right">
          <div className="text-xs font-medium text-sky-300">{topic.subtitle}</div>
          <div className="font-display text-base sm:text-lg font-bold text-white">
            {topic.title}
          </div>
        </div>
      </div>

      {/* Difficulty Level Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#070d1f] border border-sky-400/20 rounded-xl p-2">
        <span className="text-xs font-semibold text-slate-300 px-2">Difficulty:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const count = tierCounts[opt.id];
            return (
              <button
                key={opt.id}
                type="button"
                disabled={opt.id !== 'all' && count === 0}
                onClick={() => handleChangeDifficulty(opt.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  difficulty === opt.id
                    ? 'bg-amber-400 text-[#050a18] font-bold'
                    : 'bg-[#0b132b] text-slate-300 hover:text-white border border-sky-400/20'
                }`}
              >
                {opt.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {cycleResetNotice && currentIndex === 0 && (
        <div className="bg-sky-500/15 border border-sky-400/35 rounded-xl px-4 py-3 text-xs sm:text-sm text-sky-100">
          Fresh cycle started — all {allQuestions.length} questions in this topic are back in rotation!
        </div>
      )}

      {roundQuestions.length < 10 && currentIndex === 0 && (
        <div className="bg-amber-400/15 border border-amber-400/35 rounded-xl px-4 py-3 text-xs sm:text-sm text-amber-100">
          Showing the {roundQuestions.length} remaining unused{' '}
          {roundQuestions.length === 1 ? 'question' : 'questions'} in this filter before the cycle resets.
        </div>
      )}

      {/* Question Card */}
      <div className="bg-[#0b132b]/95 border border-sky-400/25 rounded-2xl p-5 sm:p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
        {/* Progress & Question Tags */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-300">
            <span className="font-mono tabular-nums text-amber-300">
              Question {currentIndex + 1} of {roundQuestions.length}
            </span>
            <div className="flex items-center gap-2">
              {currentQ.dateTag && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/30 font-mono text-[11px]">
                  <Calendar className="w-3 h-3" aria-hidden="true" />
                  {currentQ.dateTag}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-mono uppercase border ${
                  currentQ.difficulty === 'easy'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                    : currentQ.difficulty === 'hard'
                    ? 'bg-rose-500/15 text-rose-300 border-rose-400/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                }`}
              >
                {currentQ.difficulty}
              </span>
              <span className="font-mono tabular-nums text-sky-300">{progressPct}%</span>
            </div>
          </div>

          <div className="w-full h-2 bg-[#070d1f] rounded-full overflow-hidden border border-sky-400/15">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-yellow-300 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Question Prompt */}
        <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
          {currentQ.question}
        </h2>

        {/* Four Randomized Options (Single Answer Locked on Tap) */}
        <div className="space-y-3">
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectOption = idx === currentQ.correctIndex;

            let btnStyle =
              'bg-[#070d1f] border-sky-400/25 hover:border-amber-400/70 hover:bg-[#111c3d] text-white';
            let badgeStyle = 'bg-[#101c3d] text-amber-300 border border-sky-400/25';

            if (isAnswered) {
              if (isCorrectOption) {
                btnStyle = 'bg-emerald-500/15 border-emerald-400 text-emerald-50';
                badgeStyle = 'bg-emerald-500 text-[#041f16] border-emerald-400';
              } else if (isSelected && !isCorrectOption) {
                btnStyle = 'bg-rose-500/15 border-rose-400 text-rose-50';
                badgeStyle = 'bg-rose-500 text-white border-rose-400';
              } else {
                btnStyle = 'bg-[#070d1f]/60 border-slate-800 text-slate-400 opacity-75';
                badgeStyle = 'bg-slate-800 text-slate-400 border-slate-700';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectAnswer(idx)}
                className={`w-full min-h-[54px] px-4 py-3.5 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${btnStyle}`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`w-8 h-8 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 ${badgeStyle}`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug">{opt}</span>
                </div>

                {isAnswered && isCorrectOption && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                )}
                {isAnswered && isSelected && !isCorrectOption && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback + Explanation + Next Button */}
        {isAnswered && (
          <div className="pt-4 border-t border-sky-400/15 space-y-4">
            <div
              role="status"
              className={`rounded-xl p-4 border space-y-1.5 ${
                isRight
                  ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-100'
                  : 'bg-rose-500/12 border-rose-400/35 text-rose-100'
              }`}
            >
              <div className="text-sm font-bold flex items-center gap-2">
                {isRight ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span>Correct! +1 Point</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-300 shrink-0" aria-hidden="true" />
                    <span>
                      Incorrect — Correct answer is {OPTION_LETTERS[currentQ.correctIndex]} (
                      {currentQ.options[currentQ.correctIndex]})
                    </span>
                  </>
                )}
              </div>
              {currentQ.explanation && (
                <p className="text-xs sm:text-sm text-sky-100/90 pl-7 leading-relaxed">
                  {currentQ.explanation}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNextOrFinish}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:brightness-105 text-[#050a18] text-sm font-bold rounded-xl transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>
                  {currentIndex + 1 < roundQuestions.length ? 'Next Question' : 'View Final Score'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
