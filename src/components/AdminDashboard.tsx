import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Edit3,
  FolderPlus,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  approveSubmission,
  claimAdminPassword,
  createAdminCategory,
  createAdminQuestion,
  createAdminTopic,
  deleteAdminCategory,
  deleteAdminQuestion,
  deleteAdminTopic,
  fetchAdminOverview,
  fetchAdminStatus,
  fetchAdminTopicQuestions,
  loginAdmin,
  rejectSubmission,
  updateAdminQuestion,
  updateAdminTopic,
} from '../services/api.ts';
import type { AdminOverviewResponse, AdminStatus, AdminTopicStat } from '../services/api.ts';
import type { DifficultyLevel, QuizQuestion, TopicDefinition } from '../types/quiz.ts';

interface AdminDashboardProps {
  adminToken: string;
  onSetAdminToken: (token: string) => void;
  onCatalogChanged: () => void;
  onBack: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function AdminDashboard({
  adminToken,
  onSetAdminToken,
  onCatalogChanged,
  onBack,
}: AdminDashboardProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string>('');

  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'topics' | 'stats'>(
    'stats'
  );
  const [topicSearch, setTopicSearch] = useState('');
  const [topicCatFilter, setTopicCatFilter] = useState<string>('all');
  const [inspectedTopic, setInspectedTopic] = useState<AdminTopicStat | null>(null);
  const [inspectedQuestions, setInspectedQuestions] = useState<QuizQuestion[]>([]);
  const [loadingTopicQs, setLoadingTopicQs] = useState(false);

  // Add Category form
  const [newCatTitle, setNewCatTitle] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Add Topic form
  const [showAddTopic, setShowAddTopic] = useState(false);
  const [newTopicCategory, setNewTopicCategory] = useState('movies');
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicSubtitle, setNewTopicSubtitle] = useState('');
  const [newTopicGroup, setNewTopicGroup] = useState<NonNullable<TopicDefinition['group']>>('language');
  const [newTopicTarget, setNewTopicTarget] = useState(50);

  // Edit Topic inline state
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicTitle, setEditTopicTitle] = useState('');
  const [editTopicSubtitle, setEditTopicSubtitle] = useState('');
  const [editTopicTarget, setEditTopicTarget] = useState(50);

  // Add Question form inside Inspector
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [newQText, setNewQText] = useState('');
  const [newQOptions, setNewQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [newQCorrect, setNewQCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [newQDiff, setNewQDiff] = useState<DifficultyLevel>('medium');
  const [newQExpl, setNewQExpl] = useState('');
  const [newQDateTag, setNewQDateTag] = useState('');

  // Edit Question inline state
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editQText, setEditQText] = useState('');
  const [editQOptions, setEditQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [editQCorrect, setEditQCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [editQDiff, setEditQDiff] = useState<DifficultyLevel>('medium');
  const [editQExpl, setEditQExpl] = useState('');
  const [editQDateTag, setEditQDateTag] = useState('');

  const flashSuccess = (msg: string) => {
    setActionSuccess(msg);
    window.setTimeout(() => setActionSuccess(''), 4000);
  };

  const loadStatus = async () => {
    setLoadingStatus(true);
    try {
      const s = await fetchAdminStatus();
      setStatus(s);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to check admin status.');
    } finally {
      setLoadingStatus(false);
    }
  };

  const loadOverview = async (token: string) => {
    setLoadingOverview(true);
    setActionError('');
    try {
      const data = await fetchAdminOverview(token);
      setOverview(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load admin overview.';
      if (msg.toLowerCase().includes('authentication') || msg.toLowerCase().includes('expired')) {
        onSetAdminToken('');
      }
      setActionError(msg);
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  useEffect(() => {
    if (adminToken) {
      loadOverview(adminToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.trim().length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await claimAdminPassword(password.trim());
      setPassword('');
      setConfirmPassword('');
      onSetAdminToken(res.token);
      await loadStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to claim admin password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!password.trim()) {
      setAuthError('Please enter the admin password.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await loginAdmin(password.trim());
      setPassword('');
      onSetAdminToken(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleApprove = async (id: string) => {
    setActionBusyId(id);
    setActionError('');
    try {
      await approveSubmission(adminToken, id);
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('Submission approved and published.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not approve submission.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleReject = async (id: string) => {
    setActionBusyId(id);
    setActionError('');
    try {
      await rejectSubmission(adminToken, id);
      await loadOverview(adminToken);
      flashSuccess('Submission rejected.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not reject submission.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    setActionBusyId(qId);
    setActionError('');
    try {
      await deleteAdminQuestion(adminToken, qId);
      if (inspectedTopic) {
        const updated = await fetchAdminTopicQuestions(adminToken, inspectedTopic.id);
        setInspectedQuestions(updated.questions);
      }
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('Question removed from topic bank.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete question.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleInspectTopic = async (topic: AdminTopicStat) => {
    setInspectedTopic(topic);
    setShowAddQuestion(false);
    setEditingQuestionId(null);
    setLoadingTopicQs(true);
    setActionError('');
    try {
      const res = await fetchAdminTopicQuestions(adminToken, topic.id);
      setInspectedQuestions(res.questions);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not load topic questions.');
    } finally {
      setLoadingTopicQs(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setActionBusyId('new-cat');
    try {
      await createAdminCategory(adminToken, {
        title: newCatTitle.trim(),
        description: newCatDesc.trim(),
        accentColor: 'amber',
      });
      setNewCatTitle('');
      setNewCatDesc('');
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('New category created.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not create category.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    setActionBusyId(categoryId);
    setActionError('');
    try {
      await deleteAdminCategory(adminToken, categoryId);
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('Custom category deleted.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete category.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setActionBusyId('new-topic');
    try {
      const res = await createAdminTopic(adminToken, {
        category: newTopicCategory,
        title: newTopicTitle.trim(),
        subtitle: newTopicSubtitle.trim(),
        group: newTopicGroup,
        targetCount: newTopicTarget,
      });
      setNewTopicTitle('');
      setNewTopicSubtitle('');
      setShowAddTopic(false);
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess(`Topic "${res.topic.title}" created.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not create topic.');
    } finally {
      setActionBusyId('');
    }
  };

  const startEditTopic = (t: AdminTopicStat) => {
    setEditingTopicId(t.id);
    setEditTopicTitle(t.title);
    setEditTopicSubtitle(t.subtitle);
    setEditTopicTarget(t.targetCount);
  };

  const handleSaveTopic = async (topicId: string) => {
    setActionBusyId(topicId);
    setActionError('');
    try {
      const res = await updateAdminTopic(adminToken, topicId, {
        title: editTopicTitle.trim(),
        subtitle: editTopicSubtitle.trim(),
        targetCount: editTopicTarget,
      });
      setEditingTopicId(null);
      if (inspectedTopic?.id === topicId) {
        setInspectedTopic({
          ...inspectedTopic,
          title: res.topic.title,
          subtitle: res.topic.subtitle,
          targetCount: res.topic.targetCount,
        });
      }
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('Topic updated.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update topic.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    setActionBusyId(topicId);
    setActionError('');
    try {
      await deleteAdminTopic(adminToken, topicId);
      if (inspectedTopic?.id === topicId) {
        setInspectedTopic(null);
        setInspectedQuestions([]);
      }
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('Topic deleted.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete topic.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedTopic) return;
    setActionError('');
    setActionBusyId('new-question');
    try {
      await createAdminQuestion(adminToken, {
        topicId: inspectedTopic.id,
        question: newQText.trim(),
        options: newQOptions.map((o) => o.trim()) as [string, string, string, string],
        correctIndex: newQCorrect,
        difficulty: newQDiff,
        explanation: newQExpl.trim(),
        dateTag: newQDateTag.trim() || undefined,
      });
      setNewQText('');
      setNewQOptions(['', '', '', '']);
      setNewQCorrect(0);
      setNewQExpl('');
      setNewQDateTag('');
      setShowAddQuestion(false);
      const updated = await fetchAdminTopicQuestions(adminToken, inspectedTopic.id);
      setInspectedQuestions(updated.questions);
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('Question added to topic.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not create question.');
    } finally {
      setActionBusyId('');
    }
  };

  const startEditQuestion = (q: QuizQuestion) => {
    setEditingQuestionId(q.id);
    setEditQText(q.question);
    setEditQOptions([...q.options] as [string, string, string, string]);
    setEditQCorrect(q.correctIndex);
    setEditQDiff(q.difficulty);
    setEditQExpl(q.explanation || '');
    setEditQDateTag(q.dateTag || '');
  };

  const handleSaveQuestion = async (qId: string) => {
    setActionError('');
    setActionBusyId(qId);
    try {
      await updateAdminQuestion(adminToken, qId, {
        question: editQText.trim(),
        options: editQOptions.map((o) => o.trim()) as [string, string, string, string],
        correctIndex: editQCorrect,
        difficulty: editQDiff,
        explanation: editQExpl.trim(),
        dateTag: editQDateTag.trim() || undefined,
      });
      setEditingQuestionId(null);
      if (inspectedTopic) {
        const updated = await fetchAdminTopicQuestions(adminToken, inspectedTopic.id);
        setInspectedQuestions(updated.questions);
      }
      await loadOverview(adminToken);
      onCatalogChanged();
      flashSuccess('Question updated.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update question.');
    } finally {
      setActionBusyId('');
    }
  };

  // Unauthenticated / First-run setup gate
  if (!adminToken) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-300 min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="bg-[#0b132b]/95 border border-amber-400/35 rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                GNOSIS Admin Portal
              </span>
              <h1 className="font-display text-2xl font-bold text-white">
                {status?.mode === 'unclaimed' ? 'Set Up Admin Access' : 'Admin Sign In'}
              </h1>
            </div>
          </div>

          {loadingStatus ? (
            <p className="text-sm text-slate-300">Checking server security configuration...</p>
          ) : status?.mode === 'unclaimed' ? (
            <form onSubmit={handleClaim} className="space-y-4">
              <div className="bg-amber-400/10 border border-amber-400/35 rounded-xl p-3.5 text-xs text-amber-100 leading-relaxed">
                No server <code className="font-mono">ADMIN_PASSCODE</code> secret is set yet.
                Claim the admin password once below to secure GNOSIS content management.
              </div>
              <div>
                <label
                  htmlFor="admin-claim-pw"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Create Admin Password (min 6 characters)
                </label>
                <input
                  id="admin-claim-pw"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-claim-confirm"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Confirm Admin Password
                </label>
                <input
                  id="admin-claim-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              {authError && (
                <p role="alert" className="text-xs font-medium text-rose-300">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[48px] px-5 py-3 bg-gradient-to-r from-amber-300 to-amber-400 text-[#050a18] text-sm font-bold rounded-xl transition-all cursor-pointer"
              >
                {authSubmitting ? 'Securing Admin Account...' : 'Claim & Open Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-login-pw"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Admin Password
                </label>
                <input
                  id="admin-login-pw"
                  type="password"
                  required
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              {authError && (
                <p role="alert" className="text-xs font-medium text-rose-300">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[48px] px-5 py-3 bg-gradient-to-r from-amber-300 to-amber-400 text-[#050a18] text-sm font-bold rounded-xl transition-all cursor-pointer"
              >
                {authSubmitting ? 'Verifying...' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const pendingList = overview?.pending || [];
  const communityList = overview?.communityQuestions || [];
  const categories = overview?.categories || [];
  const globalStats = overview?.globalStats;

  const filteredTopics = (overview?.topicStats || []).filter((t) => {
    if (topicCatFilter !== 'all' && t.category !== topicCatFilter) return false;
    const q = topicSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.subtitle.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-sky-400/25 bg-[#0b132b] hover:border-amber-400/50 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
              GNOSIS · Command Console
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-amber-300" aria-hidden="true" />
              <span>Admin Dashboard</span>
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSetAdminToken('')}
          className="min-h-[44px] px-4 py-2 bg-[#0b132b] hover:bg-[#132046] border border-sky-400/30 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-amber-300" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#070d1f] border border-sky-400/25 rounded-xl w-fit max-w-full overflow-x-auto">
        {(
          [
            { id: 'stats', label: 'Stats & Categories' },
            { id: 'topics', label: `Topics & Questions (${overview?.topicStats.length || 0})` },
            { id: 'pending', label: `Pending Review (${pendingList.length})` },
            { id: 'approved', label: `Community (${communityList.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-all ${
              activeTab === tab.id
                ? 'bg-amber-400 text-[#050a18] font-bold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {actionError && (
        <div
          role="alert"
          className="bg-rose-950/70 border border-rose-400/40 text-rose-200 text-sm rounded-xl px-4 py-3"
        >
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="bg-emerald-950/60 border border-emerald-400/40 text-emerald-100 text-sm rounded-xl px-4 py-3"
        >
          {actionSuccess}
        </div>
      )}

      {loadingOverview ? (
        <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center text-sm text-slate-300">
          Loading GNOSIS admin console...
        </div>
      ) : (
        <>
          {/* STATS & CATEGORIES TAB */}
          {activeTab === 'stats' && globalStats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">Total Questions</div>
                  <div className="font-mono text-2xl font-bold text-amber-300 tabular-nums mt-1">
                    {globalStats.totalQuestions.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">Total Topics</div>
                  <div className="font-mono text-2xl font-bold text-sky-300 tabular-nums mt-1">
                    {globalStats.totalTopics}
                  </div>
                </div>
                <div className="bg-[#0b132b] border border-emerald-400/25 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">Easy Qs</div>
                  <div className="font-mono text-2xl font-bold text-emerald-300 tabular-nums mt-1">
                    {globalStats.totalEasy}
                  </div>
                </div>
                <div className="bg-[#0b132b] border border-amber-400/25 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">Medium Qs</div>
                  <div className="font-mono text-2xl font-bold text-amber-200 tabular-nums mt-1">
                    {globalStats.totalMedium}
                  </div>
                </div>
                <div className="bg-[#0b132b] border border-rose-400/25 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">Hard Qs</div>
                  <div className="font-mono text-2xl font-bold text-rose-300 tabular-nums mt-1">
                    {globalStats.totalHard}
                  </div>
                </div>
                <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">Pending Queue</div>
                  <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                    {globalStats.pendingCount}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Category Breakdown */}
                <div className="lg:col-span-7 bg-[#0b132b] border border-sky-400/25 rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-amber-300" aria-hidden="true" />
                    <span>Category-Wise Question Bank Statistics</span>
                  </h2>
                  <div className="divide-y divide-sky-400/15">
                    {categories.map((c) => {
                      const stat = globalStats.byCategory[c.id] || { topics: 0, questions: 0 };
                      return (
                        <div
                          key={c.id}
                          className="py-3 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white flex items-center gap-2">
                              <span>{c.title}</span>
                              {c.isCustom && (
                                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30">
                                  Custom
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 truncate">{c.description}</div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right font-mono text-xs">
                              <div className="text-sky-300">{stat.topics} topics</div>
                              <div className="text-amber-300 font-bold">
                                {stat.questions.toLocaleString()} Qs
                              </div>
                            </div>
                            {c.isCustom && (
                              <button
                                type="button"
                                disabled={actionBusyId === c.id}
                                onClick={() => handleDeleteCategory(c.id)}
                                className="p-2 text-rose-300 hover:bg-rose-500/20 rounded-lg cursor-pointer"
                                title="Delete custom category"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Add Category Form */}
                <form
                  onSubmit={handleCreateCategory}
                  className="lg:col-span-5 bg-[#0b132b] border border-amber-400/30 rounded-2xl p-6 space-y-4 h-fit"
                >
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <FolderPlus className="w-5 h-5 text-amber-300" aria-hidden="true" />
                    <span>Add New Category</span>
                  </h2>
                  <p className="text-xs text-slate-300">
                    Create an entire new quiz category (e.g., Literature, Coding, Mythology) to
                    appear on the GNOSIS Home Page.
                  </p>
                  <div>
                    <label
                      htmlFor="admin-cat-title"
                      className="block text-xs font-semibold text-slate-300 mb-1"
                    >
                      Category Name
                    </label>
                    <input
                      id="admin-cat-title"
                      type="text"
                      required
                      maxLength={40}
                      placeholder="e.g. Coding & Algorithms"
                      value={newCatTitle}
                      onChange={(e) => setNewCatTitle(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-cat-desc"
                      className="block text-xs font-semibold text-slate-300 mb-1"
                    >
                      Description
                    </label>
                    <input
                      id="admin-cat-desc"
                      type="text"
                      maxLength={140}
                      placeholder="Short overview shown on the home card..."
                      value={newCatDesc}
                      onChange={(e) => setNewCatDesc(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actionBusyId === 'new-cat'}
                    className="w-full min-h-[44px] px-4 py-2 bg-gradient-to-r from-amber-300 to-amber-400 text-[#050a18] text-sm font-bold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Create Category</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TOPICS & QUESTIONS MANAGER TAB */}
          {activeTab === 'topics' && (
            <div className="space-y-5">
              {/* Top Controls + Add Topic toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter topics by category"
                    value={topicCatFilter}
                    onChange={(e) => setTopicCatFilter(e.target.value)}
                    className="min-h-[42px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      placeholder="Search topic or language..."
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      className="min-h-[42px] pl-10 pr-4 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddTopic((prev) => !prev)}
                  className="min-h-[42px] px-4 py-2 bg-gradient-to-r from-amber-300 to-amber-400 text-[#050a18] text-sm font-bold rounded-xl inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{showAddTopic ? 'Close New Topic Form' : 'Add New Topic / Language'}</span>
                </button>
              </div>

              {/* Create New Topic Form */}
              {showAddTopic && (
                <form
                  onSubmit={handleCreateTopic}
                  className="bg-[#0b132b] border border-amber-400/35 rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold text-white">
                    Add New Topic (Movie Language, Genre, Game, GK, or Custom)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Category
                      </label>
                      <select
                        value={newTopicCategory}
                        onChange={(e) => setNewTopicCategory(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Topic Title
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        placeholder="e.g. Polish Cinema or Elden Ring"
                        value={newTopicTitle}
                        onChange={(e) => setNewTopicTitle(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Group Tag
                      </label>
                      <select
                        value={newTopicGroup}
                        onChange={(e) =>
                          setNewTopicGroup(e.target.value as NonNullable<TopicDefinition['group']>)
                        }
                        className="w-full min-h-[42px] px-3 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                      >
                        <option value="language">Movie Language</option>
                        <option value="genre">Movie Genre</option>
                        <option value="physical">Physical Game</option>
                        <option value="online">Online Game</option>
                        <option value="core">Core / General</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Target Question Count
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={500}
                        value={newTopicTarget}
                        onChange={(e) => setNewTopicTarget(Number(e.target.value) || 50)}
                        className="w-full min-h-[42px] px-3 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Subtitle / Description
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      placeholder="Short summary of this topic..."
                      value={newTopicSubtitle}
                      onChange={(e) => setNewTopicSubtitle(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actionBusyId === 'new-topic'}
                    className="min-h-[42px] px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#041f16] text-sm font-bold rounded-xl cursor-pointer"
                  >
                    Create Topic
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Pane: Topic List */}
                <div className="lg:col-span-5 bg-[#0b132b] border border-sky-400/25 rounded-2xl divide-y divide-sky-400/15 max-h-[640px] overflow-y-auto">
                  {filteredTopics.map((t) => (
                    <div
                      key={t.id}
                      className={`p-3.5 space-y-2 ${
                        inspectedTopic?.id === t.id ? 'bg-amber-400/10' : ''
                      }`}
                    >
                      {editingTopicId === t.id ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editTopicTitle}
                            onChange={(e) => setEditTopicTitle(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#070d1f] border border-sky-400/30 rounded-lg text-sm text-white"
                          />
                          <input
                            type="text"
                            value={editTopicSubtitle}
                            onChange={(e) => setEditTopicSubtitle(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#070d1f] border border-sky-400/30 rounded-lg text-xs text-white"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveTopic(t.id)}
                              className="px-3 py-1 bg-emerald-500 text-[#041f16] text-xs font-bold rounded-lg cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTopicId(null)}
                              className="px-3 py-1 bg-slate-800 text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleInspectTopic(t)}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="text-sm font-semibold text-white truncate">
                              {t.title}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {t.subtitle} ·{' '}
                              <span className="font-mono text-amber-300">
                                {t.activeCount} Qs
                              </span>{' '}
                              (E:{t.easyCount}/M:{t.mediumCount}/H:{t.hardCount})
                            </div>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditTopic(t)}
                              className="p-2 text-sky-300 hover:bg-sky-500/15 rounded-lg cursor-pointer"
                              title="Edit topic"
                            >
                              <Edit3 className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={actionBusyId === t.id}
                              onClick={() => handleDeleteTopic(t.id)}
                              className="p-2 text-rose-300 hover:bg-rose-500/15 rounded-lg cursor-pointer"
                              title="Delete topic"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Right Pane: Topic Questions Inspector + Add/Edit Question */}
                <div className="lg:col-span-7">
                  {!inspectedTopic ? (
                    <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center text-sm text-slate-300">
                      Select any topic on the left to add, edit, or delete questions.
                    </div>
                  ) : loadingTopicQs ? (
                    <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center text-sm text-slate-300">
                      Loading questions in {inspectedTopic.title}...
                    </div>
                  ) : (
                    <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-5 space-y-4 max-h-[640px] overflow-y-auto">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sky-400/15">
                        <div>
                          <h3 className="font-display text-lg font-bold text-white">
                            {inspectedTopic.title}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {inspectedTopic.subtitle} · {inspectedQuestions.length} active questions
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddQuestion((p) => !p)}
                          className="min-h-[38px] px-3.5 py-1.5 bg-amber-400 text-[#050a18] text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{showAddQuestion ? 'Cancel Add' : 'Add Question'}</span>
                        </button>
                      </div>

                      {/* Add Question Inline Form */}
                      {showAddQuestion && (
                        <form
                          onSubmit={handleCreateQuestion}
                          className="bg-[#070d1f] border border-amber-400/35 rounded-xl p-4 space-y-3"
                        >
                          <div className="text-xs font-bold text-amber-300 uppercase">
                            Add New Question to {inspectedTopic.title}
                          </div>
                          <textarea
                            rows={2}
                            required
                            placeholder="Enter question..."
                            value={newQText}
                            onChange={(e) => setNewQText(e.target.value)}
                            className="w-full px-3 py-2 bg-[#0b132b] border border-sky-400/25 rounded-lg text-sm text-white"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {([0, 1, 2, 3] as const).map((idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name="adminNewCorrect"
                                  checked={newQCorrect === idx}
                                  onChange={() => setNewQCorrect(idx)}
                                  className="accent-amber-400"
                                  title={`Mark Option ${LETTERS[idx]} correct`}
                                />
                                <input
                                  type="text"
                                  required
                                  placeholder={`Option ${LETTERS[idx]}`}
                                  value={newQOptions[idx]}
                                  onChange={(e) => {
                                    const copy = [...newQOptions] as [string, string, string, string];
                                    copy[idx] = e.target.value;
                                    setNewQOptions(copy);
                                  }}
                                  className="flex-1 px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                                />
                              </div>
                            ))}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                              value={newQDiff}
                              onChange={(e) => setNewQDiff(e.target.value as DifficultyLevel)}
                              className="px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                            >
                              <option value="easy">Easy</option>
                              <option value="medium">Medium</option>
                              <option value="hard">Hard</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Optional Date Tag (e.g. Feb 2025)"
                              value={newQDateTag}
                              onChange={(e) => setNewQDateTag(e.target.value)}
                              className="px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="Explanation (shown after answer)..."
                            value={newQExpl}
                            onChange={(e) => setNewQExpl(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                          />
                          <button
                            type="submit"
                            disabled={actionBusyId === 'new-question'}
                            className="px-4 py-2 bg-emerald-500 text-[#041f16] text-xs font-bold rounded-lg cursor-pointer"
                          >
                            Publish Question
                          </button>
                        </form>
                      )}

                      {inspectedQuestions.length === 0 ? (
                        <p className="text-sm text-slate-300">No questions in this topic yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {inspectedQuestions.map((q, idx) => (
                            <div
                              key={q.id}
                              className="bg-[#070d1f] border border-sky-400/20 rounded-xl p-4 space-y-2.5"
                            >
                              {editingQuestionId === q.id ? (
                                <div className="space-y-2.5">
                                  <textarea
                                    rows={2}
                                    value={editQText}
                                    onChange={(e) => setEditQText(e.target.value)}
                                    className="w-full px-3 py-2 bg-[#0b132b] border border-amber-400/40 rounded-lg text-sm text-white"
                                  />
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {([0, 1, 2, 3] as const).map((oIdx) => (
                                      <div key={oIdx} className="flex items-center gap-2">
                                        <input
                                          type="radio"
                                          name={`editCorrect_${q.id}`}
                                          checked={editQCorrect === oIdx}
                                          onChange={() => setEditQCorrect(oIdx)}
                                          className="accent-amber-400"
                                        />
                                        <input
                                          type="text"
                                          value={editQOptions[oIdx]}
                                          onChange={(e) => {
                                            const copy = [...editQOptions] as [
                                              string,
                                              string,
                                              string,
                                              string,
                                            ];
                                            copy[oIdx] = e.target.value;
                                            setEditQOptions(copy);
                                          }}
                                          className="flex-1 px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <select
                                      value={editQDiff}
                                      onChange={(e) =>
                                        setEditQDiff(e.target.value as DifficultyLevel)
                                      }
                                      className="px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                                    >
                                      <option value="easy">Easy</option>
                                      <option value="medium">Medium</option>
                                      <option value="hard">Hard</option>
                                    </select>
                                    <input
                                      type="text"
                                      placeholder="Optional Date Tag"
                                      value={editQDateTag}
                                      onChange={(e) => setEditQDateTag(e.target.value)}
                                      className="px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Explanation..."
                                    value={editQExpl}
                                    onChange={(e) => setEditQExpl(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-[#0b132b] border border-sky-400/25 rounded-lg text-xs text-white"
                                  />
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={actionBusyId === q.id}
                                      onClick={() => handleSaveQuestion(q.id)}
                                      className="px-3.5 py-1.5 bg-emerald-500 text-[#041f16] text-xs font-bold rounded-lg cursor-pointer"
                                    >
                                      Save Changes
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingQuestionId(null)}
                                      className="px-3.5 py-1.5 bg-slate-800 text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-start justify-between gap-3">
                                    <p className="text-sm font-semibold text-white">
                                      {idx + 1}. {q.question}
                                    </p>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => startEditQuestion(q)}
                                        className="min-h-[32px] px-2.5 py-1 text-xs font-semibold text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={actionBusyId === q.id}
                                        onClick={() => handleDeleteQuestion(q.id)}
                                        className="min-h-[32px] px-2.5 py-1 text-xs font-semibold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  </div>
                                  <div className="text-xs text-slate-300">
                                    <span className="text-emerald-300 font-semibold">
                                      Answer: {LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                                    </span>{' '}
                                    · <span className="uppercase font-mono">{q.difficulty}</span>
                                    {q.dateTag ? ` · ${q.dateTag}` : ''} ·{' '}
                                    {q.source === 'community' ? 'Community' : 'Built-in'}
                                  </div>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PENDING SUBMISSIONS TAB */}
          {activeTab === 'pending' && (
            <div className="space-y-4">
              {pendingList.length === 0 ? (
                <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center space-y-1">
                  <p className="font-display text-lg font-bold text-white">No pending questions</p>
                  <p className="text-sm text-slate-300">
                    New questions submitted by players will appear here for review.
                  </p>
                </div>
              ) : (
                pendingList.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-semibold text-amber-300">
                        {sub.topicLabel} · <span className="uppercase">{sub.difficulty || 'medium'}</span>
                      </span>
                      <span>
                        Submitted by {sub.submittedBy} ·{' '}
                        {new Date(sub.submittedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="font-display text-lg font-bold text-white">{sub.question}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {sub.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className={`px-3.5 py-2.5 rounded-xl border text-sm flex items-center gap-2 ${
                            idx === sub.correctIndex
                              ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-100 font-semibold'
                              : 'bg-[#070d1f] border-sky-400/20 text-slate-300'
                          }`}
                        >
                          <span className="font-mono text-xs font-bold">{LETTERS[idx]}.</span>
                          <span>{opt}</span>
                          {idx === sub.correctIndex && (
                            <span className="ml-auto text-xs text-emerald-300">Correct</span>
                          )}
                        </div>
                      ))}
                    </div>

                    {sub.explanation && (
                      <p className="text-xs text-sky-200">Explanation: {sub.explanation}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-sky-400/15">
                      <button
                        type="button"
                        disabled={actionBusyId === sub.id}
                        onClick={() => handleApprove(sub.id)}
                        className="min-h-[44px] px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#041f16] text-sm font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Approve &amp; Publish</span>
                      </button>

                      <button
                        type="button"
                        disabled={actionBusyId === sub.id}
                        onClick={() => handleReject(sub.id)}
                        className="min-h-[44px] px-4 py-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/40 text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* APPROVED COMMUNITY QUESTIONS TAB */}
          {activeTab === 'approved' && (
            <div className="space-y-4">
              {communityList.length === 0 ? (
                <div className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-8 text-center space-y-1">
                  <p className="font-display text-lg font-bold text-white">
                    No approved community questions yet
                  </p>
                  <p className="text-sm text-slate-300">
                    Approved player submissions appear here and inside their target quiz topics.
                  </p>
                </div>
              ) : (
                communityList.map((q) => (
                  <div
                    key={q.id}
                    className="bg-[#0b132b] border border-sky-400/25 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs font-medium text-amber-300">
                          {q.topicSubtitle} · {q.topicTitle} ·{' '}
                          <span className="uppercase">{q.difficulty}</span>
                        </div>
                        <p className="font-semibold text-white mt-1">{q.question}</p>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusyId === q.id}
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                      {q.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className={`px-3 py-2 rounded-lg border ${
                            idx === q.correctIndex
                              ? 'bg-emerald-500/15 border-emerald-400/40 font-semibold text-emerald-100'
                              : 'bg-[#070d1f] border-sky-400/20'
                          }`}
                        >
                          {LETTERS[idx]}. {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
