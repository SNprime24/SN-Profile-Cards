// The stats.json schema and its types. docs/stats-schema.md describes the same fields.

import {
  amount,
  array,
  count,
  date,
  datetime,
  findProblems,
  flag,
  type Infer,
  integer,
  nullable,
  object,
  oneOf,
  optional,
  parse,
  type Spec,
  text,
} from '../spec/index.ts';

export const SCHEMA_VERSION = 1;
export const PLATFORMS = ['github', 'leetcode', 'codeforces', 'codechef'] as const;
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const;

const streak = object({ length: count, start: nullable(date), end: nullable(date) });

const github = object({
  name: nullable(text),
  followers: count,
  publicRepos: count,
  totalStars: count,
  totalCommits: count,
  totalPullRequests: count,
  totalIssues: count,
  contributions: object({
    total: count,
    currentStreak: streak,
    longestStreak: streak,
    calendar: array(object({ date, count })),
    years: array(object({ year: count, total: count })),
  }),
  topRepos: array(
    object({
      name: text,
      description: nullable(text),
      stars: count,
      forks: count,
      language: nullable(text),
      languageColor: nullable(text),
    }),
  ),
  languages: array(object({ name: text, color: nullable(text), percent: amount })),
});

const problemCounts = object({ all: count, easy: count, medium: count, hard: count });

const leetcode = object({
  ranking: nullable(count),
  solved: problemCounts,
  totals: problemCounts,
  recent: array(
    object({ title: text, slug: text, difficulty: oneOf(DIFFICULTIES), date: datetime }),
  ),
  contest: nullable(
    object({
      rating: amount,
      globalRanking: count,
      attended: count,
      topPercentage: amount,
      badge: nullable(text),
    }),
  ),
  history: array(object({ name: text, date, rating: amount, ranking: count })),
});

const codeforces = object({
  // A Codeforces rating can be less than 0.
  rating: nullable(integer),
  maxRating: nullable(integer),
  rank: nullable(text),
  maxRank: nullable(text),
  contests: count,
  history: array(object({ contestId: count, name: text, date, rating: integer, place: count })),
  solved: object({ total: count, byDifficulty: array(object({ difficulty: count, count })) }),
});

const codechef = object({
  rating: nullable(count),
  highestRating: nullable(count),
  stars: count,
  division: nullable(text),
  globalRank: nullable(count),
  countryRank: nullable(count),
  contests: count,
  problemsSolved: count,
  history: array(object({ code: text, name: text, date, rating: count, place: count })),
});

// A platform that was never fetched has no entry.
const platform = <const S extends Spec>(data: S) =>
  optional(object({ username: text, fetchedAt: datetime, stale: flag, data }));

const STATS = object({
  schemaVersion: { type: 'integer', equals: SCHEMA_VERSION },
  generatedAt: datetime,
  platforms: object({
    github: platform(github),
    leetcode: platform(leetcode),
    codeforces: platform(codeforces),
    codechef: platform(codechef),
  }),
});

export type Platform = (typeof PLATFORMS)[number];
export type Difficulty = (typeof DIFFICULTIES)[number];
export type Stats = Infer<typeof STATS>;
export type Platforms = Stats['platforms'];
export type PlatformEntry<P extends Platform> = NonNullable<Platforms[P]>;
export type PlatformData<P extends Platform> = PlatformEntry<P>['data'];
// The part of an entry that a card shows.
export type CardEntry<P extends Platform> = Pick<PlatformEntry<P>, 'username' | 'data'>;

export const isPlatform = (name: string): name is Platform =>
  PLATFORMS.some((known) => known === name);

// Returns the list of problems in a stats object. An empty list means that it is valid.
export const validateStats = (stats: unknown): string[] => findProblems(stats, STATS);

// Returns the stats with their type, or gives an error with all problems.
export const parseStats = (stats: unknown, message = 'stats.json is not valid'): Stats =>
  parse(stats, STATS, message);
