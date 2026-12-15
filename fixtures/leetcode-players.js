// Invented LeetCode players for the tests: one for each bonsai stage, and contest players from new to Guardian.

import { seededRandom } from '../src/svg.js';

const TOTALS = { all: 3500, easy: 880, medium: 1830, hard: 790 };
const DAY = 86_400_000;

const RECENT = [
  { title: 'Median of Two Sorted Arrays', slug: 'median-of-two-sorted-arrays', difficulty: 'Hard', date: '2026-12-10T18:20:00Z' },
  { title: 'Course Schedule II', slug: 'course-schedule-ii', difficulty: 'Medium', date: '2026-12-09T16:05:00Z' },
  { title: 'Two Sum', slug: 'two-sum', difficulty: 'Easy', date: '2026-12-06T09:15:00Z' },
];

// A contest every 2 weeks up to 6 Dec 2026, with a trend from `from` to `to`.
export function contestHistory(count, from, to, seed = 5) {
  const random = seededRandom(seed);
  const start = Date.UTC(2026, 11, 6) - (count - 1) * 14 * DAY;
  return Array.from({ length: count }, (_, i) => ({
    name: `Sample Weekly Contest ${i + 1}`,
    date: new Date(start + i * 14 * DAY).toISOString().slice(0, 10),
    rating: i === count - 1 ? to : Math.round((from + ((to - from) * i) / Math.max(1, count - 1) + (random() - 0.5) * 60) * 100) / 100,
    ranking: 300 + Math.floor(random() * 9000),
  }));
}

export function samplePlayer({ easy, medium, hard, recent = RECENT, contest = null }) {
  const history = contest ? contestHistory(contest.attended, contest.from, contest.rating, contest.attended) : [];
  return {
    ranking: Math.round(4_000_000 / (1 + (easy + medium + hard) / 20)),
    solved: { all: easy + medium + hard, easy, medium, hard },
    totals: TOTALS,
    recent,
    contest: contest && { rating: contest.rating, globalRanking: contest.globalRanking, attended: contest.attended, topPercentage: contest.topPercentage, badge: contest.badge ?? null },
    history,
  };
}

// One player for each stage of the bonsai, in the order of the stages.
export const STAGE_PLAYERS = [
  samplePlayer({ easy: 20, medium: 9, hard: 1, recent: RECENT.slice(2) }),
  samplePlayer({ easy: 80, medium: 55, hard: 5 }),
  samplePlayer({ easy: 150, medium: 170, hard: 30 }),
  samplePlayer({ easy: 220, medium: 320, hard: 60 }),
  samplePlayer({ easy: 450, medium: 800, hard: 250 }),
];

export const NEW_PLAYER = samplePlayer({ easy: 0, medium: 0, hard: 0, recent: [] });

export const CONTEST_PLAYERS = {
  first: samplePlayer({ easy: 60, medium: 30, hard: 2, contest: { attended: 3, from: 1500, rating: 1452.6, globalRanking: 412000, topPercentage: 61.3 } }),
  knight: samplePlayer({ easy: 300, medium: 500, hard: 90, contest: { attended: 60, from: 1550, rating: 2010.4, globalRanking: 21400, topPercentage: 4.1, badge: 'Knight' } }),
  guardian: samplePlayer({ easy: 450, medium: 900, hard: 300, contest: { attended: 110, from: 1600, rating: 2380.9, globalRanking: 3900, topPercentage: 0.82, badge: 'Guardian' } }),
};
