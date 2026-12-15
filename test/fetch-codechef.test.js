import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.js';
import { fetchCodechef, PageChangedError, parseProfile } from '../src/fetchers/codechef.js';

const page = readFileSync(new URL('./fixtures/codechef/profile.html', import.meta.url), 'utf8');

// A page that has the change, and fails when the change does not apply.
function changed(from, to) {
  assert.ok(page.includes(from), `the sample page has no ${from}`);
  return page.replace(from, to);
}

// A user with no rated contests: the page has no rating block and no ranks.
const unrated = changed(page.slice(page.indexOf('<div class="rating-header'), page.indexOf('<div id="rating-block-dsa')), '')
  .replace(/var all_rating = \[.*\];/, 'var all_rating = [];').replace('Contests (4)', 'Contests (0)');

function fakeSite(...answers) {
  const urls = [];
  const fetch = async (url, init) => {
    urls.push({ url, redirect: init.redirect });
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return next;
  };
  return { urls, options: { fetch, wait: async () => {} } };
}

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
      { code: 'SAMPLE01C', name: 'Sample Starters 1 Division 3 (Rated)', date: '2025-02-05', rating: 1420, place: 5120 },
      { code: 'SAMPLE02C', name: 'Sample Starters 2 Division 3 (Rated)', date: '2025-05-14', rating: 1598, place: 1340 },
      { code: 'SAMPLE03B', name: 'Sample Starters 3 Division 2 (Rated)', date: '2025-09-03', rating: 1748, place: 702 },
      { code: 'SAMPLE04B', name: 'Sample Starters 4 Division 2 (Rated)', date: '2026-01-21', rating: 1712, place: 2210 },
    ],
  });
});

test('a user with no rated contests has no rating and no ranks', () => {
  assert.deepEqual(parseProfile(unrated), {
    rating: null, highestRating: null, stars: 0, division: null, globalRank: null, countryRank: null, contests: 0, problemsSolved: 151, history: [],
  });
});

test('an inactive rank is null', () => {
  const profile = parseProfile(changed('<strong> 9120 </strong>', '<strong> Inactive </strong>'));
  assert.equal(profile.globalRank, null);
  assert.equal(profile.countryRank, 812);
});

for (const [what, from, to] of [
  ['the rating history', 'var all_rating', 'var ratings'],
  ['the rating history', 'var all_rating = [{', 'var all_rating = [{{'],
  ['a contest in the rating history', '"rating":"1420"', '"rating":"high"'],
  ['the number of contests', 'Contests (4)', 'Contests: 4'],
  ['the number of solved problems', 'Total Problems Solved: 151', 'Problems: 151'],
  ['the rating', '<strong>CodeChef Rating</strong>', '<strong>Contest Rating</strong>'],
  ['the rating', 'class="rating-number">', 'class="rating-value">'],
  ['the highest rating', '(Highest Rating 1748)', '(Best 1748)'],
  ['the ranks', 'class="rating-ranks"', 'class="ranks"'],
  ['the global rank', '</a> Global Rank', '</a> World Rank'],
]) {
  test(`a page with no ${what} (${to}) gives an error, not a wrong value`, () => {
    assert.throws(() => parseProfile(changed(from, to)), (err) => err instanceof PageChangedError && err.message.includes(what));
  });
}

test('the fetched data agrees with the schema', async () => {
  const { urls, options } = fakeSite(new Response(page));
  const fetchers = { codechef: (username) => fetchCodechef(username, options) };
  const stats = await fetchStats({ platforms: { codechef: { username: 'sample user' } } }, { fetchers });
  assert.equal(stats.platforms.codechef.data.rating, 1712);
  assert.deepEqual(urls, [{ url: 'https://www.codechef.com/users/sample%20user', redirect: 'manual' }]);
});

test('an unknown user fails at once', async () => {
  const { urls, options } = fakeSite(new Response(null, { status: 302, headers: { location: 'https://www.codechef.com/' } }));
  await assert.rejects(fetchCodechef('nobody', options), /user nobody not found/);
  assert.equal(urls.length, 1);
});

test('a server error gets 1 retry', async () => {
  const once = fakeSite(new Response('Bad gateway', { status: 502 }), new Response(page));
  assert.equal((await fetchCodechef('sample_user', once.options)).rating, 1712);
  const twice = fakeSite(new Error('connection reset'), new Error('connection reset'));
  await assert.rejects(fetchCodechef('sample_user', twice.options), /codechef\.com: connection reset/);
  assert.equal(twice.urls.length, 2);
});

test('a changed page gets no retry', async () => {
  const { urls, options } = fakeSite(new Response('<html>New design</html>'), new Response(page));
  await assert.rejects(fetchCodechef('sample_user', options), PageChangedError);
  assert.equal(urls.length, 1);
});
