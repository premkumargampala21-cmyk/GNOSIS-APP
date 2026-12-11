import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Cpu,
  Database,
  Film,
  Flame,
  Gamepad2,
  Gauge,
  Globe2,
  GraduationCap,
  Layers,
  Medal,
  Play,
  PlusCircle,
  School,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  CategoryDefinition,
  CommunityStats,
  DifficultyFilter,
  MainCategoryId,
  StudentAnalytics,
  StudentProgressMap,
  SubjectTrackId,
  TopicDefinition,
} from '../types/quiz.ts';
import { computeAchievements } from '../utils/quizEngine.ts';

interface HomeViewProps {
  categories: CategoryDefinition[];
  allTopics: TopicDefinition[];
  counts: Record<string, number>;
  difficultyCounts: Record<string, { easy: number; medium: number; hard: number }>;
  communityStats: CommunityStats;
  studentId: string;
  preferredDifficulty: DifficultyFilter;
  progress: StudentProgressMap;
  analytics: StudentAnalytics;
  onSelectDifficulty: (difficulty: DifficultyFilter) => void;
  onSelectCategory: (category: MainCategoryId, subjectTrack?: SubjectTrackId) => void;
  onQuickStartTopic: (topic: TopicDefinition, difficulty?: DifficultyFilter) => void;
  onOpenStudentModal: () => void;
  onGoSubmit: () => void;
}

interface HomeCardDescriptor {
  key: string;
  categoryId: MainCategoryId;
  subjectTrack?: SubjectTrackId;
  title: string;
  description: string;
  image?: string;
  topicCount: number;
  questionSum: number;
  icon: typeof Film;
  accentBorder: string;
  iconClass: string;
}

function RevealSection({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      } ${className}`}
    >
      {children}
    </section>
  );
}

const POPULAR_TOPIC_IDS = [
  'games:free-fire',
  'games:cricket',
  'games:football',
  'movies:telugu',
  'gk:space-astronomy',
  'gk:ai-robotics',
];

const HOME_AMBIENT_PARTICLES = [
  { top: '8%', left: '12%', size: 'w-1.5 h-1.5', color: 'bg-amber-300/45', delay: '0s', duration: '4.8s' },
  { top: '18%', left: '84%', size: 'w-1 h-1', color: 'bg-sky-300/50', delay: '1.1s', duration: '5.5s' },
  { top: '42%', left: '6%', size: 'w-1 h-1', color: 'bg-amber-200/35', delay: '2.2s', duration: '6.2s' },
  { top: '58%', left: '92%', size: 'w-1.5 h-1.5', color: 'bg-sky-300/40', delay: '0.6s', duration: '5.1s' },
  { top: '78%', left: '18%', size: 'w-1 h-1', color: 'bg-amber-300/40', delay: '1.7s', duration: '5.9s' },
  { top: '88%', left: '78%', size: 'w-1.5 h-1.5', color: 'bg-sky-200/35', delay: '2.9s', duration: '4.6s' },
] as const;

export function HomeView({
  categories,
  allTopics,
  counts,
  difficultyCounts,
  communityStats,
  studentId,
  preferredDifficulty,
  progress,
  analytics,
  onSelectDifficulty,
  onSelectCategory,
  onQuickStartTopic,
  onOpenStudentModal,
  onGoSubmit,
}: HomeViewProps) {
  const [showAllBadges, setShowAllBadges] = useState(false);

  const totalQuestions = useMemo(
    () => Object.values(counts).reduce((sum, n) => sum + n, 0),
    [counts]
  );

  const difficultyTotals = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    for (const d of Object.values(difficultyCounts)) {
      easy += d?.easy || 0;
      medium += d?.medium || 0;
      hard += d?.hard || 0;
    }
    return { easy, medium, hard, all: totalQuestions };
  }, [difficultyCounts, totalQuestions]);

  const achievements = useMemo(
    () => computeAchievements(analytics, progress),
    [analytics, progress]
  );
  const unlockedBadges = useMemo(
    () => achievements.filter((a) => a.unlocked),
    [achievements]
  );

  const realQuizPlayersCount = useMemo(() => {
    const synced = communityStats.totalPlayers;
    const localActive = analytics.totalQuizzesPlayed > 0 || Boolean(studentId) ? 1 : 0;
    if (studentId) return Math.max(synced, 1);
    return synced > 0 ? synced + (analytics.totalQuizzesPlayed > 0 ? 1 : 0) : localActive;
  }, [communityStats.totalPlayers, analytics.totalQuizzesPlayed, studentId]);

  const getTopicsStats = (predicate: (t: TopicDefinition) => boolean) => {
    const matched = allTopics.filter(predicate);
    return {
      topicCount: matched.length,
      questionSum: matched.reduce((sum, t) => sum + (counts[t.id] || 0), 0),
    };
  };

  const gamesStats = getTopicsStats((t) => t.category === 'games');
  const moviesStats = getTopicsStats((t) => t.category === 'movies');
  const gkStats = getTopicsStats((t) => t.category === 'general-knowledge');
  const sportsStats = getTopicsStats((t) => t.category === 'sports');
  const schoolStats = getTopicsStats(
    (t) => t.category === 'subject-knowledge' && t.track === 'school'
  );
  const interStats = getTopicsStats(
    (t) => t.category === 'subject-knowledge' && t.track === 'intermediate'
  );
  const btechStats = getTopicsStats(
    (t) => t.category === 'subject-knowledge' && t.track === 'btech'
  );

  const categoryCards: HomeCardDescriptor[] = [
    {
      key: 'games',
      categoryId: 'games',
      title: 'Games',
      description: 'Free Fire (only online game) + 50 Physical Games including Cricket, Chess, Football & Kabaddi.',
      image: '/src/assets/images/cat_games_sports_1796965180434.jpg',
      topicCount: gamesStats.topicCount,
      questionSum: gamesStats.questionSum,
      icon: Gamepad2,
      accentBorder: 'hover:border-emerald-400/55 hover:shadow-[0_14px_34px_-12px_rgba(52,211,153,0.28)]',
      iconClass: 'text-emerald-300',
    },
    {
      key: 'movies',
      categoryId: 'movies',
      title: 'Movies',
      description: '27 global cinema languages from Telugu to Korean plus 13 classic film genres.',
      image: '/src/assets/images/cat_movies_cinema_1796965178508.jpg',
      topicCount: moviesStats.topicCount,
      questionSum: moviesStats.questionSum,
      icon: Film,
      accentBorder: 'hover:border-amber-400/60 hover:shadow-[0_14px_34px_-12px_rgba(250,204,21,0.3)]',
      iconClass: 'text-amber-300',
    },
    {
      key: 'general-knowledge',
      categoryId: 'general-knowledge',
      title: 'General Knowledge',
      description: 'History, ISRO Space, AI & Robotics, Banking, Constitution, Currencies & 40 GK domains.',
      image: '/src/assets/images/cat_general_knowledge_1796965179417.jpg',
      topicCount: gkStats.topicCount,
      questionSum: gkStats.questionSum,
      icon: Globe2,
      accentBorder: 'hover:border-sky-400/60 hover:shadow-[0_14px_34px_-12px_rgba(56,189,248,0.3)]',
      iconClass: 'text-sky-300',
    },
    {
      key: 'sports',
      categoryId: 'sports',
      title: 'Sports',
      description: 'Olympics & Athletics, Badminton & Tennis, and Kabaddi & Basketball championships.',
      image: '/src/assets/images/cat_games_sports_1796965180434.jpg',
      topicCount: sportsStats.topicCount,
      questionSum: sportsStats.questionSum,
      icon: Trophy,
      accentBorder: 'hover:border-cyan-400/60 hover:shadow-[0_14px_34px_-12px_rgba(34,211,238,0.28)]',
      iconClass: 'text-cyan-300',
    },
    {
      key: 'subject-school',
      categoryId: 'subject-knowledge',
      subjectTrack: 'school',
      title: 'School Classes 1–10',
      description: 'Grade-accurate Mathematics, Science, English & Social Studies across Classes 1 to 10.',
      image: '/src/assets/images/cat_subjects_academics_1796965179544.jpg',
      topicCount: schoolStats.topicCount,
      questionSum: schoolStats.questionSum,
      icon: School,
      accentBorder: 'hover:border-blue-400/60 hover:shadow-[0_14px_34px_-12px_rgba(96,165,250,0.28)]',
      iconClass: 'text-blue-300',
    },
    {
      key: 'subject-intermediate',
      categoryId: 'subject-knowledge',
      subjectTrack: 'intermediate',
      title: 'Intermediate',
      description: '1st & 2nd Year Mathematics, Physics, Chemistry & Biology mastery tracks.',
      image: '/src/assets/images/cat_subjects_academics_1796965179544.jpg',
      topicCount: interStats.topicCount,
      questionSum: interStats.questionSum,
      icon: GraduationCap,
      accentBorder: 'hover:border-indigo-400/60 hover:shadow-[0_14px_34px_-12px_rgba(129,140,248,0.28)]',
      iconClass: 'text-indigo-300',
    },
    {
      key: 'subject-btech',
      categoryId: 'subject-knowledge',
      subjectTrack: 'btech',
      title: 'B.Tech Engineering',
      description: 'Years 1–4 across CSE, AIML, ECE, EEE, Civil & Mechanical branches.',
      image: '/src/assets/images/cat_subjects_academics_1796965179544.jpg',
      topicCount: btechStats.topicCount,
      questionSum: btechStats.questionSum,
      icon: Cpu,
      accentBorder: 'hover:border-amber-400/60 hover:shadow-[0_14px_34px_-12px_rgba(250,204,21,0.28)]',
      iconClass: 'text-amber-300',
    },
  ];

  for (const c of categories.filter((cat) => cat.isCustom)) {
    const stats = getTopicsStats((t) => t.category === c.id);
    categoryCards.push({
      key: `custom-${c.id}`,
      categoryId: c.id,
      title: c.title,
      description: c.description,
      topicCount: stats.topicCount,
      questionSum: stats.questionSum,
      icon: Layers,
      accentBorder: 'hover:border-amber-400/60 hover:shadow-[0_14px_34px_-12px_rgba(250,204,21,0.28)]',
      iconClass: 'text-amber-300',
    });
  }

  // Popular Quiz Arenas resolved from real live catalog
  const popularArenas = useMemo(() => {
    const topicMap = new Map(allTopics.map((t) => [t.id, t]));
    const picked: TopicDefinition[] = [];
    for (const id of POPULAR_TOPIC_IDS) {
      const t = topicMap.get(id);
      if (t && (counts[t.id] || 0) > 0) picked.push(t);
    }
    if (picked.length < 6) {
      const remaining = allTopics
        .filter((t) => (counts[t.id] || 0) >= 10 && !picked.some((p) => p.id === t.id))
        .sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0));
      picked.push(...remaining.slice(0, 6 - picked.length));
    }
    return picked.slice(0, 6);
  }, [allTopics, counts]);

  // Deterministic Daily Challenges based on today's date
  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyChallenges = useMemo(() => {
    const playable = allTopics.filter((t) => (counts[t.id] || 0) >= 10);
    if (playable.length === 0) return [];

    const seed = todayIso
      .split('-')
      .reduce((acc, part) => acc * 31 + Number(part), 7);

    const pools = [
      playable.filter((t) => t.category === 'general-knowledge'),
      playable.filter((t) => t.category === 'games' || t.category === 'sports'),
      playable.filter((t) => t.category === 'subject-knowledge' || t.category === 'movies'),
    ];

    const selected: TopicDefinition[] = [];
    pools.forEach((pool, idx) => {
      const source = pool.length > 0 ? pool : playable;
      const candidate = source[(seed + idx * 13) % source.length];
      if (candidate && !selected.some((s) => s.id === candidate.id)) {
        selected.push(candidate);
      }
    });
    return selected;
  }, [allTopics, counts, todayIso]);

  const difficultyOptions: {
    id: DifficultyFilter;
    title: string;
    subtitle: string;
    count: number;
    icon: typeof Gauge;
    accentClass: string;
  }[] = [
    {
      id: 'all',
      title: 'All Levels',
      subtitle: 'Balanced mix across Easy, Medium & Hard tiers.',
      count: difficultyTotals.all,
      icon: Sparkles,
      accentClass: 'text-amber-300',
    },
    {
      id: 'easy',
      title: 'Easy',
      subtitle: 'Core fundamentals and fast warm-up rounds.',
      count: difficultyTotals.easy,
      icon: Zap,
      accentClass: 'text-emerald-300',
    },
    {
      id: 'medium',
      title: 'Medium',
      subtitle: 'Applied trivia, rules, and tactical knowledge.',
      count: difficultyTotals.medium,
      icon: Target,
      accentClass: 'text-sky-300',
    },
    {
      id: 'hard',
      title: 'Hard',
      subtitle: 'Deep mastery challenges for arena champions.',
      count: difficultyTotals.hard,
      icon: Flame,
      accentClass: 'text-rose-300',
    },
  ];

  const categoryProgressEntries = useMemo(() => {
    return Object.entries(analytics.categoryStats)
      .map(([catId, stat]) => {
        const meta = categories.find((c) => c.id === catId);
        const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
        return {
          catId,
          title: meta?.title || catId,
          quizzesPlayed: stat.quizzesPlayed,
          correct: stat.correct,
          total: stat.total,
          pct,
        };
      })
      .sort((a, b) => b.quizzesPlayed - a.quizzesPlayed);
  }, [analytics.categoryStats, categories]);

  const categoryTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of categories) map[c.id] = c.title;
    return map;
  }, [categories]);

  const formattedToday = useMemo(() => {
    return new Date().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);

  return (
    <div className="relative w-full overflow-x-clip">
      {/* Subtle lightweight cosmic atmosphere particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {HOME_AMBIENT_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            style={{
              top: p.top,
              left: p.left,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
            className={`absolute rounded-full blur-[0.5px] animate-lobby-orb ${p.size} ${p.color}`}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-14 sm:space-y-16">
        {/* HERO SECTION — Balanced Two-Column Layout */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-7 space-y-6 animate-home-fade-up">
            <p className="text-xs sm:text-sm font-semibold tracking-[0.2em] text-amber-300 uppercase flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>GNOSIS — THE ULTIMATE KNOWLEDGE ARENA</span>
            </p>

            <h1
              className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight text-white leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              WELCOME TO{' '}
              <span className="text-amber-300 drop-shadow-[0_0_24px_rgba(250,204,21,0.35)]">
                GNOSIS!
              </span>
            </h1>

            <p className="text-lg sm:text-xl font-medium text-sky-200 max-w-2xl leading-relaxed">
              Challenge Your Knowledge. Explore Your World. Become a Champion.
            </p>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Compete across {allTopics.length} curated topics spanning Free Fire, 50 Physical Games,
              40 World Cinema arenas, 40 General Knowledge domains, and full School-to-B.Tech
              academics—powered by randomized options, instant explanations, and non-repeating
              question cycles.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onSelectCategory('general-knowledge')}
                className="min-h-[48px] px-7 py-3 bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:brightness-105 hover:scale-[1.02] active:scale-[0.98] text-[#050a18] text-sm sm:text-base font-bold rounded-xl transition-all duration-200 flex items-center gap-2.5 whitespace-nowrap cursor-pointer shadow-[0_10px_30px_-6px_rgba(250,204,21,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>START PLAYING</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onSelectCategory('subject-knowledge', 'school')}
                className="min-h-[48px] px-5 py-3 bg-[#0b132b]/90 hover:bg-[#121e42] text-sky-200 hover:text-white text-sm font-semibold border border-sky-400/35 hover:border-sky-300/70 rounded-xl transition-all duration-200 flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span>Academic Quizzes</span>
              </button>

              <button
                type="button"
                onClick={onGoSubmit}
                className="min-h-[48px] px-5 py-3 bg-[#0b132b]/90 hover:bg-[#121e42] text-amber-200 hover:text-amber-100 text-sm font-semibold border border-amber-400/35 hover:border-amber-300/70 rounded-xl transition-all duration-200 flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Submit Question</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN — Arena Dashboard Card */}
          <div
            style={{ animationDelay: '90ms' }}
            className="lg:col-span-5 animate-home-fade-up"
          >
            <div className="bg-[#0b132b]/88 backdrop-blur-xl border border-sky-400/25 rounded-2xl p-5 sm:p-6 shadow-[0_22px_54px_-16px_rgba(2,6,23,0.92),0_0_32px_-18px_rgba(56,189,248,0.28)] space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-sky-400/15 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                    <Shield className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-bold text-white leading-tight">
                      Arena Dashboard
                    </h2>
                    <p className="text-xs text-slate-400">Live Platform &amp; Player Telemetry</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-sky-300 tabular-nums">
                  KNOW • THINK • WIN
                </span>
              </div>

              {/* 6 Cleanly Separated Stat Cards + Full-Width Badges Card = 7 Requested Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
                <div className="bg-[#070d1f]/90 border border-sky-400/20 rounded-xl p-3.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>Total Questions</span>
                    <Database className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums">
                    {totalQuestions.toLocaleString()}
                  </div>
                </div>

                <div className="bg-[#070d1f]/90 border border-sky-400/20 rounded-xl p-3.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>Playable Topics</span>
                    <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-sky-300 tabular-nums">
                    {allTopics.length.toLocaleString()}
                  </div>
                </div>

                <div className="bg-[#070d1f]/90 border border-sky-400/20 rounded-xl p-3.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>Quiz Players</span>
                    <Users className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
                    {realQuizPlayersCount.toLocaleString()}
                  </div>
                </div>

                <div className="bg-[#070d1f]/90 border border-sky-400/20 rounded-xl p-3.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>Highest Score</span>
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums">
                    {analytics.highestPct}%
                  </div>
                </div>

                <div className="bg-[#070d1f]/90 border border-sky-400/20 rounded-xl p-3.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>Correct Answers</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums">
                    {analytics.totalCorrect.toLocaleString()}
                  </div>
                </div>

                <div className="bg-[#070d1f]/90 border border-sky-400/20 rounded-xl p-3.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>Incorrect Answers</span>
                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-rose-300 tabular-nums">
                    {analytics.totalIncorrect.toLocaleString()}
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-3 lg:col-span-2 bg-[#070d1f]/90 border border-amber-400/25 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-medium flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      <span>Badges Earned</span>
                    </span>
                    <span className="font-mono font-bold text-amber-300 tabular-nums">
                      {unlockedBadges.length} / {achievements.length} Unlocked
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-300"
                      style={{
                        width: `${
                          achievements.length > 0
                            ? Math.round((unlockedBadges.length / achievements.length) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: EXPLORE CATEGORIES */}
        <RevealSection className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Explore Categories
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Select any knowledge arena below to browse topics and launch a 10-question round.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectCategory('games')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300 hover:text-amber-200 min-h-[40px] self-start sm:self-auto cursor-pointer transition-colors"
            >
              <span>Browse All {allTopics.length} Topics</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {categoryCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.key}
                  type="button"
                  style={{ animationDelay: `${idx * 45}ms` }}
                  onClick={() => onSelectCategory(card.categoryId, card.subjectTrack)}
                  className={`group text-left bg-[#0b132b]/88 backdrop-blur-md border border-sky-400/20 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 animate-home-fade-up ${card.accentBorder}`}
                >
                  <div className="relative h-32 bg-[#070d1f] flex items-center justify-center overflow-hidden border-b border-sky-400/15">
                    <Icon className={`w-11 h-11 ${card.iconClass} opacity-45`} aria-hidden="true" />
                    {card.image && (
                      <img
                        src={card.image}
                        alt={`${card.title} arena`}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:opacity-75 transition-all duration-300 group-hover:scale-105"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b132b] via-[#0b132b]/35 to-transparent" />
                    <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-xs font-mono text-sky-200 tabular-nums">
                      <span>{card.topicCount} topics</span>
                      <span>{card.questionSum.toLocaleString()} questions</span>
                    </div>
                  </div>

                  <div className="p-5 flex flex-col justify-between flex-1 gap-4">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-white group-hover:text-amber-300 transition-colors">
                        {card.title}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">
                        {card.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-sky-400/12 text-xs sm:text-sm font-semibold text-amber-300">
                      <span>Enter Arena</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </RevealSection>

        {/* SECTION 2: CHOOSE YOUR DIFFICULTY */}
        <RevealSection className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Choose Your Difficulty
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Set your preferred challenge tier before launching any quiz arena.
              </p>
            </div>
            <div className="text-xs sm:text-sm font-medium text-sky-300">
              Active Filter:{' '}
              <span className="font-semibold text-amber-300 capitalize">
                {preferredDifficulty === 'all' ? 'All Levels' : preferredDifficulty}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {difficultyOptions.map((opt) => {
              const Icon = opt.icon;
              const isSelected = preferredDifficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectDifficulty(opt.id)}
                  className={`text-left rounded-2xl p-5 border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 hover:-translate-y-0.5 ${
                    isSelected
                      ? 'bg-[#101c3d]/95 border-amber-400 shadow-[0_0_28px_-8px_rgba(250,204,21,0.45)]'
                      : 'bg-[#0b132b]/85 border-sky-400/20 hover:border-amber-400/45'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-9 h-9 rounded-xl bg-[#070d1f] border border-sky-400/20 flex items-center justify-center">
                        <Icon className={`w-4 h-4 ${opt.accentClass}`} aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                        {opt.count.toLocaleString()} questions
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{opt.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {opt.subtitle}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-sky-400/12 flex items-center justify-between text-xs font-semibold">
                    <span className={isSelected ? 'text-amber-300' : 'text-slate-400'}>
                      {isSelected ? 'Selected Tier' : 'Select Tier'}
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 ${
                        isSelected ? 'text-amber-300' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </RevealSection>

        {/* SECTION 3: POPULAR QUIZ ARENAS */}
        <RevealSection className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Popular Quiz Arenas
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Jump directly into player-favorite arenas with deep verified question banks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectCategory('games')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300 hover:text-amber-200 min-h-[40px] self-start sm:self-auto cursor-pointer"
            >
              <span>Explore Games &amp; More</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {popularArenas.map((topic) => {
              const qCount = counts[topic.id] || 0;
              const diff = difficultyCounts[topic.id];
              const catLabel = categoryTitleMap[topic.category] || topic.category;
              return (
                <div
                  key={topic.id}
                  className="bg-[#0b132b]/88 backdrop-blur-md border border-sky-400/20 hover:border-amber-400/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-14px_rgba(250,204,21,0.28)]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-semibold text-sky-300">{catLabel}</span>
                      <span className="font-mono tabular-nums text-amber-300 font-semibold">
                        {qCount} questions
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{topic.title}</h3>
                    <p className="text-sm text-slate-300 leading-snug line-clamp-2">
                      {topic.subtitle}
                    </p>
                    {diff && (
                      <div className="text-xs font-mono text-slate-400 tabular-nums">
                        Easy {diff.easy} · Medium {diff.medium} · Hard {diff.hard}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onQuickStartTopic(topic, preferredDifficulty)}
                    className="w-full min-h-[44px] px-4 py-2 bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:brightness-105 text-[#050a18] text-sm font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>
                      Play Round
                      {preferredDifficulty !== 'all' ? ` (${preferredDifficulty})` : ''}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </RevealSection>

        {/* SECTION 4: DAILY CHALLENGES */}
        {dailyChallenges.length > 0 && (
          <RevealSection className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
                  <Calendar className="w-6 h-6 text-amber-300" aria-hidden="true" />
                  <span>Daily Challenges</span>
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  Three rotating knowledge arenas curated from today’s catalog for {formattedToday}.
                </p>
              </div>
              <span className="text-xs font-mono text-sky-300 tabular-nums">
                {formattedToday}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {dailyChallenges.map((topic, idx) => {
                const rec = progress[topic.id];
                const playedToday = Boolean(
                  rec?.lastPlayedAt && rec.lastPlayedAt.slice(0, 10) === todayIso
                );
                const qCount = counts[topic.id] || 0;
                const catLabel = categoryTitleMap[topic.category] || topic.category;
                return (
                  <div
                    key={topic.id}
                    className="bg-[#0b132b]/88 backdrop-blur-md border border-amber-400/25 hover:border-amber-400/60 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-amber-300">
                          Challenge 0{idx + 1} · {catLabel}
                        </span>
                        <span
                          className={`font-semibold ${
                            playedToday ? 'text-emerald-300' : 'text-sky-300'
                          }`}
                        >
                          {playedToday ? 'Completed Today' : 'Ready'}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-white">{topic.title}</h3>
                      <p className="text-sm text-slate-300 leading-snug line-clamp-2">
                        {topic.subtitle}
                      </p>
                      <div className="text-xs font-mono text-slate-400 tabular-nums">
                        {qCount} questions available
                        {rec?.lastScore !== undefined && rec?.lastTotal !== undefined
                          ? ` · Last: ${rec.lastScore}/${rec.lastTotal}`
                          : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickStartTopic(topic, preferredDifficulty)}
                      className="w-full min-h-[44px] px-4 py-2 bg-[#070d1f] hover:bg-amber-400 text-amber-300 hover:text-[#050a18] border border-amber-400/45 text-sm font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Flame className="w-4 h-4" aria-hidden="true" />
                      <span>{playedToday ? 'Replay Challenge' : 'Start Daily Challenge'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </RevealSection>
        )}

        {/* SECTION 5: LEADERBOARD PREVIEW */}
        <RevealSection className="bg-[#0b132b]/85 backdrop-blur-xl border border-sky-400/25 rounded-2xl p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
                <Medal className="w-6 h-6 text-amber-300" aria-hidden="true" />
                <span>Leaderboard Preview</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Live rankings of synced GNOSIS challengers alongside your current device standing.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenStudentModal}
              className="min-h-[40px] px-4 py-2 bg-[#070d1f] hover:bg-amber-400 text-amber-300 hover:text-[#050a18] border border-amber-400/40 rounded-xl text-xs sm:text-sm font-semibold transition-all self-start sm:self-auto cursor-pointer whitespace-nowrap"
            >
              {studentId ? `Synced as ${studentId}` : 'Sync Student ID'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Server Synced Top Standings */}
            <div className="lg:col-span-8 bg-[#070d1f]/90 border border-sky-400/20 rounded-xl overflow-hidden">
              {communityStats.leaderboard.length > 0 ? (
                <div className="divide-y divide-sky-400/12">
                  <div className="grid grid-cols-12 px-4 py-2.5 text-xs font-semibold text-slate-400">
                    <span className="col-span-2">Rank</span>
                    <span className="col-span-5">Player ID</span>
                    <span className="col-span-2 text-right">Rounds</span>
                    <span className="col-span-3 text-right">Best Score</span>
                  </div>
                  {communityStats.leaderboard.map((entry, index) => {
                    const isYou = studentId && entry.playerId.toLowerCase() === studentId.toLowerCase();
                    return (
                      <div
                        key={entry.playerId}
                        className={`grid grid-cols-12 px-4 py-3 text-sm items-center ${
                          isYou ? 'bg-amber-400/10' : ''
                        }`}
                      >
                        <span className="col-span-2 font-mono font-bold text-amber-300 tabular-nums">
                          #{index + 1}
                        </span>
                        <span className="col-span-5 font-semibold text-white truncate">
                          {entry.playerId}
                          {isYou ? ' (You)' : ''}
                        </span>
                        <span className="col-span-2 text-right font-mono text-slate-300 tabular-nums">
                          {entry.quizzesPlayed}
                        </span>
                        <span className="col-span-3 text-right font-mono font-bold text-emerald-300 tabular-nums">
                          {entry.highestPct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">
                    No synced player profiles on the server leaderboard yet
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Complete a quiz round and click Sync Progress to save your Student ID and claim
                    the top spot on the live GNOSIS leaderboard.
                  </p>
                </div>
              )}
            </div>

            {/* Your Current Standing Card */}
            <div className="lg:col-span-4 bg-[#070d1f]/90 border border-amber-400/25 rounded-xl p-5 space-y-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Your Standing
              </div>
              <div className="font-display text-lg font-bold text-white truncate">
                {studentId || 'Local Challenger'}
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#0b132b] border border-sky-400/15 rounded-lg p-3">
                  <div className="text-slate-400">Quizzes</div>
                  <div className="font-mono text-lg font-bold text-white tabular-nums mt-0.5">
                    {analytics.totalQuizzesPlayed}
                  </div>
                </div>
                <div className="bg-[#0b132b] border border-sky-400/15 rounded-lg p-3">
                  <div className="text-slate-400">Best Score</div>
                  <div className="font-mono text-lg font-bold text-amber-300 tabular-nums mt-0.5">
                    {analytics.highestPct}%
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-300 font-mono tabular-nums">
                {analytics.totalCorrect} correct · {analytics.totalIncorrect} incorrect
              </div>
            </div>
          </div>
        </RevealSection>

        {/* SECTION 6: YOUR LEARNING PROGRESS */}
        <RevealSection className="bg-[#0b132b]/85 backdrop-blur-xl border border-sky-400/25 rounded-2xl p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
                <BarChart3 className="w-6 h-6 text-amber-300" aria-hidden="true" />
                <span>Your Learning Progress</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Track category accuracy, achievement badges, and recent round scores across GNOSIS.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllBadges((p) => !p)}
              className="min-h-[38px] px-3.5 py-1.5 bg-[#070d1f] border border-sky-400/30 hover:border-amber-400/50 rounded-xl text-xs font-semibold text-sky-200 hover:text-amber-300 self-start sm:self-auto cursor-pointer transition-colors"
            >
              {showAllBadges ? 'Compact Badges' : `View All ${achievements.length} Badges`}
            </button>
          </div>

          {/* Category Accuracy Breakdown */}
          {categoryProgressEntries.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Category Accuracy
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {categoryProgressEntries.map((item) => (
                  <div
                    key={item.catId}
                    className="bg-[#070d1f]/90 border border-sky-400/20 rounded-xl p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white truncate">{item.title}</span>
                      <span className="font-mono text-amber-300 font-bold tabular-nums">
                        {item.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {item.quizzesPlayed} {item.quizzesPlayed === 1 ? 'round' : 'rounds'} ·{' '}
                      {item.correct}/{item.total} correct
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Achievement Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(showAllBadges ? achievements : achievements.slice(0, 3)).map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl p-4 border transition-all flex items-start gap-3 ${
                  badge.unlocked
                    ? 'bg-gradient-to-br from-amber-400/15 to-[#070d1f] border-amber-400/50'
                    : 'bg-[#070d1f]/75 border-slate-700/60 opacity-75'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    badge.unlocked
                      ? 'bg-amber-400 text-[#050a18]'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  <Trophy className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate">{badge.title}</h3>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase ${
                        badge.unlocked ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      {badge.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Quiz History */}
          {analytics.recentHistory.length > 0 && (
            <div className="pt-4 border-t border-sky-400/15 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Recent Quiz History
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {analytics.recentHistory.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#070d1f] border border-sky-400/20 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{item.topicTitle}</div>
                      <div className="text-slate-400 mt-0.5 capitalize">
                        {item.difficulty === 'all' ? 'Mixed' : item.difficulty} ·{' '}
                        {new Date(item.playedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-amber-300 shrink-0 tabular-nums">
                      {item.score}/{item.total}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </RevealSection>
      </div>
    </div>
  );
}
