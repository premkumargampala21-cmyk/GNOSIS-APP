import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_CATEGORIES, BUILTIN_TOPICS, slugifyTopic } from './src/data/taxonomy.ts';
import {
  BUILTIN_QUESTIONS_BY_TOPIC,
  getBuiltinTopicMap,
  normalizeQuestionText,
  validateQuestionInput,
} from './src/data/questionBank.ts';
import type {
  CategoryDefinition,
  DifficultyLevel,
  MainCategoryId,
  PendingSubmission,
  QuizQuestion,
  StudentAnalytics,
  StudentProgressMap,
  TopicDefinition,
} from './src/types/quiz.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'quizmaster-store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

type TopicOverride = Partial<Pick<TopicDefinition, 'title' | 'subtitle' | 'targetCount' | 'group'>>;
type QuestionOverride = Partial<
  Pick<QuizQuestion, 'question' | 'options' | 'correctIndex' | 'difficulty' | 'explanation' | 'dateTag'>
>;

interface StoreSchema {
  customCategories: CategoryDefinition[];
  customTopics: TopicDefinition[];
  topicOverrides: Record<string, TopicOverride>;
  deletedTopicIds: string[];
  communityQuestions: QuizQuestion[];
  questionOverrides: Record<string, QuestionOverride>;
  submissions: PendingSubmission[];
  deletedBuiltinIds: string[];
  studentProgress: Record<string, StudentProgressMap>;
  studentAnalytics: Record<string, StudentAnalytics>;
  adminCredential: AdminCredential | null;
}

const DEFAULT_STORE: StoreSchema = {
  customCategories: [],
  customTopics: [],
  topicOverrides: {},
  deletedTopicIds: [],
  communityQuestions: [],
  questionOverrides: {},
  submissions: [],
  deletedBuiltinIds: [],
  studentProgress: {},
  studentAnalytics: {},
  adminCredential: null,
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore(): StoreSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
    return structuredClone(DEFAULT_STORE);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    return {
      customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
      customTopics: Array.isArray(parsed.customTopics) ? parsed.customTopics : [],
      topicOverrides:
        parsed.topicOverrides && typeof parsed.topicOverrides === 'object' ? parsed.topicOverrides : {},
      deletedTopicIds: Array.isArray(parsed.deletedTopicIds) ? parsed.deletedTopicIds : [],
      communityQuestions: Array.isArray(parsed.communityQuestions) ? parsed.communityQuestions : [],
      questionOverrides:
        parsed.questionOverrides && typeof parsed.questionOverrides === 'object'
          ? parsed.questionOverrides
          : {},
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
      deletedBuiltinIds: Array.isArray(parsed.deletedBuiltinIds) ? parsed.deletedBuiltinIds : [],
      studentProgress:
        parsed.studentProgress && typeof parsed.studentProgress === 'object'
          ? parsed.studentProgress
          : {},
      studentAnalytics:
        parsed.studentAnalytics && typeof parsed.studentAnalytics === 'object'
          ? parsed.studentAnalytics
          : {},
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch (err) {
    console.error('Failed to read store file, initializing clean store:', err);
    return structuredClone(DEFAULT_STORE);
  }
}

let store: StoreSchema = loadStore();
let writeChain: Promise<void> = Promise.resolve();

function persistStore(): Promise<void> {
  const snapshot = JSON.stringify(store, null, 2);
  writeChain = writeChain.then(async () => {
    ensureDataDir();
    const tmp = `${DB_FILE}.tmp`;
    await fs.promises.writeFile(tmp, snapshot, 'utf8');
    await fs.promises.rename(tmp, DB_FILE);
  });
  return writeChain;
}

function hashPassword(password: string, salt: string): Buffer {
  return crypto.scryptSync(password, salt, 64);
}

function verifyPasswordAgainstEnv(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyPasswordAgainstClaim(input: string, cred: AdminCredential): boolean {
  const derived = hashPassword(input, cred.salt);
  const stored = Buffer.from(cred.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function isAdminConfigured(): boolean {
  return getEnvPasscode().length > 0 || store.adminCredential !== null;
}

interface SessionPayload {
  role: 'admin';
  iat: number;
  exp: number;
}

function signAdminToken(): string {
  const now = Date.now();
  const payload: SessionPayload = {
    role: 'admin',
    iat: now,
    exp: now + 8 * 60 * 60 * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [body, sig] = parts;
  if (!body || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && Date.now() < parsed.exp;
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session. Please sign in again.' });
    return;
  }
  next();
}

function getAllCategories(): CategoryDefinition[] {
  return [...BUILTIN_CATEGORIES, ...store.customCategories];
}

function getAllTopics(): TopicDefinition[] {
  const deletedSet = new Set(store.deletedTopicIds);
  return [...BUILTIN_TOPICS, ...store.customTopics]
    .filter((t) => !deletedSet.has(t.id))
    .map((t) => {
      const ov = store.topicOverrides[t.id];
      return ov ? { ...t, ...ov } : t;
    });
}

function applyQuestionOverride(q: QuizQuestion): QuizQuestion {
  const ov = store.questionOverrides[q.id];
  if (!ov) return q;
  return {
    ...q,
    question: ov.question ?? q.question,
    options: ov.options ?? q.options,
    correctIndex: ov.correctIndex ?? q.correctIndex,
    difficulty: ov.difficulty ?? q.difficulty,
    explanation: ov.explanation ?? q.explanation,
    dateTag: ov.dateTag !== undefined ? ov.dateTag : q.dateTag,
  };
}

function getActiveQuestionsForTopic(topicId: string): QuizQuestion[] {
  const deletedSet = new Set(store.deletedBuiltinIds);
  const builtin = (BUILTIN_QUESTIONS_BY_TOPIC[topicId] || [])
    .filter((q) => !deletedSet.has(q.id))
    .map(applyQuestionOverride);
  const community = store.communityQuestions
    .filter((q) => q.topicId === topicId)
    .map(applyQuestionOverride);
  return [...builtin, ...community];
}

function parseDifficulty(val: unknown): DifficultyLevel {
  if (val === 'easy' || val === 'medium' || val === 'hard') return val;
  return 'medium';
}

function sanitizeSlug(value: string): string {
  return slugifyTopic(value).slice(0, 48);
}

function sanitizeStudentId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 48);
}

async function createServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'GNOSIS' });
  });

  // Catalog: all categories, topics, overrides, deleted IDs, and live counts
  app.get('/api/catalog', (_req, res) => {
    const topics = getAllTopics();
    const counts: Record<string, number> = {};
    const difficultyCounts: Record<string, { easy: number; medium: number; hard: number }> = {};

    for (const t of topics) {
      const qs = getActiveQuestionsForTopic(t.id);
      counts[t.id] = qs.length;
      difficultyCounts[t.id] = {
        easy: qs.filter((q) => q.difficulty === 'easy').length,
        medium: qs.filter((q) => q.difficulty === 'medium').length,
        hard: qs.filter((q) => q.difficulty === 'hard').length,
      };
    }

    const syncedIds = new Set([
      ...Object.keys(store.studentProgress),
      ...Object.keys(store.studentAnalytics),
    ]);

    const leaderboard = Object.entries(store.studentAnalytics)
      .filter(([, a]) => a && a.totalQuizzesPlayed > 0)
      .map(([sid, a]) => ({
        playerId: sid,
        quizzesPlayed: a.totalQuizzesPlayed,
        totalCorrect: a.totalCorrect,
        highestPct: a.highestPct,
      }))
      .sort(
        (a, b) =>
          b.highestPct - a.highestPct ||
          b.totalCorrect - a.totalCorrect ||
          b.quizzesPlayed - a.quizzesPlayed
      )
      .slice(0, 8);

    res.json({
      customCategories: store.customCategories,
      customTopics: store.customTopics,
      topicOverrides: store.topicOverrides,
      deletedTopicIds: store.deletedTopicIds,
      counts,
      difficultyCounts,
      communityStats: {
        totalPlayers: syncedIds.size,
        leaderboard,
      },
    });
  });

  // Get all active questions for a specific topic
  app.get('/api/topics/:topicId/questions', (req, res) => {
    const topicId = decodeURIComponent(req.params.topicId || '').trim();
    const topic = getAllTopics().find((t) => t.id === topicId);
    if (!topic) {
      res.status(404).json({ error: 'Topic not found.' });
      return;
    }
    const questions = getActiveQuestionsForTopic(topicId);
    res.json({
      topic,
      questions,
    });
  });

  // Public: Create a custom Game topic
  app.post('/api/topics/custom', async (req, res) => {
    const body = req.body as { title?: unknown; subtitle?: unknown };
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const subtitle =
      typeof body.subtitle === 'string' && body.subtitle.trim().length > 0
        ? body.subtitle.trim().slice(0, 100)
        : 'Community game topic';

    if (title.length < 2 || title.length > 40) {
      res.status(400).json({ error: 'Game topic name must be between 2 and 40 characters.' });
      return;
    }

    const slug = sanitizeSlug(title);
    if (!slug) {
      res.status(400).json({ error: 'Please include letters or numbers in the topic name.' });
      return;
    }

    const topicId = `games:custom:${slug}`;
    const existing = getAllTopics().find(
      (t) => t.id === topicId || (t.category === 'games' && t.title.toLowerCase() === title.toLowerCase())
    );
    if (existing) {
      res.status(409).json({ error: `Topic "${existing.title}" already exists.` });
      return;
    }

    const newTopic: TopicDefinition = {
      id: topicId,
      category: 'games',
      group: 'custom',
      title,
      subtitle,
      targetCount: 50,
      isCustom: true,
    };

    store.customTopics.push(newTopic);
    await persistStore();
    res.status(201).json({ topic: newTopic });
  });

  // Student submits a new question (goes to Pending queue)
  app.post('/api/submissions', async (req, res) => {
    const body = req.body as {
      category?: unknown;
      topicId?: unknown;
      topicLabel?: unknown;
      question?: unknown;
      options?: unknown;
      correctIndex?: unknown;
      difficulty?: unknown;
      explanation?: unknown;
      submittedBy?: unknown;
    };

    const validCategoryIds = new Set(getAllCategories().map((c) => c.id));
    const category =
      typeof body.category === 'string' && validCategoryIds.has(body.category)
        ? (body.category as MainCategoryId)
        : null;

    if (!category) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }

    const topicId = typeof body.topicId === 'string' ? body.topicId.trim() : '';
    const matchedTopic = getAllTopics().find((t) => t.id === topicId && t.category === category);
    if (!matchedTopic) {
      res.status(400).json({ error: 'Please select a valid topic for this category.' });
      return;
    }

    const questionText = typeof body.question === 'string' ? body.question.trim() : '';
    const options = Array.isArray(body.options) ? body.options : [];
    const correctIndex = Number(body.correctIndex);

    const validationError = validateQuestionInput(questionText, options, correctIndex);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const normalized = normalizeQuestionText(questionText);

    const activeInTopic = getActiveQuestionsForTopic(matchedTopic.id);
    if (activeInTopic.some((q) => normalizeQuestionText(q.question) === normalized)) {
      res.status(409).json({ error: 'This question already exists in the selected topic.' });
      return;
    }

    const pendingInTopic = store.submissions.filter(
      (s) => s.topicId === matchedTopic.id && s.status === 'pending'
    );
    if (pendingInTopic.some((s) => normalizeQuestionText(s.question) === normalized)) {
      res.status(409).json({ error: 'An identical question is already pending admin review.' });
      return;
    }

    const submittedBy =
      typeof body.submittedBy === 'string' && body.submittedBy.trim().length > 0
        ? body.submittedBy.trim().slice(0, 40)
        : 'Student';

    const cleanOptions = options.map((o) => String(o).trim()) as [string, string, string, string];
    const difficulty = parseDifficulty(body.difficulty);
    const explanation =
      typeof body.explanation === 'string' && body.explanation.trim().length > 0
        ? body.explanation.trim().slice(0, 260)
        : `The correct answer is "${cleanOptions[correctIndex]}".`;

    const submission: PendingSubmission = {
      id: `sub_${crypto.randomUUID()}`,
      category,
      topicId: matchedTopic.id,
      topicLabel:
        typeof body.topicLabel === 'string' && body.topicLabel.trim()
          ? body.topicLabel.trim().slice(0, 80)
          : matchedTopic.title,
      question: questionText,
      options: cleanOptions,
      correctIndex: correctIndex as 0 | 1 | 2 | 3,
      difficulty,
      explanation,
      submittedBy,
      submittedAt: new Date().toISOString(),
      status: 'pending',
    };

    store.submissions.unshift(submission);
    await persistStore();

    res.status(201).json({
      submission,
      message: 'Question submitted successfully and is awaiting admin approval.',
    });
  });

  // Student progress + analytics sync endpoints
  app.get('/api/progress/:studentId', (req, res) => {
    const sid = sanitizeStudentId(req.params.studentId || '');
    if (!sid || sid.length < 3) {
      res.status(400).json({ error: 'Student ID must be at least 3 alphanumeric characters.' });
      return;
    }
    res.json({
      studentId: sid,
      progress: store.studentProgress[sid] || {},
      analytics: store.studentAnalytics[sid] || null,
    });
  });

  app.put('/api/progress/:studentId', async (req, res) => {
    const sid = sanitizeStudentId(req.params.studentId || '');
    if (!sid || sid.length < 3) {
      res.status(400).json({ error: 'Student ID must be at least 3 alphanumeric characters.' });
      return;
    }
    const body = req.body as { progress?: unknown; analytics?: unknown };
    if (!body.progress || typeof body.progress !== 'object' || Array.isArray(body.progress)) {
      res.status(400).json({ error: 'Invalid progress payload.' });
      return;
    }

    const incoming = body.progress as Record<string, unknown>;
    const sanitized: StudentProgressMap = {};
    for (const [topicId, rec] of Object.entries(incoming)) {
      if (!rec || typeof rec !== 'object') continue;
      const r = rec as Record<string, unknown>;
      const usedQuestionIds = Array.isArray(r.usedQuestionIds)
        ? r.usedQuestionIds.filter((id): id is string => typeof id === 'string').slice(0, 2000)
        : [];
      const cyclesCompleted =
        typeof r.cyclesCompleted === 'number' && Number.isFinite(r.cyclesCompleted)
          ? Math.max(0, Math.floor(r.cyclesCompleted))
          : 0;
      sanitized[topicId] = {
        usedQuestionIds,
        cyclesCompleted,
        lastScore: typeof r.lastScore === 'number' ? r.lastScore : undefined,
        lastTotal: typeof r.lastTotal === 'number' ? r.lastTotal : undefined,
        lastPlayedAt: typeof r.lastPlayedAt === 'string' ? r.lastPlayedAt : undefined,
      };
    }

    store.studentProgress[sid] = sanitized;

    if (body.analytics && typeof body.analytics === 'object' && !Array.isArray(body.analytics)) {
      const a = body.analytics as Partial<StudentAnalytics>;
      store.studentAnalytics[sid] = {
        totalQuizzesPlayed: Math.max(0, Number(a.totalQuizzesPlayed) || 0),
        totalCorrect: Math.max(0, Number(a.totalCorrect) || 0),
        totalIncorrect: Math.max(0, Number(a.totalIncorrect) || 0),
        highestScore: Math.max(0, Number(a.highestScore) || 0),
        highestPct: Math.max(0, Math.min(100, Number(a.highestPct) || 0)),
        categoryStats:
          a.categoryStats && typeof a.categoryStats === 'object' ? a.categoryStats : {},
        recentHistory: Array.isArray(a.recentHistory) ? a.recentHistory.slice(0, 25) : [],
      };
    }

    await persistStore();
    res.json({
      studentId: sid,
      progress: sanitized,
      analytics: store.studentAnalytics[sid] || null,
    });
  });

  // ======================== ADMIN AUTH & MODERATION ========================

  app.get('/api/admin/status', (_req, res) => {
    const envSet = getEnvPasscode().length > 0;
    res.json({
      configured: isAdminConfigured(),
      mode: envSet ? 'env' : store.adminCredential ? 'claimed' : 'unclaimed',
    });
  });

  app.post('/api/admin/claim', async (req, res) => {
    if (getEnvPasscode().length > 0) {
      res.status(403).json({
        error: 'Admin passcode is configured via server environment secrets. Claiming is disabled.',
      });
      return;
    }
    if (store.adminCredential !== null) {
      res.status(409).json({ error: 'Admin password has already been claimed. Please sign in.' });
      return;
    }
    const body = req.body as { password?: unknown };
    const password = typeof body.password === 'string' ? body.password.trim() : '';
    if (password.length < 6 || password.length > 64) {
      res.status(400).json({ error: 'Admin password must be between 6 and 64 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt).toString('hex');
    store.adminCredential = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    await persistStore();
    const token = signAdminToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!isAdminConfigured()) {
      res.status(400).json({ error: 'Admin password has not been configured yet.' });
      return;
    }
    const body = req.body as { password?: unknown };
    const password = typeof body.password === 'string' ? body.password.trim() : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPasscode = getEnvPasscode();
    let valid = false;
    if (envPasscode.length > 0) {
      valid = verifyPasswordAgainstEnv(password, envPasscode);
    } else if (store.adminCredential) {
      valid = verifyPasswordAgainstClaim(password, store.adminCredential);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    const token = signAdminToken();
    res.json({ token });
  });

  // Admin dashboard overview: stats, categories, pending, community, topic stats
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const pending = store.submissions.filter((s) => s.status === 'pending');
    const history = store.submissions.filter((s) => s.status !== 'pending').slice(0, 100);
    const topics = getAllTopics();
    const topicMap = new Map(topics.map((t) => [t.id, t]));
    const categories = getAllCategories();

    let totalQuestions = 0;
    let totalEasy = 0;
    let totalMedium = 0;
    let totalHard = 0;

    const byCategory: Record<string, { title: string; topics: number; questions: number }> = {};
    for (const c of categories) {
      byCategory[c.id] = { title: c.title, topics: 0, questions: 0 };
    }

    const topicStats = topics.map((t) => {
      const qs = getActiveQuestionsForTopic(t.id);
      const easyCount = qs.filter((q) => q.difficulty === 'easy').length;
      const mediumCount = qs.filter((q) => q.difficulty === 'medium').length;
      const hardCount = qs.filter((q) => q.difficulty === 'hard').length;

      totalQuestions += qs.length;
      totalEasy += easyCount;
      totalMedium += mediumCount;
      totalHard += hardCount;

      if (!byCategory[t.category]) {
        byCategory[t.category] = { title: t.category, topics: 0, questions: 0 };
      }
      byCategory[t.category].topics += 1;
      byCategory[t.category].questions += qs.length;

      return {
        id: t.id,
        category: t.category,
        group: t.group,
        title: t.title,
        subtitle: t.subtitle,
        targetCount: t.targetCount,
        activeCount: qs.length,
        easyCount,
        mediumCount,
        hardCount,
        isCustom: Boolean(t.isCustom),
      };
    });

    res.json({
      pending,
      history,
      categories,
      communityQuestions: store.communityQuestions.map((q) => {
        const applied = applyQuestionOverride(q);
        return {
          ...applied,
          topicTitle: topicMap.get(q.topicId)?.title || q.topicId,
          topicSubtitle: topicMap.get(q.topicId)?.subtitle || '',
        };
      }),
      topicStats,
      globalStats: {
        totalTopics: topics.length,
        totalQuestions,
        totalEasy,
        totalMedium,
        totalHard,
        pendingCount: pending.length,
        communityCount: store.communityQuestions.length,
        byCategory,
      },
    });
  });

  // Admin: Add new category
  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    const body = req.body as { title?: unknown; description?: unknown; accentColor?: unknown };
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description =
      typeof body.description === 'string' && body.description.trim().length > 0
        ? body.description.trim().slice(0, 140)
        : `Custom arena covering ${title}.`;

    if (title.length < 2 || title.length > 40) {
      res.status(400).json({ error: 'Category name must be between 2 and 40 characters.' });
      return;
    }

    const slug = sanitizeSlug(title);
    if (!slug) {
      res.status(400).json({ error: 'Category name must contain letters or numbers.' });
      return;
    }

    const existing = getAllCategories().find(
      (c) => c.id === slug || c.title.toLowerCase() === title.toLowerCase()
    );
    if (existing) {
      res.status(409).json({ error: `Category "${existing.title}" already exists.` });
      return;
    }

    const newCat: CategoryDefinition = {
      id: slug,
      title,
      description,
      accentColor: typeof body.accentColor === 'string' ? body.accentColor : 'amber',
      isCustom: true,
    };

    store.customCategories.push(newCat);
    await persistStore();
    res.status(201).json({ category: newCat });
  });

  // Admin: Delete custom category
  app.delete('/api/admin/categories/:categoryId', requireAdmin, async (req, res) => {
    const catId = decodeURIComponent(req.params.categoryId || '').trim();
    const idx = store.customCategories.findIndex((c) => c.id === catId);
    if (idx === -1) {
      res.status(404).json({ error: 'Custom category not found (built-in categories cannot be removed).' });
      return;
    }
    store.customCategories.splice(idx, 1);
    const removedTopics = new Set(
      store.customTopics.filter((t) => t.category === catId).map((t) => t.id)
    );
    store.customTopics = store.customTopics.filter((t) => t.category !== catId);
    store.communityQuestions = store.communityQuestions.filter((q) => !removedTopics.has(q.topicId));
    store.submissions = store.submissions.filter((s) => s.category !== catId);
    await persistStore();
    res.json({ deletedCategoryId: catId });
  });

  // Admin: Add new topic to ANY category (including new Movie language/genre, Games, GK, Sports, Custom)
  app.post('/api/admin/topics', requireAdmin, async (req, res) => {
    const body = req.body as {
      category?: unknown;
      title?: unknown;
      subtitle?: unknown;
      group?: unknown;
      targetCount?: unknown;
    };
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!getAllCategories().some((c) => c.id === category)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 2 || title.length > 50) {
      res.status(400).json({ error: 'Topic title must be between 2 and 50 characters.' });
      return;
    }
    const subtitle =
      typeof body.subtitle === 'string' && body.subtitle.trim().length > 0
        ? body.subtitle.trim().slice(0, 120)
        : 'Curated knowledge arena';

    const slug = sanitizeSlug(title);
    if (!slug) {
      res.status(400).json({ error: 'Topic title must include letters or numbers.' });
      return;
    }

    const topicId = `${category}:custom:${slug}`;
    const existing = getAllTopics().find(
      (t) => t.id === topicId || (t.category === category && t.title.toLowerCase() === title.toLowerCase())
    );
    if (existing) {
      res.status(409).json({ error: `Topic "${existing.title}" already exists in this category.` });
      return;
    }

    const allowedGroups = ['language', 'genre', 'physical', 'online', 'esports', 'board', 'core', 'custom'];
    const group =
      typeof body.group === 'string' && allowedGroups.includes(body.group)
        ? (body.group as TopicDefinition['group'])
        : category === 'movies'
          ? 'language'
          : 'custom';

    const targetCount =
      typeof body.targetCount === 'number' && body.targetCount >= 10 && body.targetCount <= 500
        ? Math.floor(body.targetCount)
        : 50;

    const newTopic: TopicDefinition = {
      id: topicId,
      category,
      group,
      title,
      subtitle,
      targetCount,
      isCustom: true,
    };

    store.customTopics.push(newTopic);
    await persistStore();
    res.status(201).json({ topic: newTopic });
  });

  // Admin: Edit any topic (built-in or custom)
  app.put('/api/admin/topics/:topicId', requireAdmin, async (req, res) => {
    const topicId = decodeURIComponent(req.params.topicId || '').trim();
    const existing = getAllTopics().find((t) => t.id === topicId);
    if (!existing) {
      res.status(404).json({ error: 'Topic not found.' });
      return;
    }

    const body = req.body as {
      title?: unknown;
      subtitle?: unknown;
      targetCount?: unknown;
      group?: unknown;
    };

    const nextOverride: TopicOverride = { ...(store.topicOverrides[topicId] || {}) };
    if (typeof body.title === 'string' && body.title.trim().length >= 2) {
      nextOverride.title = body.title.trim().slice(0, 60);
    }
    if (typeof body.subtitle === 'string' && body.subtitle.trim().length >= 2) {
      nextOverride.subtitle = body.subtitle.trim().slice(0, 120);
    }
    if (typeof body.targetCount === 'number' && body.targetCount >= 5 && body.targetCount <= 500) {
      nextOverride.targetCount = Math.floor(body.targetCount);
    }
    const allowedGroups = ['language', 'genre', 'physical', 'online', 'esports', 'board', 'core', 'custom'];
    if (typeof body.group === 'string' && allowedGroups.includes(body.group)) {
      nextOverride.group = body.group as TopicDefinition['group'];
    }

    const customIdx = store.customTopics.findIndex((t) => t.id === topicId);
    if (customIdx !== -1) {
      store.customTopics[customIdx] = { ...store.customTopics[customIdx], ...nextOverride };
    } else {
      store.topicOverrides[topicId] = nextOverride;
    }

    await persistStore();
    const updated = getAllTopics().find((t) => t.id === topicId)!;
    res.json({ topic: updated });
  });

  // Admin: Delete any topic (custom or built-in)
  app.delete('/api/admin/topics/:topicId', requireAdmin, async (req, res) => {
    const topicId = decodeURIComponent(req.params.topicId || '').trim();
    const customIdx = store.customTopics.findIndex((t) => t.id === topicId);
    if (customIdx !== -1) {
      store.customTopics.splice(customIdx, 1);
    } else if (BUILTIN_TOPICS.some((t) => t.id === topicId)) {
      if (!store.deletedTopicIds.includes(topicId)) {
        store.deletedTopicIds.push(topicId);
      }
    } else {
      res.status(404).json({ error: 'Topic not found.' });
      return;
    }

    store.communityQuestions = store.communityQuestions.filter((q) => q.topicId !== topicId);
    store.submissions = store.submissions.filter((s) => s.topicId !== topicId);
    await persistStore();
    res.json({ deletedTopicId: topicId });
  });

  // Admin: Inspect all active questions in a topic
  app.get('/api/admin/topics/:topicId/questions', requireAdmin, (req, res) => {
    const topicId = decodeURIComponent(req.params.topicId || '').trim();
    const topic = getAllTopics().find((t) => t.id === topicId);
    if (!topic) {
      res.status(404).json({ error: 'Topic not found.' });
      return;
    }
    res.json({
      topic,
      questions: getActiveQuestionsForTopic(topicId),
    });
  });

  // Admin: Directly add a published question to any topic
  app.post('/api/admin/questions', requireAdmin, async (req, res) => {
    const body = req.body as {
      topicId?: unknown;
      question?: unknown;
      options?: unknown;
      correctIndex?: unknown;
      difficulty?: unknown;
      explanation?: unknown;
      dateTag?: unknown;
    };
    const topicId = typeof body.topicId === 'string' ? body.topicId.trim() : '';
    const topic = getAllTopics().find((t) => t.id === topicId);
    if (!topic) {
      res.status(404).json({ error: 'Target topic not found.' });
      return;
    }

    const qText = typeof body.question === 'string' ? body.question.trim() : '';
    const opts = Array.isArray(body.options) ? body.options : [];
    const correctIndex = Number(body.correctIndex);

    const err = validateQuestionInput(qText, opts, correctIndex);
    if (err) {
      res.status(400).json({ error: err });
      return;
    }

    const norm = normalizeQuestionText(qText);
    if (getActiveQuestionsForTopic(topicId).some((q) => normalizeQuestionText(q.question) === norm)) {
      res.status(409).json({ error: 'An identical question already exists in this topic.' });
      return;
    }

    const cleanOptions = opts.map((o) => String(o).trim()) as [string, string, string, string];
    const explanation =
      typeof body.explanation === 'string' && body.explanation.trim().length > 0
        ? body.explanation.trim().slice(0, 300)
        : `The correct answer is "${cleanOptions[correctIndex]}".`;

    const newQ: QuizQuestion = {
      id: `community:${crypto.randomUUID()}`,
      topicId,
      question: qText,
      options: cleanOptions,
      correctIndex: correctIndex as 0 | 1 | 2 | 3,
      difficulty: parseDifficulty(body.difficulty),
      explanation,
      dateTag:
        typeof body.dateTag === 'string' && body.dateTag.trim()
          ? body.dateTag.trim().slice(0, 24)
          : undefined,
      source: 'community',
      createdAt: new Date().toISOString(),
    };

    store.communityQuestions.unshift(newQ);
    await persistStore();
    res.status(201).json({ question: newQ });
  });

  // Admin: Edit any question (built-in or community) — question, options, correctIndex, difficulty, explanation, dateTag
  app.put('/api/admin/questions/:id', requireAdmin, async (req, res) => {
    const qId = decodeURIComponent(req.params.id || '').trim();
    if (!qId) {
      res.status(400).json({ error: 'Question ID required.' });
      return;
    }

    const body = req.body as {
      question?: unknown;
      options?: unknown;
      correctIndex?: unknown;
      difficulty?: unknown;
      explanation?: unknown;
      dateTag?: unknown;
    };

    let targetQ: QuizQuestion | undefined;
    if (qId.startsWith('builtin:')) {
      const parts = qId.split(':');
      const topicId = parts.slice(1, -1).join(':');
      targetQ = (BUILTIN_QUESTIONS_BY_TOPIC[topicId] || []).find((q) => q.id === qId);
      if (targetQ) targetQ = applyQuestionOverride(targetQ);
    } else {
      targetQ = store.communityQuestions.find((q) => q.id === qId);
      if (targetQ) targetQ = applyQuestionOverride(targetQ);
    }

    if (!targetQ) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }

    const nextQuestion = typeof body.question === 'string' ? body.question.trim() : targetQ.question;
    const nextOptions = Array.isArray(body.options)
      ? body.options.map((o) => String(o).trim())
      : targetQ.options;
    const nextCorrect =
      body.correctIndex !== undefined ? Number(body.correctIndex) : targetQ.correctIndex;

    const validationError = validateQuestionInput(nextQuestion, nextOptions, nextCorrect);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const nextDifficulty =
      body.difficulty !== undefined ? parseDifficulty(body.difficulty) : targetQ.difficulty;
    const nextExplanation =
      typeof body.explanation === 'string' && body.explanation.trim().length > 0
        ? body.explanation.trim().slice(0, 300)
        : targetQ.explanation;
    const nextDateTag =
      body.dateTag !== undefined
        ? typeof body.dateTag === 'string' && body.dateTag.trim()
          ? body.dateTag.trim().slice(0, 24)
          : undefined
        : targetQ.dateTag;

    const updatedFields: QuestionOverride = {
      question: nextQuestion,
      options: nextOptions as [string, string, string, string],
      correctIndex: nextCorrect as 0 | 1 | 2 | 3,
      difficulty: nextDifficulty,
      explanation: nextExplanation,
      dateTag: nextDateTag,
    };

    if (qId.startsWith('builtin:')) {
      store.questionOverrides[qId] = updatedFields;
    } else {
      const idx = store.communityQuestions.findIndex((q) => q.id === qId);
      store.communityQuestions[idx] = {
        ...store.communityQuestions[idx],
        ...updatedFields,
        updatedAt: new Date().toISOString(),
      };
    }

    await persistStore();
    res.json({ question: { ...targetQ, ...updatedFields } });
  });

  // Admin: Approve pending submission (with optional difficulty/explanation tweaks)
  app.post('/api/admin/submissions/:id/approve', requireAdmin, async (req, res) => {
    const subId = req.params.id;
    const sub = store.submissions.find((s) => s.id === subId);
    if (!sub) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    if (sub.status !== 'pending') {
      res.status(400).json({ error: `Submission has already been ${sub.status}.` });
      return;
    }

    const body = (req.body || {}) as { difficulty?: unknown; explanation?: unknown };
    const normalized = normalizeQuestionText(sub.question);
    const existingActive = getActiveQuestionsForTopic(sub.topicId);
    if (existingActive.some((q) => normalizeQuestionText(q.question) === normalized)) {
      res.status(409).json({
        error: 'A duplicate of this question already exists in the approved bank.',
      });
      return;
    }

    const difficulty = body.difficulty ? parseDifficulty(body.difficulty) : parseDifficulty(sub.difficulty);
    const explanation =
      typeof body.explanation === 'string' && body.explanation.trim().length > 0
        ? body.explanation.trim().slice(0, 300)
        : sub.explanation || `The correct answer is "${sub.options[sub.correctIndex]}".`;

    const approvedQuestion: QuizQuestion = {
      id: `community:${crypto.randomUUID()}`,
      topicId: sub.topicId,
      question: sub.question,
      options: sub.options,
      correctIndex: sub.correctIndex,
      difficulty,
      explanation,
      source: 'community',
      createdAt: new Date().toISOString(),
    };

    sub.status = 'approved';
    store.communityQuestions.unshift(approvedQuestion);
    await persistStore();

    res.json({ submission: sub, question: approvedQuestion });
  });

  // Admin: Reject pending submission
  app.post('/api/admin/submissions/:id/reject', requireAdmin, async (req, res) => {
    const subId = req.params.id;
    const sub = store.submissions.find((s) => s.id === subId);
    if (!sub) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    if (sub.status !== 'pending') {
      res.status(400).json({ error: `Submission has already been ${sub.status}.` });
      return;
    }
    sub.status = 'rejected';
    await persistStore();
    res.json({ submission: sub });
  });

  // Admin: Delete an approved question (built-in or community)
  app.delete('/api/admin/questions/:id', requireAdmin, async (req, res) => {
    const qId = decodeURIComponent(req.params.id || '').trim();
    if (!qId) {
      res.status(400).json({ error: 'Question ID required.' });
      return;
    }

    if (qId.startsWith('builtin:')) {
      const builtinMap = getBuiltinTopicMap();
      const parts = qId.split(':');
      const topicId = parts.slice(1, -1).join(':');
      if (!builtinMap[topicId]) {
        res.status(404).json({ error: 'Built-in question not found.' });
        return;
      }
      if (!store.deletedBuiltinIds.includes(qId)) {
        store.deletedBuiltinIds.push(qId);
        await persistStore();
      }
      res.json({ deleted: qId });
      return;
    }

    const idx = store.communityQuestions.findIndex((q) => q.id === qId);
    if (idx === -1) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    store.communityQuestions.splice(idx, 1);
    await persistStore();
    res.json({ deleted: qId });
  });

  // Vite middleware in development; static dist serving in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GNOSIS server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start GNOSIS server:', err);
  process.exit(1);
});
