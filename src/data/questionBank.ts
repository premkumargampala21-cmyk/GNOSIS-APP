import type { DifficultyLevel, QuizQuestion, RawQuestionTuple, TopicDefinition } from '../types/quiz.ts';
import { BUILTIN_TOPICS } from './taxonomy.ts';
import { MOVIES_TELUGU } from './banks/moviesTelugu.ts';
import { MOVIES_HINDI } from './banks/moviesHindi.ts';
import { MOVIES_ENGLISH } from './banks/moviesEnglish.ts';
import { MOVIES_TAMIL } from './banks/moviesTamil.ts';
import { MOVIES_WORLD_LANGUAGES_A } from './banks/moviesWorldLanguagesA.ts';
import { MOVIES_WORLD_LANGUAGES_B } from './banks/moviesWorldLanguagesB.ts';
import { MOVIES_GENRES_BANK } from './banks/moviesGenres.ts';
import { MOVIES_EXTRA } from './banks/moviesExtra.ts';
import { GAMES_CRICKET } from './banks/gamesCricket.ts';
import { GAMES_FOOTBALL } from './banks/gamesFootball.ts';
import { GAMES_FREE_FIRE } from './banks/gamesFreeFire.ts';
import { GAMES_PHYSICAL_A } from './banks/gamesPhysicalA.ts';
import { GAMES_PHYSICAL_B } from './banks/gamesPhysicalB.ts';
import { SPORTS_NEW_TOPICS } from './banks/sportsTopics.ts';
import { GK_TOPICS_A } from './banks/gkTopicsA.ts';
import { GK_TOPICS_B } from './banks/gkTopicsB.ts';
import { GK_EXTRA } from './banks/gkExtra.ts';
import { SUBJECT_SCHOOL_PRIMARY } from './banks/subjectSchoolPrimary.ts';
import { SUBJECT_SCHOOL_SECONDARY } from './banks/subjectSchoolSecondary.ts';
import { SUBJECT_INTERMEDIATE } from './banks/subjectIntermediate.ts';
import { SUBJECT_BTECH_Y1_Y2 } from './banks/subjectBtechY1Y2.ts';
import { SUBJECT_BTECH_Y3_Y4 } from './banks/subjectBtechY3Y4.ts';

const RAW_BANKS: Record<string, RawQuestionTuple[]> = {
  // Movies (27 Languages + 13 Genres = 40 Topics)
  'movies:telugu': MOVIES_TELUGU,
  'movies:hindi': MOVIES_HINDI,
  'movies:english': MOVIES_ENGLISH,
  'movies:tamil': MOVIES_TAMIL,
  ...MOVIES_WORLD_LANGUAGES_A,
  ...MOVIES_WORLD_LANGUAGES_B,
  ...MOVIES_GENRES_BANK,
  ...MOVIES_EXTRA,

  // Games (Free Fire + 50 Physical Games = 51 Topics)
  'games:free-fire': GAMES_FREE_FIRE,
  'games:cricket': GAMES_CRICKET,
  'games:football': GAMES_FOOTBALL,
  ...GAMES_PHYSICAL_A,
  ...GAMES_PHYSICAL_B,

  // Sports (3 Multi-Sport Championship Arenas)
  ...SPORTS_NEW_TOPICS,

  // General Knowledge (40 Topics)
  ...GK_TOPICS_A,
  ...GK_TOPICS_B,
  ...GK_EXTRA,

  // Subject Knowledge (School 1-10, Intermediate 1-2, B.Tech Y1-Y4)
  ...SUBJECT_SCHOOL_PRIMARY,
  ...SUBJECT_SCHOOL_SECONDARY,
  ...SUBJECT_INTERMEDIATE,
  ...SUBJECT_BTECH_Y1_Y2,
  ...SUBJECT_BTECH_Y3_Y4,
};

// Re-merge movies:english cleanly so moviesEnglish.ts 100-question bank isn't overwritten by empty array
RAW_BANKS['movies:english'] = MOVIES_ENGLISH;

export function normalizeQuestionText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function validateQuestionInput(
  question: string,
  options: readonly string[],
  correctIndex: number
): string | null {
  if (!question || question.trim().length < 5) {
    return 'Question must be at least 5 characters long.';
  }
  if (!Array.isArray(options) || options.length !== 4) {
    return 'Exactly four answer options are required.';
  }
  const trimmedOptions = options.map((opt) => (typeof opt === 'string' ? opt.trim() : ''));
  if (trimmedOptions.some((opt) => opt.length === 0)) {
    return 'All four answer options must be non-empty.';
  }
  const uniqueOpts = new Set(trimmedOptions.map((o) => o.toLowerCase()));
  if (uniqueOpts.size !== 4) {
    return 'All four answer options must be distinct.';
  }
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    return 'Correct answer index must be 0, 1, 2, or 3.';
  }
  return null;
}

const DEFAULT_DIFFICULTIES: readonly DifficultyLevel[] = ['easy', 'medium', 'hard'];

function buildValidatedBuiltinQuestions(): Record<string, QuizQuestion[]> {
  const map: Record<string, QuizQuestion[]> = {};

  for (const [topicId, tuples] of Object.entries(RAW_BANKS)) {
    const seen = new Set<string>();
    const list: QuizQuestion[] = [];

    tuples.forEach((tuple, idx) => {
      const qText = tuple[0];
      const opts = tuple[1];
      const ansIdx = tuple[2];
      const explicitDiff = tuple.length >= 4 ? tuple[3] : undefined;
      const explicitExpl = tuple.length >= 5 ? tuple[4] : undefined;
      const dateTag = tuple.length >= 6 ? tuple[5] : undefined;

      const err = validateQuestionInput(qText, opts, ansIdx);
      if (err) {
        throw new Error(`Invalid built-in question in ${topicId} #${idx + 1}: ${err}`);
      }
      const norm = normalizeQuestionText(qText);
      if (seen.has(norm)) {
        return;
      }
      seen.add(norm);

      const cleanOpts: [string, string, string, string] = [
        opts[0].trim(),
        opts[1].trim(),
        opts[2].trim(),
        opts[3].trim(),
      ];

      const difficulty: DifficultyLevel =
        explicitDiff || DEFAULT_DIFFICULTIES[idx % DEFAULT_DIFFICULTIES.length];

      const explanation =
        explicitExpl && explicitExpl.trim().length > 0
          ? explicitExpl.trim()
          : `The correct answer is "${cleanOpts[ansIdx]}".`;

      list.push({
        id: `builtin:${topicId}:${idx + 1}`,
        topicId,
        question: qText.trim(),
        options: cleanOpts,
        correctIndex: ansIdx,
        difficulty,
        explanation,
        dateTag,
        source: 'builtin',
      });
    });

    map[topicId] = list;
  }

  return map;
}

export const BUILTIN_QUESTIONS_BY_TOPIC: Record<string, QuizQuestion[]> = buildValidatedBuiltinQuestions();

export function getBuiltinTopicMap(): Record<string, TopicDefinition> {
  const out: Record<string, TopicDefinition> = {};
  for (const t of BUILTIN_TOPICS) {
    out[t.id] = t;
  }
  return out;
}
