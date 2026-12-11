export type BuiltinCategoryId =
  | 'games'
  | 'movies'
  | 'general-knowledge'
  | 'sports'
  | 'subject-knowledge';

export type MainCategoryId = string;

export type SubjectTrackId = 'school' | 'intermediate' | 'btech';

export type BTechBranchId = 'CSE' | 'AIML' | 'ECE' | 'EEE' | 'Civil' | 'Mechanical';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type DifficultyFilter = DifficultyLevel | 'all';

export type RawQuestionTuple =
  | readonly [
      question: string,
      options: readonly [string, string, string, string],
      correctIndex: 0 | 1 | 2 | 3
    ]
  | readonly [
      question: string,
      options: readonly [string, string, string, string],
      correctIndex: 0 | 1 | 2 | 3,
      difficulty: DifficultyLevel,
      explanation: string,
      dateTag?: string
    ];

export interface CategoryDefinition {
  id: MainCategoryId;
  title: string;
  description: string;
  image?: string;
  accentColor: string;
  isCustom?: boolean;
}

export interface QuizQuestion {
  id: string;
  topicId: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty: DifficultyLevel;
  explanation: string;
  dateTag?: string;
  source: 'builtin' | 'community';
  createdAt?: string;
  updatedAt?: string;
}

export interface TopicDefinition {
  id: string;
  category: MainCategoryId;
  title: string;
  subtitle: string;
  targetCount: number;
  isCustom?: boolean;
  group?: 'language' | 'genre' | 'esports' | 'board' | 'core' | 'custom' | 'physical' | 'online';
  track?: SubjectTrackId;
  levelLabel?: string;
  branch?: BTechBranchId;
}

export interface PendingSubmission {
  id: string;
  category: MainCategoryId;
  topicId: string;
  topicLabel: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty: DifficultyLevel;
  explanation?: string;
  submittedBy: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface TopicUsageRecord {
  usedQuestionIds: string[];
  cyclesCompleted: number;
  lastScore?: number;
  lastTotal?: number;
  lastPlayedAt?: string;
}

export interface QuizHistoryEntry {
  id: string;
  topicId: string;
  topicTitle: string;
  category: MainCategoryId;
  difficulty: DifficultyFilter;
  score: number;
  total: number;
  playedAt: string;
}

export interface CategoryAggregateStats {
  quizzesPlayed: number;
  correct: number;
  total: number;
}

export interface StudentAnalytics {
  totalQuizzesPlayed: number;
  totalCorrect: number;
  totalIncorrect: number;
  highestScore: number;
  highestPct: number;
  categoryStats: Record<string, CategoryAggregateStats>;
  recentHistory: QuizHistoryEntry[];
}

export type StudentProgressMap = Record<string, TopicUsageRecord>;

export interface StudentProfilePayload {
  topics: StudentProgressMap;
  analytics: StudentAnalytics;
}

export interface TopicSummary {
  topicId: string;
  totalAvailable: number;
  targetCount: number;
  isComplete: boolean;
}

export interface LeaderboardEntry {
  playerId: string;
  quizzesPlayed: number;
  totalCorrect: number;
  highestPct: number;
}

export interface CommunityStats {
  totalPlayers: number;
  leaderboard: LeaderboardEntry[];
}
