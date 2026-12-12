import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.js';
import { fetchCodeforces } from '../src/fetchers/codeforces.js';

const saved = (method) => JSON.parse(readFileSync(new URL(`./fixtures/codeforces/${method}.json`, import.meta.url), 'utf8'));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const ok = (result) => json({ status: 'OK', result });

// A fake API. `answers` can replace the saved answer of a method with a list of answers, used in order.
function fakeApi(answers = {}) {
  const calls = [];
  const waits = [];
  const fetch = async (url) => {
    const { pathname, searchParams } = new URL(url);
    const method = pathname.replace('/api/', '');
    calls.push({ method, params: Object.fromEntries(searchParams) });
    const next = answers[method]?.shift();
    if (next instanceof Error) throw next;
    return next ?? json(saved(method));
  };
  return { calls, waits, options: { fetch, wait: async (ms) => { waits.push(ms); } } };
}

test('the data comes from user.info, user.rating and user.status', async () => {
  const { options } = fakeApi();
  assert.deepEqual(await fetchCodeforces('sample-user', options), {
    rating: 1250,
    maxRating: 1310,
    rank: 'pupil',
    maxRank: 'pupil',
    contests: 3,
    history: [
      { contestId: 2101, name: 'Sample Round 1 (Div. 2)', date: '2025-01-12', rating: 980, place: 5120 },
      { contestId: 2102, name: 'Sample Round 2 (Div. 3)', date: '2025-03-09', rating: 1310, place: 812 },
      { contestId: 2103, name: 'Sample Round 3 (Div. 2)', date: '2025-06-08', rating: 1250, place: 3470 },
    ],
    // 2 accepted answers for one problem count one time. Problems with no difficulty count only in the total.
    solved: { total: 5, byDifficulty: [{ difficulty: 800, count: 2 }, { difficulty: 1200, count: 1 }] },
  });
});

test('the fetched data agrees with the schema', async () => {
  const { options } = fakeApi();
  const fetchers = { codeforces: (username) => fetchCodeforces(username, options) };
  const stats = await fetchStats({ platforms: { codeforces: { username: 'sample-user' } } }, { fetchers });
  assert.equal(stats.platforms.codeforces.data.rating, 1250);
});

test('there are 2 seconds between the requests', async () => {
  const { calls, waits, options } = fakeApi();
  await fetchCodeforces('sample-user', options);
  assert.deepEqual(calls.map((c) => c.method), ['user.info', 'user.rating', 'user.status']);
  assert.deepEqual(waits, [2000, 2000]);
});

test('a user with no contests has no rating and an empty history', async () => {
  const { options } = fakeApi({ 'user.info': [ok([{ handle: 'sample-user' }])], 'user.rating': [ok([])], 'user.status': [ok([])] });
  assert.deepEqual(await fetchCodeforces('sample-user', options), {
    rating: null, maxRating: null, rank: null, maxRank: null, contests: 0, history: [], solved: { total: 0, byDifficulty: [] },
  });
});

test('a long list of submissions comes in pages', async () => {
  const submission = (i) => ({ verdict: 'OK', problem: { contestId: i, index: 'A', rating: 800 } });
  const page = (from, size) => ok(Array.from({ length: size }, (_, i) => submission(from + i)));
  const { calls, options } = fakeApi({ 'user.status': [page(1, 10_000), page(10_001, 5)] });
  const { solved } = await fetchCodeforces('sample-user', options);
  assert.equal(solved.total, 10_005);
  assert.deepEqual(calls.filter((c) => c.method === 'user.status').map((c) => c.params.from), ['1', '10001']);
});

for (const [name, answer] of [
  ['a server error', () => new Response('Bad gateway', { status: 502 })],
  ['a network error', () => new Error('connection reset')],
  ['a rate limit', () => json({ status: 'FAILED', comment: 'Call limit exceeded' }, 400)],
  ['an HTML page', () => new Response('<html></html>')],
]) {
  test(`${name} gets 1 retry`, async () => {
    const once = fakeApi({ 'user.rating': [answer()] });
    assert.equal((await fetchCodeforces('sample-user', once.options)).contests, 3);
    const twice = fakeApi({ 'user.rating': [answer(), answer()] });
    await assert.rejects(fetchCodeforces('sample-user', twice.options), /codeforces\.com/);
    assert.equal(twice.calls.filter((c) => c.method === 'user.rating').length, 2);
  });
}

test('an unknown user fails at once, with the message of the API', async () => {
  const { calls, options } = fakeApi({ 'user.info': [json({ status: 'FAILED', comment: 'handles: User with handle nobody not found' }, 400)] });
  await assert.rejects(fetchCodeforces('nobody', options), /User with handle nobody not found/);
  assert.equal(calls.length, 1);
});
