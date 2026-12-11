/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookMarked, RefreshCw } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { CategoryExplorer } from './components/CategoryExplorer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { IntroScreen } from './components/IntroScreen.tsx';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { QuizPlayer } from './components/QuizPlayer.tsx';
import { SetupGuideView } from './components/SetupGuideView.tsx';
import { StudentSyncModal } from './components/StudentSyncModal.tsx';
import { SubmitQuestionView } from './components/SubmitQuestionView.tsx';
import { BUILTIN_CATEGORIES, BUILTIN_TOPICS } from './data/taxonomy.ts';
import {
  createCustomGameTopic,
  fetchCatalog,
  fetchStudentProgress,
  saveStudentProgress,
} from './services/api.ts';
import type {
  CategoryDefinition,
  CommunityStats,
  DifficultyFilter,
  MainCategoryId,
  StudentAnalytics,
  StudentProgressMap,
  SubjectTrackId,
  TopicDefinition,
} from './types/quiz.ts';
import { EMPTY_ANALYTICS, recordRoundAnalytics } from './utils/quizEngine.ts';

const STUDENT_ID_KEY = 'gnosis_student_id';
const LEGACY_STUDENT_ID_KEY = 'quizmaster_student_id';
const PROGRESS_STORAGE_KEY = 'gnosis_progress_v1';
const LEGACY_PROGRESS_STORAGE_KEY = 'quizmaster_progress_v1';
const ANALYTICS_STORAGE_KEY = 'gnosis_analytics_v1';

function loadInitialStudentId(): string {
  try {
    return (
      localStorage.getItem(STUDENT_ID_KEY) || localStorage.getItem(LEGACY_STUDENT_ID_KEY) || ''
    );
  } catch {
    return '';
  }
}

function loadLocalProgress(): StudentProgressMap {
  try {
    const raw =
      localStorage.getItem(PROGRESS_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as StudentProgressMap;
    }
  } catch {
    // Ignore corrupted storage
  }
  return {};
}

function saveLocalProgress(progress: StudentProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalAnalytics(): StudentAnalytics {
  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return EMPTY_ANALYTICS;
    const parsed = JSON.parse(raw) as Partial<StudentAnalytics>;
    return {
      totalQuizzesPlayed: Number(parsed.totalQuizzesPlayed) || 0,
      totalCorrect: Number(parsed.totalCorrect) || 0,
      totalIncorrect: Number(parsed.totalIncorrect) || 0,
      highestScore: Number(parsed.highestScore) || 0,
      highestPct: Number(parsed.highestPct) || 0,
      categoryStats: parsed.categoryStats && typeof parsed.categoryStats === 'object'
        ? parsed.categoryStats
        : {},
      recentHistory: Array.isArray(parsed.recentHistory) ? parsed.recentHistory : [],
    };
  } catch {
    return EMPTY_ANALYTICS;
  }
}

function saveLocalAnalytics(analytics: StudentAnalytics): void {
  try {
    localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(analytics));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeProgressMaps(
  localMap: StudentProgressMap,
  remoteMap: StudentProgressMap
): StudentProgressMap {
  const merged: StudentProgressMap = { ...localMap };
  for (const [topicId, remoteRec] of Object.entries(remoteMap)) {
    const localRec = merged[topicId];
    if (!localRec) {
      merged[topicId] = remoteRec;
      continue;
    }
    const unionIds = Array.from(
      new Set([...(localRec.usedQuestionIds || []), ...(remoteRec.usedQuestionIds || [])])
    );
    const useRemoteLatest = (remoteRec.lastPlayedAt || '') > (localRec.lastPlayedAt || '');

    merged[topicId] = {
      usedQuestionIds: unionIds,
      cyclesCompleted: Math.max(localRec.cyclesCompleted || 0, remoteRec.cyclesCompleted || 0),
      lastScore: useRemoteLatest ? remoteRec.lastScore : localRec.lastScore,
      lastTotal: useRemoteLatest ? remoteRec.lastTotal : localRec.lastTotal,
      lastPlayedAt: useRemoteLatest ? remoteRec.lastPlayedAt : localRec.lastPlayedAt,
    };
  }
  return merged;
}

export default function App() {
  // Always display the uploaded GNOSIS intro video first; never auto-skip
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedCategory, setSelectedCategory] = useState<MainCategoryId>('games');
  const [initialSubjectTrack, setInitialSubjectTrack] = useState<SubjectTrackId>('school');
  const [activeTopic, setActiveTopic] = useState<TopicDefinition | null>(null);
  const [preferredDifficulty, setPreferredDifficulty] = useState<DifficultyFilter>('all');
  const [submitInitialTopic, setSubmitInitialTopic] = useState<TopicDefinition | null>(null);

  const [customCategories, setCustomCategories] = useState<CategoryDefinition[]>([]);
  const [customTopics, setCustomTopics] = useState<TopicDefinition[]>([]);
  const [topicOverrides, setTopicOverrides] = useState<
    Record<string, Partial<Pick<TopicDefinition, 'title' | 'subtitle' | 'targetCount' | 'group'>>>
  >({});
  const [deletedTopicIds, setDeletedTopicIds] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [difficultyCounts, setDifficultyCounts] = useState<
    Record<string, { easy: number; medium: number; hard: number }>
  >({});
  const [communityStats, setCommunityStats] = useState<CommunityStats>({
    totalPlayers: 0,
    leaderboard: [],
  });
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string>('');

  const [studentId, setStudentId] = useState<string>(loadInitialStudentId);
  const [progress, setProgress] = useState<StudentProgressMap>(() => loadLocalProgress());
  const [analytics, setAnalytics] = useState<StudentAnalytics>(() => loadLocalAnalytics());
  const [studentModalOpen, setStudentModalOpen] = useState<boolean>(false);

  // Admin token is held exclusively in React memory (never persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string>('');

  const allCategories = useMemo<CategoryDefinition[]>(() => {
    return [...BUILTIN_CATEGORIES, ...customCategories];
  }, [customCategories]);

  const allTopics = useMemo<TopicDefinition[]>(() => {
    const deletedSet = new Set(deletedTopicIds);
    return [...BUILTIN_TOPICS, ...customTopics]
      .filter((t) => !deletedSet.has(t.id))
      .map((t) => {
        const ov = topicOverrides[t.id];
        return ov ? { ...t, ...ov } : t;
      });
  }, [customTopics, deletedTopicIds, topicOverrides]);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError('');
    try {
      const data = await fetchCatalog();
      setCustomCategories(data.customCategories || []);
      setCustomTopics(data.customTopics || []);
      setTopicOverrides(data.topicOverrides || {});
      setDeletedTopicIds(data.deletedTopicIds || []);
      setCounts(data.counts || {});
      setDifficultyCounts(data.difficultyCounts || {});
      if (data.communityStats) {
        setCommunityStats(data.communityStats);
      }
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to connect to GNOSIS server.');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // If a student ID was saved on this device, pull & merge cloud progress on startup
  useEffect(() => {
    if (!studentId) return;
    let active = true;
    fetchStudentProgress(studentId)
      .then((res) => {
        if (!active) return;
        setProgress((prev) => {
          const merged = mergeProgressMaps(prev, res.progress || {});
          saveLocalProgress(merged);
          return merged;
        });
        if (res.analytics && res.analytics.totalQuizzesPlayed > analytics.totalQuizzesPlayed) {
          setAnalytics(res.analytics);
          saveLocalAnalytics(res.analytics);
        }
      })
      .catch(() => {
        // Keep device-local progress if offline
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const navigateTo = (nextRoute: AppRoute) => {
    if (nextRoute !== 'submit') {
      setSubmitInitialTopic(null);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: MainCategoryId, subjectTrack?: SubjectTrackId) => {
    setSelectedCategory(cat);
    if (subjectTrack) {
      setInitialSubjectTrack(subjectTrack);
    }
    navigateTo('categories');
  };

  const handleStartQuiz = (topic: TopicDefinition, chosenDifficulty?: DifficultyFilter) => {
    if (chosenDifficulty) {
      setPreferredDifficulty(chosenDifficulty);
    }
    setActiveTopic(topic);
    navigateTo('quiz');
  };

  const handleContributeToTopic = (topic: TopicDefinition) => {
    setSubmitInitialTopic(topic);
    setRoute('submit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCustomTopic = async (title: string, subtitle?: string) => {
    const res = await createCustomGameTopic(title, subtitle);
    setCustomTopics((prev) => [...prev, res.topic]);
    setCounts((prev) => ({ ...prev, [res.topic.id]: 0 }));
  };

  const handleSaveProgress = (nextProgress: StudentProgressMap) => {
    setProgress(nextProgress);
    saveLocalProgress(nextProgress);
    if (studentId) {
      saveStudentProgress(studentId, nextProgress, analytics).catch(() => {
        // Local progress remains intact even if a background sync fails
      });
    }
  };

  const handleRecordRoundStats = (entry: {
    topicId: string;
    topicTitle: string;
    category: string;
    difficulty: DifficultyFilter;
    score: number;
    total: number;
  }) => {
    const nextAnalytics = recordRoundAnalytics(analytics, entry);
    setAnalytics(nextAnalytics);
    saveLocalAnalytics(nextAnalytics);
    if (studentId) {
      saveStudentProgress(studentId, progress, nextAnalytics).catch(() => {
        // Ignore offline error
      });
    }
  };

  const handleSyncStudentId = async (cleanedId: string) => {
    if (!cleanedId) {
      setStudentId('');
      try {
        localStorage.removeItem(STUDENT_ID_KEY);
        localStorage.removeItem(LEGACY_STUDENT_ID_KEY);
      } catch {
        // Ignore
      }
      return;
    }

    const remote = await fetchStudentProgress(cleanedId);
    const merged = mergeProgressMaps(progress, remote.progress || {});
    const bestAnalytics =
      remote.analytics && remote.analytics.totalQuizzesPlayed > analytics.totalQuizzesPlayed
        ? remote.analytics
        : analytics;

    await saveStudentProgress(cleanedId, merged, bestAnalytics);

    setProgress(merged);
    saveLocalProgress(merged);
    setAnalytics(bestAnalytics);
    saveLocalAnalytics(bestAnalytics);
    setStudentId(cleanedId);
    loadCatalog();
    try {
      localStorage.setItem(STUDENT_ID_KEY, cleanedId);
    } catch {
      // Ignore
    }
  };

  // Next topic in the same category for "Next Quiz" button in QuizPlayer
  const nextTopicForActive = useMemo(() => {
    if (!activeTopic) return null;
    const sameCat = allTopics.filter(
      (t) => t.category === activeTopic.category && (counts[t.id] || 0) > 0
    );
    const idx = sameCat.findIndex((t) => t.id === activeTopic.id);
    if (idx === -1 || sameCat.length <= 1) return null;
    return sameCat[(idx + 1) % sameCat.length];
  }, [activeTopic, allTopics, counts]);

  if (showIntro) {
    return <IntroScreen onEnter={() => setShowIntro(false)} />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#050a18] text-white animate-home-reveal">
      <Navbar
        currentRoute={route}
        onNavigate={navigateTo}
        studentId={studentId}
        onOpenStudentModal={() => setStudentModalOpen(true)}
      />

      <main className="flex-1 w-full pb-20 md:pb-10">
        {catalogError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
            <div
              role="alert"
              className="bg-rose-950/70 border border-rose-400/40 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-rose-100"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                <span>{catalogError}</span>
              </div>
              <button
                type="button"
                onClick={loadCatalog}
                className="min-h-[36px] px-3 py-1.5 bg-[#0b132b] border border-rose-400/40 rounded-lg text-xs font-semibold text-rose-100 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        )}

        {loadingCatalog && Object.keys(counts).length === 0 ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
            <div className="w-10 h-10 border-3 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="font-display text-base font-semibold tracking-wider text-amber-300">
              GNOSIS — THE ULTIMATE KNOWLEDGE ARENA
            </p>
            <p className="text-sm text-slate-300">Loading knowledge arenas &amp; question banks...</p>
          </div>
        ) : (
          <>
            {route === 'home' && (
              <HomeView
                categories={allCategories}
                allTopics={allTopics}
                counts={counts}
                difficultyCounts={difficultyCounts}
                communityStats={communityStats}
                studentId={studentId}
                preferredDifficulty={preferredDifficulty}
                progress={progress}
                analytics={analytics}
                onSelectDifficulty={setPreferredDifficulty}
                onSelectCategory={handleSelectCategory}
                onQuickStartTopic={(topic, diff) => handleStartQuiz(topic, diff || preferredDifficulty)}
                onOpenStudentModal={() => setStudentModalOpen(true)}
                onGoSubmit={() => {
                  setSubmitInitialTopic(null);
                  navigateTo('submit');
                }}
              />
            )}

            {route === 'categories' && (
              <CategoryExplorer
                categories={allCategories}
                selectedCategory={selectedCategory}
                initialSubjectTrack={initialSubjectTrack}
                onSelectCategory={setSelectedCategory}
                allTopics={allTopics}
                counts={counts}
                difficultyCounts={difficultyCounts}
                progress={progress}
                onStartQuiz={(topic) => handleStartQuiz(topic, preferredDifficulty)}
                onAddCustomTopic={handleAddCustomTopic}
                onContributeToTopic={handleContributeToTopic}
                onBackHome={() => navigateTo('home')}
              />
            )}

            {route === 'quiz' && activeTopic && (
              <QuizPlayer
                topic={activeTopic}
                nextTopic={nextTopicForActive}
                initialDifficulty={preferredDifficulty}
                progress={progress}
                onSaveProgress={handleSaveProgress}
                onRecordRoundStats={handleRecordRoundStats}
                onNextQuiz={(nextT) => handleStartQuiz(nextT, preferredDifficulty)}
                onBack={() => navigateTo('categories')}
              />
            )}

            {route === 'submit' && (
              <SubmitQuestionView
                categories={allCategories}
                allTopics={allTopics}
                initialTopic={submitInitialTopic}
                onBack={() => navigateTo('home')}
              />
            )}

            {route === 'admin' && (
              <AdminDashboard
                adminToken={adminToken}
                onSetAdminToken={setAdminToken}
                onCatalogChanged={loadCatalog}
                onBack={() => navigateTo('home')}
              />
            )}

            {route === 'guide' && <SetupGuideView onBack={() => navigateTo('home')} />}
          </>
        )}
      </main>

      <footer className="w-full bg-[#070d1f] border-t border-amber-400/20 mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display font-bold tracking-wider text-amber-300">
              GNOSIS – THE ULTIMATE KNOWLEDGE ARENA
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-300 font-semibold">KNOW • THINK • WIN</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">A universe of knowledge, games and entertainment.</span>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('guide')}
            className="inline-flex items-center gap-1.5 font-semibold text-amber-300 hover:text-amber-200 min-h-[36px] self-start sm:self-auto cursor-pointer"
          >
            <BookMarked className="w-4 h-4" aria-hidden="true" />
            <span>Platform &amp; Mobile Guide</span>
          </button>
        </div>
      </footer>

      <StudentSyncModal
        isOpen={studentModalOpen}
        currentStudentId={studentId}
        analytics={analytics}
        progress={progress}
        onSyncStudentId={handleSyncStudentId}
        onClose={() => setStudentModalOpen(false)}
      />
    </div>
  );
}
