// Tests the GitHub fetcher with a fake API. It makes no network calls.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.ts';
import { currentStreak, fetchGithub, longestStreak } from '../src/fetchers/github.ts';
import type { Fetch } from '../src/fetchers/index.ts';
import { DAY_MS, dateOf, itemAt, type PlatformData, utcTime } from '../src/shared/index.ts';
import * as spec from '../src/spec/index.ts';
import { type Answer, give, json, noWait } from './helpers/samples.ts';

type Day = PlatformData<'github'>['contributions']['calendar'][number];

const REQUEST = spec.openObject({
  query: spec.text,
  variables: spec.openObject({ cursor: spec.maybe(spec.text) }),
});
const COLOR = '#123456';
const NO_STREAK = { length: 0, start: null, end: null };

// Days from `first`, with the counts in order.
function days(first: string, counts: readonly number[]): Day[] {
  const start = Date.parse(`${first}T00:00:00Z`);
  return counts.map((count, i) => ({
    date: dateOf(utcTime(new Date(start + i * DAY_MS))),
    count,
  }));
}

function weeksOf(list: readonly Day[]) {
  const contributionDays = list.map(({ date, count }) => ({ date, contributionCount: count }));
  const weeks = [];
  for (let i = 0; i < list.length; i += 7) {
    weeks.push({ contributionDays: contributionDays.slice(i, i + 7) });
  }
  return weeks;
}

const repo = (name: string, stars: number, language: string | null) => ({
  name,
  description: language ? `${name} description` : '',
  stargazerCount: stars,
  forkCount: 1,
  pushedAt: '2026-11-01T00:00:00Z',
  primaryLanguage: language ? { name: language, color: COLOR } : null,
  languages: {
    edges: language ? [{ size: stars * 100 + 50, node: { name: language, color: COLOR } }] : [],
  },
});

const LAST_YEAR = days('2025-12-28', [1, 2, 0, 3, 4, 5, 0, 2, 2, 1]);
const YEAR_2025 = days('2025-12-25', [3, 3, 3, 1, 2, 0, 3]);
const YEAR_2026 = days('2026-01-01', [5, 0, 2]);

const PROFILE = {
  name: 'Sample User',
  followers: { totalCount: 12 },
  repositories: {
    totalCount: 4,
    pageInfo: { hasNextPage: true, endCursor: 'page-2' },
    nodes: [repo('compiler', 9, 'C++'), repo('sample-user', 5, 'Markdown')],
  },
  contributionsCollection: {
    contributionYears: [2026, 2025],
    totalCommitContributions: 40,
    totalPullRequestContributions: 6,
    totalIssueContributions: 3,
    contributionCalendar: { totalContributions: 20, weeks: weeksOf(LAST_YEAR) },
  },
};
const PAGE_2 = {
  repositories: {
    totalCount: 4,
    pageInfo: { hasNextPage: false, endCursor: null },
    nodes: [repo('small-tool', 1, 'Shell'), repo('notes', 0, null)],
  },
};
const YEARS = {
  y2025: { contributionCalendar: { weeks: weeksOf(YEAR_2025) } },
  y2026: { contributionCalendar: { weeks: weeksOf(YEAR_2026) } },
};

// A fake API. It uses `answers` in order first, and then the sample user.
function fakeApi(...answers: Answer[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch: Fetch = (url, init) => {
    assert.ok(typeof init.body === 'string');
    const { query, variables } = spec.parse(JSON.parse(init.body), REQUEST, 'wrong request');
    calls.push({ url, init });
    const next = answers.shift();
    if (next) return give(next);
    if (query.includes('y2025:')) return give(json({ data: { user: YEARS } }));
    const user = variables.cursor === 'page-2' ? PAGE_2 : PROFILE;
    return give(json({ data: { user } }));
  };
  return { calls, options: { fetch, wait: noWait, token: 'test-token' } };
}

test('the data comes from the profile, all repo pages and all contribution years', async () => {
  const { calls, options } = fakeApi();
  const { contributions, topRepos, languages, ...counts } = await fetchGithub(
    'sample-user',
    options,
  );
  assert.deepEqual(counts, {
    name: 'Sample User',
    followers: 12,
    publicRepos: 4,
    totalStars: 15,
    totalCommits: 40,
    totalPullRequests: 6,
    totalIssues: 3,
  });
  assert.deepEqual(contributions, {
    total: 20,
    // The last 3 days have 2, 2 and 1.
    currentStreak: { length: 3, start: '2026-01-04', end: '2026-01-06' },
    // From 25 to 28 December in 2025, then 28 and 29 December in the last year.
    longestStreak: { length: 5, start: '2025-12-25', end: '2025-12-29' },
    calendar: LAST_YEAR,
    // Where the year and the last year have the same day, the last year is used:
    // 3+3+3+1+2+0+3 and 4+5+0+2+2+1.
    years: [
      { year: 2025, total: 15 },
      { year: 2026, total: 14 },
    ],
  });
  // The profile repo is left out. An empty description is null.
  const common = { forks: 1, languageColor: COLOR };
  assert.deepEqual(topRepos, [
    { ...common, name: 'compiler', description: 'compiler description', stars: 9, language: 'C++' },
    {
      ...common,
      name: 'small-tool',
      description: 'small-tool description',
      stars: 1,
      language: 'Shell',
    },
    { name: 'notes', description: null, stars: 0, forks: 1, language: null, languageColor: null },
  ]);
  assert.deepEqual(languages, [
    { name: 'C++', color: COLOR, percent: 57.6 },
    { name: 'Markdown', color: COLOR, percent: 33.3 },
    { name: 'Shell', color: COLOR, percent: 9.1 },
  ]);
  assert.equal(calls.length, 3);
  const { url, init } = itemAt(calls, 0);
  assert.equal(new Headers(init.headers).get('Authorization'), 'bearer test-token');
  assert.equal(url, 'https://api.github.com/graphql');
});

test('the fetched data agrees with the schema', async () => {
  const { options } = fakeApi();
  const stats = await fetchStats(
    { github: { username: 'sample-user' } },
    { fetchers: { github: (username) => fetchGithub(username, options) } },
  );
  assert.equal(stats.platforms.github?.data.followers, 12);
});

test('a streak can cross the end of a year', () => {
  const list = days('2025-12-30', [1, 1, 1, 1]);
  const streak = { length: 4, start: '2025-12-30', end: '2026-01-02' };
  assert.deepEqual(currentStreak(list, '2026-01-02'), streak);
  assert.deepEqual(longestStreak(list), streak);
});

test('with no contributions today, the streak can end yesterday', () => {
  const list = days('2026-03-01', [0, 2, 3, 0]);
  const streak = { length: 2, start: '2026-03-02', end: '2026-03-03' };
  assert.deepEqual(currentStreak(list, '2026-03-04'), streak);
});

test('with no contributions today and yesterday, there is no current streak', () => {
  const list = days('2026-03-01', [4, 2, 0, 0]);
  assert.deepEqual(currentStreak(list, '2026-03-04'), NO_STREAK);
  assert.deepEqual(longestStreak(list), { length: 2, start: '2026-03-01', end: '2026-03-02' });
});

test('the current streak does not use the days after today', () => {
  const list = days('2026-03-01', [1, 1, 1, 1]);
  const streak = { length: 2, start: '2026-03-01', end: '2026-03-02' };
  assert.deepEqual(currentStreak(list, '2026-03-02'), streak);
});

test('the first of 2 equal streaks is the longest streak', () => {
  const list = days('2026-03-01', [1, 1, 0, 1, 1]);
  assert.deepEqual(longestStreak(list), { length: 2, start: '2026-03-01', end: '2026-03-02' });
});

test('a missing day breaks a streak', () => {
  const list = [
    { date: '2026-03-01', count: 1 },
    { date: '2026-03-03', count: 1 },
  ];
  assert.equal(longestStreak(list).length, 1);
  assert.equal(currentStreak(list, '2026-03-03').length, 1);
});

test('no contributions at all gives no streak', () => {
  assert.deepEqual(longestStreak([]), NO_STREAK);
  assert.deepEqual(currentStreak([], null), NO_STREAK);
});

test('the fetcher needs a token', async () => {
  const { options } = fakeApi();
  const result = fetchGithub('sample-user', { ...options, token: '' });
  await assert.rejects(result, /set GITHUB_TOKEN/);
});

test('an unknown user fails at once', async () => {
  const errors = [{ type: 'NOT_FOUND', message: 'Could not resolve to a User' }];
  const { calls, options } = fakeApi(json({ data: { user: null }, errors }));
  await assert.rejects(fetchGithub('nobody', options), /user nobody not found/);
  assert.equal(calls.length, 1);
});

test('a token that is not valid fails at once', async () => {
  const { calls, options } = fakeApi(json({ message: 'Bad credentials' }, 401));
  await assert.rejects(fetchGithub('sample-user', options), /token is not valid/);
  assert.equal(calls.length, 1);
});

test('a changed answer fails, and does not give wrong values', async () => {
  const { options } = fakeApi(json({ data: { user: { ...PROFILE, followers: null } } }));
  await assert.rejects(
    fetchGithub('sample-user', options),
    /the answer changed[\s\S]*followers: must not be null/,
  );
});

const RATE_LIMIT = { type: 'RATE_LIMITED', message: 'API rate limit exceeded' };
const TEMPORARY_PROBLEMS: Readonly<Record<string, () => Answer>> = {
  'a rate limit': () => json({ errors: [RATE_LIMIT] }),
  'a server error': () => new Response('Bad gateway', { status: 502 }),
  'a network error': () => new Error('connection reset'),
};

for (const [name, answer] of Object.entries(TEMPORARY_PROBLEMS)) {
  test(`${name} gets 1 retry`, async () => {
    const once = fakeApi(answer());
    assert.equal((await fetchGithub('sample-user', once.options)).followers, 12);
    const twice = fakeApi(answer(), answer());
    await assert.rejects(fetchGithub('sample-user', twice.options), /github\.com/);
    assert.equal(twice.calls.length, 2);
  });
}
