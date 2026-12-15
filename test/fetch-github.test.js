import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.js';
import { currentStreak, fetchGithub, longestStreak } from '../src/fetchers/github.js';

const DAY = 86_400_000;

// Days from `first`, with the counts in order.
function days(first, counts) {
  return counts.map((count, i) => ({ date: new Date(Date.parse(`${first}T00:00:00Z`) + i * DAY).toISOString().slice(0, 10), count }));
}
const calendar = (list) => {
  const weeks = [];
  for (let i = 0; i < list.length; i += 7) weeks.push({ contributionDays: list.slice(i, i + 7).map((d) => ({ date: d.date, contributionCount: d.count })) });
  return { weeks };
};
const repo = (name, stars, language, extra = {}) => ({
  name, description: `${name} description`, stargazerCount: stars, forkCount: 1, pushedAt: '2026-11-01T00:00:00Z',
  primaryLanguage: language ? { name: language, color: '#123456' } : null,
  languages: { edges: language ? [{ size: stars * 100 + 50, node: { name: language, color: '#123456' } }] : [] },
  ...extra,
});

const LAST_YEAR = days('2025-12-28', [1, 2, 0, 3, 4, 5, 0, 2, 2, 1]);
const YEAR_2025 = days('2025-12-25', [3, 3, 3, 1, 2, 0, 3]);

function fakeApi({ user = 'default', answers = [] } = {}) {
  const queries = [];
  const fetch = async (url, init) => {
    const { query, variables } = JSON.parse(init.body);
    queries.push({ url, query, variables, headers: init.headers });
    if (answers.length > 0) {
      const next = answers.shift();
      if (next instanceof Error) throw next;
      if (next instanceof Response) return next;
    }
    const json = (data) => new Response(JSON.stringify(data));
    if (user === null) return json({ data: { user: null }, errors: [{ type: 'NOT_FOUND', message: 'Could not resolve to a User' }] });
    if (query.includes('y2025:')) {
      return json({ data: { user: { y2025: { contributionCalendar: calendar(YEAR_2025) }, y2026: { contributionCalendar: calendar(days('2026-01-01', [5, 0, 2])) } } } });
    }
    if (variables.cursor === 'page-2') {
      return json({ data: { user: { repositories: { totalCount: 4, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [repo('small-tool', 1, 'Shell'), repo('notes', 0, null, { description: '' })] } } } });
    }
    return json({ data: { user: {
      name: 'Sample User',
      followers: { totalCount: 12 },
      repositories: { totalCount: 4, pageInfo: { hasNextPage: true, endCursor: 'page-2' }, nodes: [repo('compiler', 9, 'C++'), repo('sample-user', 5, 'Markdown')] },
      contributionsCollection: {
        contributionYears: [2026, 2025], totalCommitContributions: 40, totalPullRequestContributions: 6, totalIssueContributions: 3,
        contributionCalendar: { totalContributions: 20, ...calendar(LAST_YEAR) },
      },
    } } });
  };
  return { queries, options: { fetch, wait: async () => {}, token: 'test-token' } };
}

test('the data comes from the profile, all repo pages and all contribution years', async () => {
  const { queries, options } = fakeApi();
  const data = await fetchGithub('sample-user', options);
  assert.deepEqual({ ...data, contributions: { ...data.contributions, calendar: data.contributions.calendar.length } }, {
    name: 'Sample User',
    followers: 12,
    publicRepos: 4,
    totalStars: 15,
    totalCommits: 40,
    totalPullRequests: 6,
    totalIssues: 3,
    contributions: {
      total: 20,
      // The last 3 days have 2, 2 and 1.
      currentStreak: { length: 3, start: '2026-01-04', end: '2026-01-06' },
      // From 25 December to 28 December in 2025, then 28 and 29 December in the last year: 2025-12-25 to 2025-12-29.
      longestStreak: { length: 5, start: '2025-12-25', end: '2025-12-29' },
      calendar: 10,
      // Where the year and the last year have the same day, the last year is used: 3+3+3+1+2+0+3 and 4+5+0+2+2+1.
      years: [{ year: 2025, total: 15 }, { year: 2026, total: 14 }],
    },
    // The profile repo is left out. An empty description is null.
    topRepos: [
      { name: 'compiler', description: 'compiler description', stars: 9, forks: 1, language: 'C++', languageColor: '#123456' },
      { name: 'small-tool', description: 'small-tool description', stars: 1, forks: 1, language: 'Shell', languageColor: '#123456' },
      { name: 'notes', description: null, stars: 0, forks: 1, language: null, languageColor: null },
    ],
    languages: [
      { name: 'C++', color: '#123456', percent: 57.6 },
      { name: 'Markdown', color: '#123456', percent: 33.3 },
      { name: 'Shell', color: '#123456', percent: 9.1 },
    ],
  });
  assert.equal(queries.length, 3);
  assert.equal(queries[0].headers.Authorization, 'bearer test-token');
  assert.equal(queries[0].url, 'https://api.github.com/graphql');
});

test('the fetched data agrees with the schema', async () => {
  const { options } = fakeApi();
  const fetchers = { github: (username) => fetchGithub(username, options) };
  const stats = await fetchStats({ github: { username: 'sample-user' } }, { fetchers });
  assert.equal(stats.platforms.github.data.followers, 12);
});

test('a streak can cross the end of a year', () => {
  const list = days('2025-12-30', [1, 1, 1, 1]);
  assert.deepEqual(currentStreak(list, '2026-01-02'), { length: 4, start: '2025-12-30', end: '2026-01-02' });
  assert.deepEqual(longestStreak(list), { length: 4, start: '2025-12-30', end: '2026-01-02' });
});

test('with no contributions today, the streak can end yesterday', () => {
  const list = days('2026-03-01', [0, 2, 3, 0]);
  assert.deepEqual(currentStreak(list, '2026-03-04'), { length: 2, start: '2026-03-02', end: '2026-03-03' });
});

test('with no contributions today and yesterday, there is no current streak', () => {
  const list = days('2026-03-01', [4, 2, 0, 0]);
  assert.deepEqual(currentStreak(list, '2026-03-04'), { length: 0, start: null, end: null });
  assert.deepEqual(longestStreak(list), { length: 2, start: '2026-03-01', end: '2026-03-02' });
});

test('a missing day breaks a streak', () => {
  const list = [{ date: '2026-03-01', count: 1 }, { date: '2026-03-03', count: 1 }];
  assert.equal(longestStreak(list).length, 1);
  assert.equal(currentStreak(list, '2026-03-03').length, 1);
});

test('no contributions at all gives no streak', () => {
  assert.deepEqual(longestStreak([]), { length: 0, start: null, end: null });
  assert.deepEqual(currentStreak([], null), { length: 0, start: null, end: null });
});

test('the fetcher needs a token', async () => {
  const { options } = fakeApi();
  await assert.rejects(fetchGithub('sample-user', { ...options, token: '' }), /set GITHUB_TOKEN/);
});

test('an unknown user fails at once', async () => {
  const { queries, options } = fakeApi({ user: null });
  await assert.rejects(fetchGithub('nobody', options), /user nobody not found/);
  assert.equal(queries.length, 1);
});

test('a token that is not valid fails at once', async () => {
  const { queries, options } = fakeApi({ answers: [new Response('{"message":"Bad credentials"}', { status: 401 })] });
  await assert.rejects(fetchGithub('sample-user', options), /token is not valid/);
  assert.equal(queries.length, 1);
});

for (const [name, answer] of [
  ['a rate limit', () => new Response(JSON.stringify({ errors: [{ type: 'RATE_LIMITED', message: 'API rate limit exceeded' }] }))],
  ['a server error', () => new Response('Bad gateway', { status: 502 })],
  ['a network error', () => new Error('connection reset')],
]) {
  test(`${name} gets 1 retry`, async () => {
    const once = fakeApi({ answers: [answer()] });
    assert.equal((await fetchGithub('sample-user', once.options)).followers, 12);
    const twice = fakeApi({ answers: [answer(), answer()] });
    await assert.rejects(fetchGithub('sample-user', twice.options), /github\.com/);
    assert.equal(twice.queries.length, 2);
  });
}
