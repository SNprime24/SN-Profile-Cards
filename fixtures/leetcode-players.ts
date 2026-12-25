// Invented LeetCode players for the tests: one for each bonsai stage, and 3 contest players.

import { DAY_MS, dateOf, type PlatformData, seededRandom, utcTime } from '../src/shared/index.ts';

type LeetcodeData = PlatformData<'leetcode'>;
type Recent = LeetcodeData['recent'];
type Contest = NonNullable<LeetcodeData['contest']>;

const TOTALS = { all: 3500, easy: 880, medium: 1830, hard: 790 };
const LAST_CONTEST = Date.UTC(2026, 11, 6);
const DAYS_BETWEEN_CONTESTS = 14;

const TWO_SUM: Recent[number] = {
  title: 'Two Sum',
  slug: 'two-sum',
  difficulty: 'Easy',
  date: '2026-12-06T09:15:00Z',
};
const RECENT: Recent = [
  {
    title: 'Median of Two Sorted Arrays',
    slug: 'median-of-two-sorted-arrays',
    difficulty: 'Hard',
    date: '2026-12-10T18:20:00Z',
  },
  {
    title: 'Course Schedule II',
    slug: 'course-schedule-ii',
    difficulty: 'Medium',
    date: '2026-12-09T16:05:00Z',
  },
  TWO_SUM,
];

// A contest every 2 weeks up to 6 Dec 2026, with a trend from `from` to `to`.
function contestHistory(count: number, from: number, to: number): LeetcodeData['history'] {
  const random = seededRandom(count);
  const start = LAST_CONTEST - (count - 1) * DAYS_BETWEEN_CONTESTS * DAY_MS;
  return Array.from({ length: count }, (_, i) => {
    const trend = from + ((to - from) * i) / Math.max(1, count - 1);
    const isLast = i === count - 1;
    return {
      name: `Sample Weekly Contest ${i + 1}`,
      date: dateOf(utcTime(new Date(start + i * DAYS_BETWEEN_CONTESTS * DAY_MS))),
      rating: isLast ? to : Math.round((trend + (random() - 0.5) * 60) * 100) / 100,
      ranking: 300 + Math.floor(random() * 9000),
    };
  });
}

interface PlayerOptions {
  readonly easy: number;
  readonly medium: number;
  readonly hard: number;
  readonly recent?: Recent;
  // `from` is the rating at the start of the history.
  readonly contest?: Contest & { readonly from: number };
}

export function samplePlayer(options: PlayerOptions): LeetcodeData {
  const { easy, medium, hard, recent = RECENT, contest } = options;
  const all = easy + medium + hard;
  const base = {
    ranking: Math.round(4_000_000 / (1 + all / 20)),
    solved: { all, easy, medium, hard },
    totals: TOTALS,
    recent,
  };
  if (!contest) return { ...base, contest: null, history: [] };
  const { from, ...ranking } = contest;
  const history = contestHistory(contest.attended, from, contest.rating);
  return { ...base, contest: ranking, history };
}

// One player for each stage of the bonsai, in the order of the stages.
export const STAGE_PLAYERS = [
  samplePlayer({ easy: 20, medium: 9, hard: 1, recent: [TWO_SUM] }),
  samplePlayer({ easy: 80, medium: 55, hard: 5 }),
  samplePlayer({ easy: 150, medium: 170, hard: 30 }),
  samplePlayer({ easy: 220, medium: 320, hard: 60 }),
  samplePlayer({ easy: 450, medium: 800, hard: 250 }),
];

export const NEW_PLAYER = samplePlayer({ easy: 0, medium: 0, hard: 0, recent: [] });

const contest = (
  attended: number,
  from: number,
  rating: number,
  globalRanking: number,
  topPercentage: number,
  badge: string | null,
) => ({ attended, from, rating, globalRanking, topPercentage, badge });

export const CONTEST_PLAYERS = {
  first: samplePlayer({
    easy: 60,
    medium: 30,
    hard: 2,
    contest: contest(3, 1500, 1452.6, 412000, 61.3, null),
  }),
  knight: samplePlayer({
    easy: 300,
    medium: 500,
    hard: 90,
    contest: contest(60, 1550, 2010.4, 21400, 4.1, 'Knight'),
  }),
  guardian: samplePlayer({
    easy: 450,
    medium: 900,
    hard: 300,
    contest: contest(110, 1600, 2380.9, 3900, 0.82, 'Guardian'),
  }),
};
