import { useEffect, useState } from 'react';
import { Award, Trophy, UserCheck, X } from 'lucide-react';
import type { StudentAnalytics, StudentProgressMap } from '../types/quiz.ts';
import { computeAchievements } from '../utils/quizEngine.ts';

interface StudentSyncModalProps {
  isOpen: boolean;
  currentStudentId: string;
  analytics: StudentAnalytics;
  progress: StudentProgressMap;
  onSyncStudentId: (id: string) => Promise<void>;
  onClose: () => void;
}

export function StudentSyncModal({
  isOpen,
  currentStudentId,
  analytics,
  progress,
  onSyncStudentId,
  onClose,
}: StudentSyncModalProps) {
  const [input, setInput] = useState(currentStudentId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setInput(currentStudentId);
  }, [currentStudentId, isOpen]);

  if (!isOpen) return null;

  const achievements = computeAchievements(analytics, progress);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleaned = input.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (cleaned.length > 0 && cleaned.length < 3) {
      setError('Student ID must be at least 3 letters or numbers (or leave blank for local-only).');
      return;
    }
    setSaving(true);
    try {
      await onSyncStudentId(cleaned);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync student profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-sync-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="bg-[#0b132b] border border-amber-400/35 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="student-sync-title" className="font-display text-lg font-bold text-white">
                Sync GNOSIS Progress
              </h2>
              <p className="text-xs text-slate-400">
                Save scores, history &amp; achievements across devices
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Quick Arena Snapshot */}
        <div className="grid grid-cols-3 gap-2.5 bg-[#070d1f] border border-sky-400/20 rounded-xl p-3 text-center">
          <div>
            <div className="font-mono text-lg font-bold text-amber-300 tabular-nums">
              {analytics.totalQuizzesPlayed}
            </div>
            <div className="text-[11px] text-slate-400">Quizzes</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-sky-300 tabular-nums flex items-center justify-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              {analytics.highestPct}%
            </div>
            <div className="text-[11px] text-slate-400">Best Score</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-emerald-300 tabular-nums flex items-center justify-center gap-1">
              <Award className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              {unlockedCount}/{achievements.length}
            </div>
            <div className="text-[11px] text-slate-400">Badges</div>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          Your used-question history and scores save automatically on this device. Enter a
          Student ID or Handle (e.g., <span className="font-mono text-amber-300">23cs105</span>) to
          sync your GNOSIS profile across phones and laptops.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="student-id-input"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Student ID / Arena Handle
            </label>
            <input
              id="student-id-input"
              type="text"
              maxLength={48}
              placeholder="e.g. 23cse105 (leave blank for device-only)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-[#050a18] text-sm font-bold rounded-xl cursor-pointer transition-all"
            >
              {saving ? 'Syncing...' : 'Save & Sync'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
