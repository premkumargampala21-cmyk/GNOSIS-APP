import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FolderPlus,
  Play,
  Plus,
  Search,
} from 'lucide-react';
import {
  BTECH_BRANCHES,
  BTECH_SUBJECTS_MAP,
  BTECH_YEARS,
  INTERMEDIATE_YEARS,
  SCHOOL_CLASSES,
} from '../data/taxonomy.ts';
import type {
  BTechBranchId,
  CategoryDefinition,
  MainCategoryId,
  StudentProgressMap,
  SubjectTrackId,
  TopicDefinition,
} from '../types/quiz.ts';

interface CategoryExplorerProps {
  categories: CategoryDefinition[];
  selectedCategory: MainCategoryId;
  initialSubjectTrack?: SubjectTrackId;
  onSelectCategory: (cat: MainCategoryId) => void;
  allTopics: TopicDefinition[];
  counts: Record<string, number>;
  difficultyCounts: Record<string, { easy: number; medium: number; hard: number }>;
  progress: StudentProgressMap;
  onStartQuiz: (topic: TopicDefinition) => void;
  onAddCustomTopic: (title: string, subtitle?: string) => Promise<void>;
  onContributeToTopic: (topic: TopicDefinition) => void;
  onBackHome: () => void;
}

export function CategoryExplorer({
  categories,
  selectedCategory,
  initialSubjectTrack = 'school',
  onSelectCategory,
  allTopics,
  counts,
  difficultyCounts,
  progress,
  onStartQuiz,
  onAddCustomTopic,
  onContributeToTopic,
  onBackHome,
}: CategoryExplorerProps) {
  // Subject Knowledge drill-down state
  const [subjectTrack, setSubjectTrack] = useState<SubjectTrackId>(initialSubjectTrack);
  const [schoolClassId, setSchoolClassId] = useState<string>('class-1');
  const [interYearId, setInterYearId] = useState<string>('inter-1');
  const [btechYearId, setBtechYearId] = useState<string>('y1');
  const [btechBranch, setBtechBranch] = useState<BTechBranchId>('CSE');

  // Search & Sub-filters for rich categories
  const [topicSearch, setTopicSearch] = useState('');
  const [moviesFilter, setMoviesFilter] = useState<'all' | 'language' | 'genre'>('all');
  const [gamesFilter, setGamesFilter] = useState<'all' | 'physical' | 'online' | 'custom'>('all');

  // Custom Game Topic form state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customSubtitle, setCustomSubtitle] = useState('');
  const [customError, setCustomError] = useState('');
  const [customSubmitting, setCustomSubmitting] = useState(false);

  useEffect(() => {
    setSubjectTrack(initialSubjectTrack);
  }, [initialSubjectTrack]);

  useEffect(() => {
    setTopicSearch('');
    setMoviesFilter('all');
    setGamesFilter('all');
  }, [selectedCategory]);

  const handleCreateCustomGame = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError('');
    if (customTitle.trim().length < 2) {
      setCustomError('Please enter a game topic name (at least 2 characters).');
      return;
    }
    setCustomSubmitting(true);
    try {
      await onAddCustomTopic(customTitle.trim(), customSubtitle.trim());
      setCustomTitle('');
      setCustomSubtitle('');
      setShowCustomForm(false);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Failed to create custom topic.');
    } finally {
      setCustomSubmitting(false);
    }
  };

  const renderTopicCard = (topic: TopicDefinition) => {
    const available = counts[topic.id] || 0;
    const diff = difficultyCounts[topic.id];
    const rec = progress[topic.id];
    const usedCount = rec ? Math.min(rec.usedQuestionIds.length, available) : 0;
    const unusedCount = available === 0 ? 0 : available - usedCount || available;
    const isComplete = available >= topic.targetCount;

    return (
      <div
        key={topic.id}
        className="bg-[#0b132b]/90 border border-sky-400/20 hover:border-amber-400/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:shadow-[0_12px_32px_-12px_rgba(250,204,21,0.22)]"
      >
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono tabular-nums font-semibold text-sky-300">
              {available} {available === 1 ? 'question' : 'questions'}
            </span>
            {isComplete ? (
              <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Full Bank
              </span>
            ) : (
              <span className="text-amber-300 font-medium">
                {available === 0 ? 'Needs Questions' : 'Playable Bank'}
              </span>
            )}
          </div>

          <div>
            <h3 className="font-display text-lg font-bold text-white">{topic.title}</h3>
            <p className="text-sm text-slate-300 mt-0.5 leading-snug">{topic.subtitle}</p>
          </div>

          {diff && available > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                E:{diff.easy}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/25">
                M:{diff.medium}
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-400/25">
                H:{diff.hard}
              </span>
            </div>
          )}

          {available > 0 && (
            <div className="text-xs text-slate-400">
              <span>{unusedCount} unused in cycle</span>
              {rec && rec.cyclesCompleted > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {rec.cyclesCompleted} {rec.cyclesCompleted === 1 ? 'cycle' : 'cycles'}
                  </span>
                </>
              )}
              {rec?.lastScore !== undefined && rec?.lastTotal !== undefined && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums text-amber-300">
                    Last: {rec.lastScore}/{rec.lastTotal}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-sky-400/15">
          <button
            type="button"
            disabled={available === 0}
            onClick={() => onStartQuiz(topic)}
            className="flex-1 min-h-[44px] px-4 py-2 bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:brightness-105 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-[#050a18] text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>{available === 0 ? 'Needs Questions' : 'Start Quiz'}</span>
          </button>

          <button
            type="button"
            onClick={() => onContributeToTopic(topic)}
            className="min-h-[44px] px-3 py-2 bg-[#070d1f] hover:bg-[#111c3d] text-sky-200 border border-sky-400/25 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            title="Submit a question for this topic"
          >
            + Add Q
          </button>
        </div>
      </div>
    );
  };

  // Resolve Subject Knowledge topics for current selection
  const getVisibleSubjectTopics = (): TopicDefinition[] => {
    if (subjectTrack === 'school') {
      const cls = SCHOOL_CLASSES.find((c) => c.id === schoolClassId) || SCHOOL_CLASSES[0];
      return allTopics.filter(
        (t) =>
          t.category === 'subject-knowledge' &&
          t.track === 'school' &&
          t.levelLabel === cls.label
      );
    }
    if (subjectTrack === 'intermediate') {
      const yr = INTERMEDIATE_YEARS.find((y) => y.id === interYearId) || INTERMEDIATE_YEARS[0];
      return allTopics.filter(
        (t) =>
          t.category === 'subject-knowledge' &&
          t.track === 'intermediate' &&
          t.levelLabel === yr.label
      );
    }
    const yr = BTECH_YEARS.find((y) => y.id === btechYearId) || BTECH_YEARS[0];
    return allTopics.filter(
      (t) =>
        t.category === 'subject-knowledge' &&
        t.track === 'btech' &&
        t.levelLabel === yr.label &&
        t.branch === btechBranch
    );
  };

  const query = topicSearch.trim().toLowerCase();

  const visibleCategoryTopics = useMemo(() => {
    let list = allTopics.filter((t) => t.category === selectedCategory);
    if (selectedCategory === 'movies' && moviesFilter !== 'all') {
      list = list.filter((t) => (t.group || 'language') === moviesFilter);
    }
    if (selectedCategory === 'games' && gamesFilter !== 'all') {
      list = list.filter((t) =>
        gamesFilter === 'custom' ? Boolean(t.isCustom) : (t.group || 'core') === gamesFilter
      );
    }
    if (query) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(query) || t.subtitle.toLowerCase().includes(query)
      );
    }
    return list;
  }, [allTopics, selectedCategory, moviesFilter, gamesFilter, query]);

  const activeCategoryMeta =
    categories.find((c) => c.id === selectedCategory) || categories[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Back + Category Switcher */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-300 min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {activeCategoryMeta?.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-1">
              {activeCategoryMeta?.description}
            </p>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="tablist"
            aria-label="Categories"
            className="flex items-center gap-1.5 p-1.5 bg-[#070d1f] border border-sky-400/25 rounded-xl overflow-x-auto max-w-full"
          >
            {categories.map((cat) => (
              <button
                key={cat.id}
                role="tab"
                aria-selected={selectedCategory === cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-gradient-to-r from-amber-300 to-amber-400 text-[#050a18] shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MOVIES */}
      {selectedCategory === 'movies' && (
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All (40+)' },
                  { id: 'language', label: '27 Languages' },
                  { id: 'genre', label: '13 Film Genres' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMoviesFilter(f.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    moviesFilter === f.id
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-[#0b132b] border-sky-400/25 text-slate-300 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                placeholder="Search language or genre..."
                className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-[#070d1f] border border-sky-400/25 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {visibleCategoryTopics.map(renderTopicCard)}
          </div>
        </section>
      )}

      {/* GAMES */}
      {selectedCategory === 'games' && (
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Games (51+)' },
                  { id: 'physical', label: 'Physical Games (50)' },
                  { id: 'online', label: 'Online Game (Free Fire)' },
                  { id: 'custom', label: 'Custom Topics' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGamesFilter(f.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    gamesFilter === f.id
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-[#0b132b] border-sky-400/25 text-slate-300 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={topicSearch}
                  onChange={(e) => setTopicSearch(e.target.value)}
                  placeholder="Search games..."
                  className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-[#070d1f] border border-sky-400/25 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowCustomForm((prev) => !prev)}
                className="min-h-[42px] px-4 py-2 bg-[#0b132b] hover:bg-[#132046] text-amber-300 text-xs sm:text-sm font-semibold border border-amber-400/40 rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" aria-hidden="true" />
                <span>{showCustomForm ? 'Close Form' : 'Add Custom Game'}</span>
              </button>
            </div>
          </div>

          {showCustomForm && (
            <form
              onSubmit={handleCreateCustomGame}
              className="bg-[#0b132b] border border-amber-400/35 rounded-2xl p-5 sm:p-6 space-y-4 max-w-xl"
            >
              <h2 className="font-display text-lg font-bold text-white">
                Create Custom Game Topic
              </h2>
              <p className="text-xs text-slate-300">
                New topics are shared across GNOSIS so players can contribute questions for admin approval.
              </p>
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="custom-game-title"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    Game Topic Name
                  </label>
                  <input
                    id="custom-game-title"
                    type="text"
                    required
                    maxLength={40}
                    placeholder="e.g. Rocket League, Genshin Impact, Fall Guys"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-game-subtitle"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    Short Description (optional)
                  </label>
                  <input
                    id="custom-game-subtitle"
                    type="text"
                    maxLength={100}
                    placeholder="e.g. Arenas, mechanics, and tournament milestones"
                    value={customSubtitle}
                    onChange={(e) => setCustomSubtitle(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              {customError && (
                <p role="alert" className="text-xs font-medium text-rose-300">
                  {customError}
                </p>
              )}

              <button
                type="submit"
                disabled={customSubmitting}
                className="min-h-[44px] px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#041f16] text-sm font-bold rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{customSubmitting ? 'Creating...' : 'Create Topic'}</span>
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleCategoryTopics.map(renderTopicCard)}
          </div>
        </section>
      )}

      {/* GENERAL KNOWLEDGE */}
      {selectedCategory === 'general-knowledge' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-300">
              Choose from {visibleCategoryTopics.length} structured domains including Science, AI,
              Constitution, World Geography &amp; dated Current Affairs.
            </p>
            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                placeholder="Search GK topics..."
                className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-[#070d1f] border border-sky-400/25 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleCategoryTopics.map(renderTopicCard)}
          </div>
        </section>
      )}

      {/* SPORTS */}
      {selectedCategory === 'sports' && (
        <section className="space-y-5">
          <p className="text-sm text-slate-300">
            Test your sports IQ across Olympics &amp; Athletics, Badminton &amp; Tennis, and Kabaddi
            &amp; Basketball (individual 50-game physical sports including Cricket &amp; Football live in Games).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleCategoryTopics.map(renderTopicCard)}
          </div>
        </section>
      )}

      {/* SUBJECT KNOWLEDGE */}
      {selectedCategory === 'subject-knowledge' && (
        <section className="space-y-6">
          {/* Level / Track Tabs */}
          <div className="bg-[#0b132b]/90 border border-sky-400/25 rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-sky-300 uppercase tracking-wider">
                1. Select Education Level
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'school', label: 'School (Classes 1–10)' },
                    { id: 'intermediate', label: 'Intermediate (1st & 2nd Year)' },
                    { id: 'btech', label: 'B.Tech (Years 1–4)' },
                  ] as const
                ).map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setSubjectTrack(track.id)}
                    className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                      subjectTrack === track.id
                        ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-[0_0_20px_-6px_rgba(250,204,21,0.45)]'
                        : 'bg-[#070d1f] border-sky-400/25 text-slate-300 hover:border-sky-300/60 hover:text-white'
                    }`}
                  >
                    {track.label}
                  </button>
                ))}
              </div>
            </div>

            {/* SCHOOL: Class 1..10 */}
            {subjectTrack === 'school' && (
              <div className="space-y-2 pt-3 border-t border-sky-400/15">
                <span className="text-xs font-semibold text-sky-300 uppercase tracking-wider">
                  2. Select Class
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {SCHOOL_CLASSES.map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => setSchoolClassId(cls.id)}
                      className={`min-h-[44px] px-3 py-2 text-sm font-semibold rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                        schoolClassId === cls.id
                          ? 'bg-sky-400/20 border-sky-300 text-sky-200'
                          : 'bg-[#070d1f] border-sky-400/20 text-slate-300 hover:border-sky-400/50 hover:text-white'
                      }`}
                    >
                      {cls.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* INTERMEDIATE: 1st & 2nd Year */}
            {subjectTrack === 'intermediate' && (
              <div className="space-y-2 pt-3 border-t border-sky-400/15">
                <span className="text-xs font-semibold text-sky-300 uppercase tracking-wider">
                  2. Select Year
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {INTERMEDIATE_YEARS.map((yr) => (
                    <button
                      key={yr.id}
                      type="button"
                      onClick={() => setInterYearId(yr.id)}
                      className={`min-h-[44px] px-5 py-2 text-sm font-semibold rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                        interYearId === yr.id
                          ? 'bg-sky-400/20 border-sky-300 text-sky-200'
                          : 'bg-[#070d1f] border-sky-400/20 text-slate-300 hover:border-sky-400/50 hover:text-white'
                      }`}
                    >
                      {yr.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* B.TECH: Year + Branch */}
            {subjectTrack === 'btech' && (
              <div className="space-y-5 pt-3 border-t border-sky-400/15">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-sky-300 uppercase tracking-wider">
                    2. Select B.Tech Year
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {BTECH_YEARS.map((yr) => (
                      <button
                        key={yr.id}
                        type="button"
                        onClick={() => setBtechYearId(yr.id)}
                        className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                          btechYearId === yr.id
                            ? 'bg-sky-400/20 border-sky-300 text-sky-200'
                            : 'bg-[#070d1f] border-sky-400/20 text-slate-300 hover:border-sky-400/50 hover:text-white'
                        }`}
                      >
                        {yr.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-sky-300 uppercase tracking-wider">
                    3. Select Branch
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                    {BTECH_BRANCHES.map((br) => (
                      <button
                        key={br}
                        type="button"
                        onClick={() => setBtechBranch(br)}
                        className={`min-h-[44px] px-3 py-2 text-sm font-semibold rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                          btechBranch === br
                            ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                            : 'bg-[#070d1f] border-sky-400/20 text-slate-300 hover:border-amber-400/50 hover:text-white'
                        }`}
                      >
                        {br}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Subjects Grid */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-white">
                {subjectTrack === 'school' &&
                  `${SCHOOL_CLASSES.find((c) => c.id === schoolClassId)?.label} Subjects`}
                {subjectTrack === 'intermediate' &&
                  `Intermediate ${INTERMEDIATE_YEARS.find((y) => y.id === interYearId)?.label} Subjects`}
                {subjectTrack === 'btech' &&
                  `B.Tech ${BTECH_YEARS.find((y) => y.id === btechYearId)?.label} · ${btechBranch} (${
                    BTECH_SUBJECTS_MAP[btechYearId][btechBranch].length
                  } Subjects)`}
              </h2>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <span>10 non-repeating questions per round</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Easy · Medium · Hard</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {getVisibleSubjectTopics().map(renderTopicCard)}
            </div>
          </div>
        </section>
      )}

      {/* ADMIN-CREATED CUSTOM CATEGORIES */}
      {selectedCategory !== 'movies' &&
        selectedCategory !== 'games' &&
        selectedCategory !== 'general-knowledge' &&
        selectedCategory !== 'sports' &&
        selectedCategory !== 'subject-knowledge' && (
          <section className="space-y-5">
            {visibleCategoryTopics.length === 0 ? (
              <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center space-y-2">
                <h2 className="font-display text-xl font-bold text-white">
                  No topics in {activeCategoryMeta?.title} yet
                </h2>
                <p className="text-sm text-slate-300">
                  Admins can add topics and questions to this category from the Admin Dashboard.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleCategoryTopics.map(renderTopicCard)}
              </div>
            )}
          </section>
        )}
    </div>
  );
}
