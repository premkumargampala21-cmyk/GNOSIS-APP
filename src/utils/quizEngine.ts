import type {
  DifficultyFilter,
  QuizQuestion,
  StudentAnalytics,
  StudentProgressMap,
  TopicUsageRecord,
} from '../types/quiz.ts';

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Randomize the four answer options of a question while updating `correctIndex` accurately.
 */
export function shuffleQuestionOptions(q: QuizQuestion): QuizQuestion {
  const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
  const shuffled = shuffleArray(tagged);
  const nextCorrect = shuffled.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    ...q,
    options: shuffled.map((item) => item.text) as [string, string, string, string],
    correctIndex: nextCorrect,
  };
}

export interface QuizRoundSelection {
  questions: QuizQuestion[];
  cycleReset: boolean;
  difficultyReset: boolean;
  cyclesCompleted: number;
  remainingBeforeRound: number;
  remainingInDifficulty: number;
  totalAvailable: number;
}

export function selectQuizRound(
  allTopicQuestions: QuizQuestion[],
  topicRecord?: TopicUsageRecord,
  difficulty: DifficultyFilter = 'all'
): QuizRoundSelection {
  const totalAvailable = allTopicQuestions.length;
  if (totalAvailable === 0) {
    return {
      questions: [],
      cycleReset: false,
      difficultyReset: false,
      cyclesCompleted: topicRecord?.cyclesCompleted ?? 0,
      remainingBeforeRound: 0,
      remainingInDifficulty: 0,
      totalAvailable: 0,
    };
  }

  const validIds = new Set(allTopicQuestions.map((q) => q.id));
  const cleanedUsed = (topicRecord?.usedQuestionIds ?? []).filter((id) => validIds.has(id));
  const usedSet = new Set(cleanedUsed);

  let unusedAll = allTopicQuestions.filter((q) => !usedSet.has(q.id));
  let cycleReset = false;
  let difficultyReset = false;
  let cyclesCompleted = topicRecord?.cyclesCompleted ?? 0;

  if (unusedAll.length === 0) {
    cycleReset = true;
    cyclesCompleted += 1;
    unusedAll = [...allTopicQuestions];
  }

  let poolForRound =
    difficulty === 'all'
      ? unusedAll
      : unusedAll.filter((q) => q.difficulty === difficulty);

  // If the entire topic still has questions in other tiers, only return what matches the selected tier;
  // if NO questions of that difficulty exist in the entire topic, fall back gracefully to unusedAll.
  const anyOfDifficulty =
    difficulty === 'all'
      ? totalAvailable
      : allTopicQuestions.filter((q) => q.difficulty === difficulty).length;

  if (difficulty !== 'all' && poolForRound.length === 0 && anyOfDifficulty > 0) {
    // User exhausted this difficulty tier within the current topic cycle -> mark difficultyReset cleanly
    difficultyReset = true;
  }

  const shuffled = shuffleArray(poolForRound);
  const count = Math.min(10, shuffled.length);
  const selected = shuffled.slice(0, count).map(shuffleQuestionOptions);

  return {
    questions: selected,
    cycleReset,
    difficultyReset,
    cyclesCompleted,
    remainingBeforeRound: unusedAll.length,
    remainingInDifficulty: poolForRound.length,
    totalAvailable,
  };
}

export function recordCompletedRound(
  progressMap: StudentProgressMap,
  topicId: string,
  answeredQuestionIds: string[],
  score: number,
  total: number,
  allTopicQuestions: QuizQuestion[],
  wasCycleReset: boolean
): StudentProgressMap {
  const existing = progressMap[topicId] ?? { usedQuestionIds: [], cyclesCompleted: 0 };
  const validIds = new Set(allTopicQuestions.map((q) => q.id));

  const baseUsed = wasCycleReset
    ? []
    : existing.usedQuestionIds.filter((id) => validIds.has(id));

  const mergedSet = new Set([...baseUsed, ...answeredQuestionIds]);
  let cyclesCompleted = wasCycleReset ? existing.cyclesCompleted + 1 : existing.cyclesCompleted;
  let finalUsed = Array.from(mergedSet);

  if (allTopicQuestions.length > 0 && finalUsed.length >= allTopicQuestions.length) {
    finalUsed = [];
    cyclesCompleted += 1;
  }

  return {
    ...progressMap,
    [topicId]: {
      usedQuestionIds: finalUsed,
      cyclesCompleted,
      lastScore: score,
      lastTotal: total,
      lastPlayedAt: new Date().toISOString(),
    },
  };
}

export function resetTopicCycle(
  progressMap: StudentProgressMap,
  topicId: string
): StudentProgressMap {
  const existing = progressMap[topicId] ?? { usedQuestionIds: [], cyclesCompleted: 0 };
  return {
    ...progressMap,
    [topicId]: {
      ...existing,
      usedQuestionIds: [],
    },
  };
}

export const EMPTY_ANALYTICS: StudentAnalytics = {
  totalQuizzesPlayed: 0,
  totalCorrect: 0,
  totalIncorrect: 0,
  highestScore: 0,
  highestPct: 0,
  categoryStats: {},
  recentHistory: [],
};

export function recordRoundAnalytics(
  prev: StudentAnalytics,
  entry: {
    topicId: string;
    topicTitle: string;
    category: string;
    difficulty: DifficultyFilter;
    score: number;
    total: number;
  }
): StudentAnalytics {
  const incorrect = Math.max(0, entry.total - entry.score);
  const pct = entry.total > 0 ? Math.round((entry.score / entry.total) * 100) : 0;
  const prevCat = prev.categoryStats[entry.category] || {
    quizzesPlayed: 0,
    correct: 0,
    total: 0,
  };

  return {
    totalQuizzesPlayed: prev.totalQuizzesPlayed + 1,
    totalCorrect: prev.totalCorrect + entry.score,
    totalIncorrect: prev.totalIncorrect + incorrect,
    highestScore: Math.max(prev.highestScore, entry.score),
    highestPct: Math.max(prev.highestPct, pct),
    categoryStats: {
      ...prev.categoryStats,
      [entry.category]: {
        quizzesPlayed: prevCat.quizzesPlayed + 1,
        correct: prevCat.correct + entry.score,
        total: prevCat.total + entry.total,
      },
    },
    recentHistory: [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        topicId: entry.topicId,
        topicTitle: entry.topicTitle,
        category: entry.category,
        difficulty: entry.difficulty,
        score: entry.score,
        total: entry.total,
        playedAt: new Date().toISOString(),
      },
      ...prev.recentHistory,
    ].slice(0, 25),
  };
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export function computeAchievements(
  analytics: StudentAnalytics,
  progress: StudentProgressMap
): AchievementBadge[] {
  const categoriesPlayed = Object.keys(analytics.categoryStats).length;
  const completedCycles = Object.values(progress).reduce(
    (sum, r) => sum + (r.cyclesCompleted || 0),
    0
  );

  return [
    {
      id: 'first-spark',
      title: 'Arena Initiate',
      description: 'Complete your first GNOSIS quiz round.',
      unlocked: analytics.totalQuizzesPlayed >= 1,
    },
    {
      id: 'sharp-mind',
      title: 'Sharp Mind',
      description: 'Score 80% or higher on a quiz round.',
      unlocked: analytics.highestPct >= 80,
    },
    {
      id: 'perfect-crown',
      title: 'Grand Champion',
      description: 'Achieve a 100% perfect quiz score.',
      unlocked: analytics.highestPct === 100 && analytics.totalQuizzesPlayed >= 1,
    },
    {
      id: 'polymath',
      title: 'Cosmic Explorer',
      description: 'Play quizzes across 3 or more distinct categories.',
      unlocked: categoriesPlayed >= 3,
    },
    {
      id: 'streak-five',
      title: 'Dedicated Scholar',
      description: 'Complete 5 quiz rounds across GNOSIS.',
      unlocked: analytics.totalQuizzesPlayed >= 5,
    },
    {
      id: 'cycle-master',
      title: 'Bank Conqueror',
      description: 'Exhaust every question in a topic to complete a full cycle.',
      unlocked: completedCycles >= 1,
    },
  ];
}

export function getUnusedCount(
  totalAvailable: number,
  allQuestionIds: Set<string>,
  record?: TopicUsageRecord
): number {
  if (totalAvailable === 0) return 0;
  const usedValid = (record?.usedQuestionIds ?? []).filter((id) => allQuestionIds.has(id));
  const remaining = totalAvailable - new Set(usedValid).size;
  return remaining <= 0 ? totalAvailable : remaining;
}
