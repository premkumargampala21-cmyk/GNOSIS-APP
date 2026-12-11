import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import {
  BTECH_BRANCHES,
  BTECH_YEARS,
  INTERMEDIATE_YEARS,
  SCHOOL_CLASSES,
} from '../data/taxonomy.ts';
import { validateQuestionInput } from '../data/questionBank.ts';
import { submitQuestion } from '../services/api.ts';
import type {
  BTechBranchId,
  CategoryDefinition,
  DifficultyLevel,
  MainCategoryId,
  SubjectTrackId,
  TopicDefinition,
} from '../types/quiz.ts';

interface SubmitQuestionViewProps {
  categories: CategoryDefinition[];
  allTopics: TopicDefinition[];
  initialTopic?: TopicDefinition | null;
  onBack: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function SubmitQuestionView({
  categories,
  allTopics,
  initialTopic,
  onBack,
}: SubmitQuestionViewProps) {
  const [category, setCategory] = useState<MainCategoryId>(
    initialTopic?.category || 'subject-knowledge'
  );
  const [subjectTrack, setSubjectTrack] = useState<SubjectTrackId>(
    initialTopic?.track || 'school'
  );
  const [schoolClass, setSchoolClass] = useState<string>(
    initialTopic?.track === 'school' && initialTopic.levelLabel ? initialTopic.levelLabel : 'Class 1'
  );
  const [interYear, setInterYear] = useState<string>(
    initialTopic?.track === 'intermediate' && initialTopic.levelLabel
      ? initialTopic.levelLabel
      : '1st Year'
  );
  const [btechYear, setBtechYear] = useState<string>(
    initialTopic?.track === 'btech' && initialTopic.levelLabel
      ? initialTopic.levelLabel
      : '1st Year'
  );
  const [btechBranch, setBtechBranch] = useState<BTechBranchId>(initialTopic?.branch || 'CSE');

  const [topicId, setTopicId] = useState<string>(initialTopic?.id || '');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [submittedBy, setSubmittedBy] = useState('');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [explanation, setExplanation] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const availableTopics = allTopics.filter((t) => {
    if (t.category !== category) return false;
    if (category !== 'subject-knowledge') return true;
    if (t.track !== subjectTrack) return false;
    if (subjectTrack === 'school') return t.levelLabel === schoolClass;
    if (subjectTrack === 'intermediate') return t.levelLabel === interYear;
    return t.levelLabel === btechYear && t.branch === btechBranch;
  });

  useEffect(() => {
    if (initialTopic && initialTopic.category === category) {
      if (availableTopics.some((t) => t.id === initialTopic.id)) {
        setTopicId(initialTopic.id);
        return;
      }
    }
    if (!availableTopics.some((t) => t.id === topicId)) {
      setTopicId(availableTopics[0]?.id || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, subjectTrack, schoolClass, interYear, btechYear, btechBranch, allTopics.length]);

  const handleOptionChange = (idx: 0 | 1 | 2 | 3, value: string) => {
    const next = [...options] as [string, string, string, string];
    next[idx] = value;
    setOptions(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const chosenTopic = availableTopics.find((t) => t.id === topicId);
    if (!chosenTopic) {
      setError('Please select a valid topic.');
      return;
    }

    const validationErr = validateQuestionInput(question, options, correctIndex);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitQuestion({
        category,
        topicId: chosenTopic.id,
        topicLabel: `${chosenTopic.subtitle} — ${chosenTopic.title}`,
        question: question.trim(),
        options: options.map((o) => o.trim()) as [string, string, string, string],
        correctIndex,
        difficulty,
        explanation: explanation.trim() || undefined,
        submittedBy: submittedBy.trim() || 'Arena Contributor',
      });
      setSuccessMsg(res.message);
      setQuestion('');
      setOptions(['', '', '', '']);
      setCorrectIndex(0);
      setExplanation('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit question.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-300 min-h-[44px] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Home</span>
      </button>

      <div className="bg-[#0b132b]/95 border border-sky-400/25 rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        <div className="space-y-1">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
            Contribute to GNOSIS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Submit Your Question
          </h1>
          <p className="text-sm text-slate-300">
            Add an accurate question with 4 options and difficulty level. All submissions remain
            pending until reviewed by an admin.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Category + Difficulty Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="submit-category"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Category
              </label>
              <select
                id="submit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as MainCategoryId)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="submit-difficulty"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Difficulty Level
              </label>
              <select
                id="submit-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Subject Knowledge Sub-filters */}
          {category === 'subject-knowledge' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#070d1f] border border-sky-400/20 rounded-xl p-4">
              <div>
                <label
                  htmlFor="submit-track"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Academic Level
                </label>
                <select
                  id="submit-track"
                  value={subjectTrack}
                  onChange={(e) => setSubjectTrack(e.target.value as SubjectTrackId)}
                  className="w-full min-h-[44px] px-3 py-2 bg-[#0b132b] border border-sky-400/25 rounded-xl text-sm text-white"
                >
                  <option value="school">School (Classes 1–10)</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="btech">B.Tech</option>
                </select>
              </div>

              {subjectTrack === 'school' && (
                <div>
                  <label
                    htmlFor="submit-class"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    Class
                  </label>
                  <select
                    id="submit-class"
                    value={schoolClass}
                    onChange={(e) => setSchoolClass(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#0b132b] border border-sky-400/25 rounded-xl text-sm text-white"
                  >
                    {SCHOOL_CLASSES.map((c) => (
                      <option key={c.id} value={c.label}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {subjectTrack === 'intermediate' && (
                <div>
                  <label
                    htmlFor="submit-inter-year"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    Year
                  </label>
                  <select
                    id="submit-inter-year"
                    value={interYear}
                    onChange={(e) => setInterYear(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#0b132b] border border-sky-400/25 rounded-xl text-sm text-white"
                  >
                    {INTERMEDIATE_YEARS.map((y) => (
                      <option key={y.id} value={y.label}>
                        {y.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {subjectTrack === 'btech' && (
                <>
                  <div>
                    <label
                      htmlFor="submit-btech-year"
                      className="block text-xs font-semibold text-slate-300 mb-1"
                    >
                      B.Tech Year
                    </label>
                    <select
                      id="submit-btech-year"
                      value={btechYear}
                      onChange={(e) => setBtechYear(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 bg-[#0b132b] border border-sky-400/25 rounded-xl text-sm text-white"
                    >
                      {BTECH_YEARS.map((y) => (
                        <option key={y.id} value={y.label}>
                          {y.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="submit-btech-branch"
                      className="block text-xs font-semibold text-slate-300 mb-1"
                    >
                      Branch
                    </label>
                    <select
                      id="submit-btech-branch"
                      value={btechBranch}
                      onChange={(e) => setBtechBranch(e.target.value as BTechBranchId)}
                      className="w-full min-h-[44px] px-3 py-2 bg-[#0b132b] border border-sky-400/25 rounded-xl text-sm text-white"
                    >
                      {BTECH_BRANCHES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Topic Selection */}
          <div>
            <label
              htmlFor="submit-topic"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Topic / Subject
            </label>
            <select
              id="submit-topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {availableTopics.length === 0 ? (
                <option value="">No topics available in this category yet</option>
              ) : (
                availableTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} {t.isCustom ? '(Custom)' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Contributor Name */}
          <div>
            <label
              htmlFor="submit-author"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Your Name (optional)
            </label>
            <input
              id="submit-author"
              type="text"
              maxLength={40}
              placeholder="e.g. Ananya (CSE 2nd Year)"
              value={submittedBy}
              onChange={(e) => setSubmittedBy(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {/* Question Text */}
          <div>
            <label
              htmlFor="submit-question-text"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Question
            </label>
            <textarea
              id="submit-question-text"
              rows={3}
              required
              maxLength={350}
              placeholder="Enter a clear, accurate question..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {/* 4 Options + Correct Answer Selector */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold text-slate-300">
              Four Answer Options (select the correct answer radio button)
            </span>
            {([0, 1, 2, 3] as const).map((idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <label className="flex items-center gap-2 min-h-[44px] px-3 bg-[#070d1f] border border-sky-400/25 rounded-xl cursor-pointer shrink-0">
                  <input
                    type="radio"
                    name="correctAnswer"
                    checked={correctIndex === idx}
                    onChange={() => setCorrectIndex(idx)}
                    className="w-4 h-4 accent-amber-400"
                  />
                  <span className="font-mono text-xs font-bold text-amber-300">
                    {LETTERS[idx]}
                  </span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  aria-label={`Option ${LETTERS[idx]}`}
                  placeholder={`Option ${LETTERS[idx]}`}
                  value={options[idx]}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  className="flex-1 min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            ))}
          </div>

          {/* Explanation */}
          <div>
            <label
              htmlFor="submit-explanation"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Brief Explanation (optional — shown after answering)
            </label>
            <input
              id="submit-explanation"
              type="text"
              maxLength={260}
              placeholder="e.g. Why this answer is correct..."
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#070d1f] border border-sky-400/30 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="bg-rose-950/70 border border-rose-400/40 text-rose-200 text-sm rounded-xl px-4 py-3"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="bg-emerald-950/60 border border-emerald-400/40 text-emerald-100 text-sm rounded-xl px-4 py-3 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || availableTopics.length === 0}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:brightness-105 disabled:opacity-50 text-[#050a18] text-sm font-bold rounded-xl transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Submitting...' : 'Submit for Admin Review'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
