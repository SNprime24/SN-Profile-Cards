// Tests the CodeChef fetcher with a saved profile page. It makes no network calls.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.ts';
import { fetchCodechef, PageChangedError, parseProfile } from '../src/fetchers/codechef.ts';
import type { Fetch } from '../src/fetchers/index.ts';
import { itemAt } from '../src/shared/index.ts';
import { type Answer, give, noWait, readText } from './helpers/samples.ts';

const page = readText('test/fixtures/codechef/profile.html');

// A page that has the change, and fails when the change does not apply.
function changed(from: string, to: string): string {
  assert.ok(page.includes(from), `the sample page has no ${from}`);
  return page.replace(from, to);
}

// A user with no rated contests: the page has no rating block and no ranks.
const ratingBlock = page.slice(
  page.indexOf('<div class="rating-header'),
  page.indexOf('<div id="rating-block-dsa'),
);
const unrated = changed(ratingBlock, '')
  .replace(/var all_rating = \[.*\];/, 'var all_rating = [];')
  .replace('Contests (4)', 'Contests (0)');

// A fake site that gives the answers in order.
function fakeSite(...answers: readonly Answer[]) {
  const calls: { url: string; redirect: string | undefined }[] = [];
  const fetch: Fetch = (url, { redirect }) => {
    calls.push({ url, redirect });
    return give(itemAt(answers, calls.length - 1));
  };
  return { calls, options: { fetch, wait: noWait } };
}

const contest = (code: string, name: string, date: string, rating: number, place: number) => ({
  code,
  name: `Sample Starters ${name} (Rated)`,
  date,
  rating,
  place,
});

test('the values come from the contest rating block, not from the DSA block', () => {
  assert.deepEqual(parseProfile(page), {
    rating: 1712,
    highestRating: 1748,
    stars: 3,
    division: 'Div 2',
    globalRank: 9120,
    countryRank: 812,
    contests: 4,
    problemsSolved: 151,
    history: [
      contest('SAMPLE01C', '1 Division 3', '2025-02-05', 1420, 5120),
      contest('SAMPLE02C', '2 Division 3', '2025-05-14', 1598, 1340),
      contest('SAMPLE03B', '3 Division 2', '2025-09-03', 1748, 702),
      contest('SAMPLE04B', '4 Division 2', '2026-01-21', 1712, 2210),
    ],
  });
});

test('a user with no rated contests has no rating and no ranks', () => {
  assert.deepEqual(parseProfile(unrated), {
    rating: null,
    highestRating: null,
    stars: 0,
    division: null,
    globalRank: null,
    countryRank: null,
    contests: 0,
    problemsSolved: 151,
    history: [],
  });
});

test('an inactive rank is null', () => {
  const inactive = changed('<strong> 9120 </strong>', '<strong> Inactive </strong>');
  const profile = parseProfile(inactive);
  assert.equal(profile.globalRank, null);
  assert.equal(profile.countryRank, 812);
});

const PAGE_CHANGES: readonly (readonly [what: string, from: string, to: string])[] = [
  ['the rating history', 'var all_rating', 'var ratings'],
  ['the rating history', 'var all_rating = [{', 'var all_rating = [{{'],
  ['a contest in the rating history', '"rating":"1420"', '"rating":"high"'],
  ['a contest in the rating history', '"code":"SAMPLE01C"', '"id":"SAMPLE01C"'],
  ['the number of contests', 'Contests (4)', 'Contests: 4'],
  ['the number of solved problems', 'Total Problems Solved: 151', 'Problems: 151'],
  ['the rating', '<strong>CodeChef Rating</strong>', '<strong>Contest Rating</strong>'],
  ['the rating', 'class="rating-number">', 'class="rating-value">'],
  ['the highest rating', '(Highest Rating 1748)', '(Best 1748)'],
  ['the ranks', 'class="rating-ranks"', 'class="ranks"'],
  ['the global rank', '</a> Global Rank', '</a> World Rank'],
];

for (const [what, from, to] of PAGE_CHANGES) {
  test(`a page with no ${what} (${to}) gives an error, not a wrong value`, () => {
    assert.throws(
      () => parseProfile(changed(from, to)),
      (error) => error instanceof PageChangedError && error.message.includes(what),
    );
  });
}

test('the fetched data agrees with the schema', async () => {
  const { calls, options } = fakeSite(new Response(page));
  const stats = await fetchStats(
    { platforms: { codechef: { username: 'sample user' } } },
    { fetchers: { codechef: (username) => fetchCodechef(username, options) } },
  );
  assert.equal(stats.platforms.codechef?.data.rating, 1712);
  assert.deepEqual(calls, [
    { url: 'https://www.codechef.com/users/sample%20user', redirect: 'manual' },
  ]);
});

test('an unknown user fails at once', async () => {
  const headers = { location: 'https://www.codechef.com/' };
  const { calls, options } = fakeSite(new Response(null, { status: 302, headers }));
  await assert.rejects(fetchCodechef('nobody', options), /user nobody not found/);
  assert.equal(calls.length, 1);
});

test('a server error gets 1 retry', async () => {
  const once = fakeSite(new Response('Bad gateway', { status: 502 }), new Response(page));
  assert.equal((await fetchCodechef('sample_user', once.options)).rating, 1712);
  const twice = fakeSite(new Error('connection reset'), new Error('connection reset'));
  await assert.rejects(
    fetchCodechef('sample_user', twice.options),
    /codechef\.com: connection reset/,
  );
  assert.equal(twice.calls.length, 2);
});

test('a changed page gets no retry', async () => {
  const { calls, options } = fakeSite(new Response('<html>New design</html>'), new Response(page));
  await assert.rejects(fetchCodechef('sample_user', options), PageChangedError);
  assert.equal(calls.length, 1);
});
