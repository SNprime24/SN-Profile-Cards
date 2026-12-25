// Tests the Codeforces fetcher with saved answers of the API. It makes no network calls.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.ts';
import { fetchCodeforces } from '../src/fetchers/codeforces.ts';
import type { Fetch } from '../src/fetchers/index.ts';
import { type Answer, give, json, readJson } from './helpers/samples.ts';

const ok = (result: unknown): Response => json({ status: 'OK', result });

// A fake API. `answers` can replace the saved answer of a method with a list of answers,
// used in order.
function fakeApi(answers: Readonly<Record<string, Answer[]>> = {}) {
  const calls: { method: string; params: Record<string, string> }[] = [];
  const waits: number[] = [];
  const fetch: Fetch = (url) => {
    const { pathname, searchParams } = new URL(url);
    const method = pathname.replace('/api/', '');
    calls.push({ method, params: Object.fromEntries(searchParams) });
    const saved = () => json(readJson(`test/fixtures/codeforces/${method}.json`));
    return give(answers[method]?.shift() ?? saved());
  };
  const wait = (ms: number) => {
    waits.push(ms);
    return Promise.resolve();
  };
  const callsOf = (method: string) => calls.filter((call) => call.method === method);
  return { calls, callsOf, waits, options: { fetch, wait } };
}

const contest = (id: number, name: string, date: string, rating: number, place: number) => ({
  contestId: id,
  name: `Sample Round ${name}`,
  date,
  rating,
  place,
});

test('the data comes from user.info, user.rating and user.status', async () => {
  const { options } = fakeApi();
  assert.deepEqual(await fetchCodeforces('sample-user', options), {
    rating: 1250,
    maxRating: 1310,
    rank: 'pupil',
    maxRank: 'pupil',
    contests: 3,
    history: [
      contest(2101, '1 (Div. 2)', '2025-01-12', 980, 5120),
      contest(2102, '2 (Div. 3)', '2025-03-09', 1310, 812),
      contest(2103, '3 (Div. 2)', '2025-06-08', 1250, 3470),
    ],
    // 2 accepted answers for one problem count one time.
    // Problems with no difficulty count only in the total.
    solved: {
      total: 5,
      byDifficulty: [
        { difficulty: 800, count: 2 },
        { difficulty: 1200, count: 1 },
      ],
    },
  });
});

test('the fetched data agrees with the schema', async () => {
  const { options } = fakeApi();
  const stats = await fetchStats(
    { platforms: { codeforces: { username: 'sample-user' } } },
    { fetchers: { codeforces: (username) => fetchCodeforces(username, options) } },
  );
  assert.equal(stats.platforms.codeforces?.data.rating, 1250);
});

test('there are 2 seconds between the requests', async () => {
  const { calls, waits, options } = fakeApi();
  await fetchCodeforces('sample-user', options);
  const methods = calls.map(({ method }) => method);
  assert.deepEqual(methods, ['user.info', 'user.rating', 'user.status']);
  assert.deepEqual(waits, [2000, 2000]);
});

test('a user with no contests has no rating and an empty history', async () => {
  const { options } = fakeApi({
    'user.info': [ok([{ handle: 'sample-user' }])],
    'user.rating': [ok([])],
    'user.status': [ok([])],
  });
  assert.deepEqual(await fetchCodeforces('sample-user', options), {
    rating: null,
    maxRating: null,
    rank: null,
    maxRank: null,
    contests: 0,
    history: [],
    solved: { total: 0, byDifficulty: [] },
  });
});

test('a long list of submissions comes in pages', async () => {
  const submission = (contestId: number) => ({
    verdict: 'OK',
    problem: { contestId, index: 'A', rating: 800 },
  });
  const page = (from: number, size: number) =>
    ok(Array.from({ length: size }, (_, i) => submission(from + i)));
  const { callsOf, options } = fakeApi({ 'user.status': [page(1, 10_000), page(10_001, 5)] });
  const { solved } = await fetchCodeforces('sample-user', options);
  assert.equal(solved.total, 10_005);
  const starts = callsOf('user.status').map(({ params }) => params['from']);
  assert.deepEqual(starts, ['1', '10001']);
});

const RATE_LIMIT = { status: 'FAILED', comment: 'Call limit exceeded' };
const TEMPORARY_PROBLEMS: Readonly<Record<string, () => Answer>> = {
  'a server error': () => new Response('Bad gateway', { status: 502 }),
  'a network error': () => new Error('connection reset'),
  'a rate limit': () => json(RATE_LIMIT, 400),
  'an HTML page': () => new Response('<html></html>'),
};

for (const [name, answer] of Object.entries(TEMPORARY_PROBLEMS)) {
  test(`${name} gets 1 retry`, async () => {
    const once = fakeApi({ 'user.rating': [answer()] });
    assert.equal((await fetchCodeforces('sample-user', once.options)).contests, 3);
    const twice = fakeApi({ 'user.rating': [answer(), answer()] });
    await assert.rejects(fetchCodeforces('sample-user', twice.options), /codeforces\.com/);
    assert.equal(twice.callsOf('user.rating').length, 2);
  });
}

test('an unknown user fails at once, with the message of the API', async () => {
  const comment = 'handles: User with handle nobody not found';
  const { calls, options } = fakeApi({ 'user.info': [json({ status: 'FAILED', comment }, 400)] });
  await assert.rejects(fetchCodeforces('nobody', options), /User with handle nobody not found/);
  assert.equal(calls.length, 1);
});

test('a changed answer fails, and does not give wrong values', async () => {
  const { options } = fakeApi({ 'user.rating': [ok([{ contestId: 1, newRating: 'high' }])] });
  await assert.rejects(
    fetchCodeforces('sample-user', options),
    /the answer of user\.rating changed[\s\S]*newRating: must be an integer/,
  );
});
