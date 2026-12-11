import type {
  CategoryDefinition,
  CommunityStats,
  DifficultyLevel,
  MainCategoryId,
  PendingSubmission,
  QuizQuestion,
  StudentAnalytics,
  StudentProgressMap,
  TopicDefinition,
} from '../types/quiz.ts';

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export interface CatalogResponse {
  customCategories: CategoryDefinition[];
  customTopics: TopicDefinition[];
  topicOverrides: Record<
    string,
    Partial<Pick<TopicDefinition, 'title' | 'subtitle' | 'targetCount' | 'group'>>
  >;
  deletedTopicIds: string[];
  counts: Record<string, number>;
  difficultyCounts: Record<string, { easy: number; medium: number; hard: number }>;
  communityStats?: CommunityStats;
}

export async function fetchCatalog(): Promise<CatalogResponse> {
  const res = await fetch('/api/catalog');
  return parseJson<CatalogResponse>(res);
}

export async function fetchTopicQuestions(
  topicId: string
): Promise<{ topic: TopicDefinition; questions: QuizQuestion[] }> {
  const res = await fetch(`/api/topics/${encodeURIComponent(topicId)}/questions`);
  return parseJson<{ topic: TopicDefinition; questions: QuizQuestion[] }>(res);
}

export async function createCustomGameTopic(
  title: string,
  subtitle?: string
): Promise<{ topic: TopicDefinition }> {
  const res = await fetch('/api/topics/custom', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, subtitle }),
  });
  return parseJson<{ topic: TopicDefinition }>(res);
}

export async function submitQuestion(payload: {
  category: MainCategoryId;
  topicId: string;
  topicLabel: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty: DifficultyLevel;
  explanation?: string;
  submittedBy: string;
}): Promise<{ submission: PendingSubmission; message: string }> {
  const res = await fetch('/api/submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<{ submission: PendingSubmission; message: string }>(res);
}

export async function fetchStudentProgress(studentId: string): Promise<{
  studentId: string;
  progress: StudentProgressMap;
  analytics: StudentAnalytics | null;
}> {
  const res = await fetch(`/api/progress/${encodeURIComponent(studentId)}`);
  return parseJson<{
    studentId: string;
    progress: StudentProgressMap;
    analytics: StudentAnalytics | null;
  }>(res);
}

export async function saveStudentProgress(
  studentId: string,
  progress: StudentProgressMap,
  analytics?: StudentAnalytics
): Promise<{
  studentId: string;
  progress: StudentProgressMap;
  analytics: StudentAnalytics | null;
}> {
  const res = await fetch(`/api/progress/${encodeURIComponent(studentId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ progress, analytics }),
  });
  return parseJson<{
    studentId: string;
    progress: StudentProgressMap;
    analytics: StudentAnalytics | null;
  }>(res);
}

// Admin API
export interface AdminStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
}

export async function fetchAdminStatus(): Promise<AdminStatus> {
  const res = await fetch('/api/admin/status');
  return parseJson<AdminStatus>(res);
}

export async function claimAdminPassword(password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJson<{ token: string }>(res);
}

export async function loginAdmin(password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJson<{ token: string }>(res);
}

export interface AdminTopicStat {
  id: string;
  category: MainCategoryId;
  group?: TopicDefinition['group'];
  title: string;
  subtitle: string;
  targetCount: number;
  activeCount: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  isCustom: boolean;
}

export interface AdminGlobalStats {
  totalTopics: number;
  totalQuestions: number;
  totalEasy: number;
  totalMedium: number;
  totalHard: number;
  pendingCount: number;
  communityCount: number;
  byCategory: Record<string, { title: string; topics: number; questions: number }>;
}

export interface AdminOverviewResponse {
  pending: PendingSubmission[];
  history: PendingSubmission[];
  categories: CategoryDefinition[];
  communityQuestions: (QuizQuestion & { topicTitle: string; topicSubtitle: string })[];
  topicStats: AdminTopicStat[];
  globalStats: AdminGlobalStats;
}

export async function fetchAdminOverview(token: string): Promise<AdminOverviewResponse> {
  const res = await fetch('/api/admin/overview', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<AdminOverviewResponse>(res);
}

export async function fetchAdminTopicQuestions(
  token: string,
  topicId: string
): Promise<{ topic: TopicDefinition; questions: QuizQuestion[] }> {
  const res = await fetch(`/api/admin/topics/${encodeURIComponent(topicId)}/questions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<{ topic: TopicDefinition; questions: QuizQuestion[] }>(res);
}

export async function createAdminCategory(
  token: string,
  payload: { title: string; description?: string; accentColor?: string }
): Promise<{ category: CategoryDefinition }> {
  const res = await fetch('/api/admin/categories', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ category: CategoryDefinition }>(res);
}

export async function deleteAdminCategory(
  token: string,
  categoryId: string
): Promise<{ deletedCategoryId: string }> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(categoryId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<{ deletedCategoryId: string }>(res);
}

export async function createAdminTopic(
  token: string,
  payload: {
    category: MainCategoryId;
    title: string;
    subtitle?: string;
    group?: TopicDefinition['group'];
    targetCount?: number;
  }
): Promise<{ topic: TopicDefinition }> {
  const res = await fetch('/api/admin/topics', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ topic: TopicDefinition }>(res);
}

export async function updateAdminTopic(
  token: string,
  topicId: string,
  payload: Partial<Pick<TopicDefinition, 'title' | 'subtitle' | 'targetCount' | 'group'>>
): Promise<{ topic: TopicDefinition }> {
  const res = await fetch(`/api/admin/topics/${encodeURIComponent(topicId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ topic: TopicDefinition }>(res);
}

export async function deleteAdminTopic(
  token: string,
  topicId: string
): Promise<{ deletedTopicId: string }> {
  const res = await fetch(`/api/admin/topics/${encodeURIComponent(topicId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<{ deletedTopicId: string }>(res);
}

export async function createAdminQuestion(
  token: string,
  payload: {
    topicId: string;
    question: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    difficulty: DifficultyLevel;
    explanation: string;
    dateTag?: string;
  }
): Promise<{ question: QuizQuestion }> {
  const res = await fetch('/api/admin/questions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ question: QuizQuestion }>(res);
}

export async function updateAdminQuestion(
  token: string,
  questionId: string,
  payload: {
    question?: string;
    options?: [string, string, string, string];
    correctIndex?: 0 | 1 | 2 | 3;
    difficulty?: DifficultyLevel;
    explanation?: string;
    dateTag?: string;
  }
): Promise<{ question: QuizQuestion }> {
  const res = await fetch(`/api/admin/questions/${encodeURIComponent(questionId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ question: QuizQuestion }>(res);
}

export async function approveSubmission(
  token: string,
  submissionId: string,
  overrides?: { difficulty?: DifficultyLevel; explanation?: string }
): Promise<{ submission: PendingSubmission; question: QuizQuestion }> {
  const res = await fetch(`/api/admin/submissions/${encodeURIComponent(submissionId)}/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(overrides || {}),
  });
  return parseJson<{ submission: PendingSubmission; question: QuizQuestion }>(res);
}

export async function rejectSubmission(
  token: string,
  submissionId: string
): Promise<{ submission: PendingSubmission }> {
  const res = await fetch(`/api/admin/submissions/${encodeURIComponent(submissionId)}/reject`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<{ submission: PendingSubmission }>(res);
}

export async function deleteAdminQuestion(
  token: string,
  questionId: string
): Promise<{ deleted: string }> {
  const res = await fetch(`/api/admin/questions/${encodeURIComponent(questionId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<{ deleted: string }>(res);
}
