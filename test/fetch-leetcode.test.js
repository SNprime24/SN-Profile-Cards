import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.js';
import { fetchLeetcode } from '../src/fetchers/leetcode.js';

const saved = (name) => JSON.parse(readFileSync(new URL(`./fixtures/leetcode/${name}.json`, import.meta.url), 'utf8'));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

// A fake endpoint. The profile query gets profile.json and the difficulty query gets difficulties.json.
// `answers` can replace them with a list of answers, used in order.
function fakeEndpoint(answers = {}) {
  const calls = [];
  const fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    const kind = body.query.startsWith('query profile') ? 'profile' : 'difficulties';
    calls.push({ url, kind, headers: init.headers, variables: body.variables, query: body.query });
    const next = answers[kind]?.shift();
    if (next instanceof Error) throw next;
    return next ?? json(saved(kind));
  };
  return { calls, options: { fetch, wait: async () => {} } };
}

// The saved profile with a change.
function profileWith(change) {
  const body = saved('profile');
  change(body.data);
  return json(body);
}

test('the data comes from the profile query and the difficulty query', async () => {
  const { options } = fakeEndpoint();
  assert.deepEqual(await fetchLeetcode('sample-user', options), {
    ranking: 51234,
    solved: { all: 600, easy: 220, medium: 320, hard: 60 },
    totals: { all: 3500, easy: 880, medium: 1830, hard: 790 },
    // 2 accepted answers for one problem count one time, with the newer time.
    recent: [
      { title: 'Course Schedule II', slug: 'course-schedule-ii', difficulty: 'Medium', date: '2026-12-10T16:25:00Z' },
      { title: 'Two Sum', slug: 'two-sum', difficulty: 'Easy', date: '2026-12-08T15:30:00Z' },
      { title: 'Median of Two Sorted Arrays', slug: 'median-of-two-sorted-arrays', difficulty: 'Hard', date: '2026-12-07T17:00:00Z' },
    ],
    contest: { rating: 1612.358, globalRanking: 180412, attended: 3, topPercentage: 31.2, badge: null },
    // A contest that the user did not attend is not in the history.
    history: [
      { name: 'Sample Weekly Contest 1', date: '2026-06-07', rating: 1512.4, ranking: 6400 },
      { name: 'Sample Weekly Contest 2', date: '2026-06-21', rating: 1580.66, ranking: 2870 },
      { name: 'Sample Weekly Contest 3', date: '2026-07-05', rating: 1612.358, ranking: 3950 },
    ],
  });
});

test('the fetched data agrees with the schema', async () => {
  const { options } = fakeEndpoint();
  const fetchers = { leetcode: (username) => fetchLeetcode(username, options) };
  const stats = await fetchStats({ platforms: { leetcode: { username: 'sample-user' } } }, { fetchers });
  assert.equal(stats.platforms.leetcode.data.solved.all, 600);
});

test('the requests send the username, the slugs and a Referer', async () => {
  const { calls, options } = fakeEndpoint();
  await fetchLeetcode('sample-user', options);
  assert.deepEqual(calls.map((c) => c.kind), ['profile', 'difficulties']);
  assert.equal(calls[0].url, 'https://leetcode.com/graphql');
  assert.deepEqual(calls[0].variables, { username: 'sample-user' });
  assert.equal(calls[0].headers.Referer, 'https://leetcode.com');
  assert.deepEqual(calls[1].variables, { s0: 'course-schedule-ii', s1: 'two-sum', s2: 'median-of-two-sorted-arrays' });
  assert.match(calls[1].query, /q2: question\(titleSlug: \$s2\) \{ difficulty \}/);
});

test('the recent list keeps 5 different problems', async () => {
  const answers = Array.from({ length: 8 }, (_, i) => ({ title: `Problem ${i}`, titleSlug: `problem-${i}`, timestamp: String(1796000000 - i * 3600) }));
  const difficulties = json({ data: Object.fromEntries(answers.map((_, i) => [`q${i}`, { difficulty: 'Easy' }])) });
  const { calls, options } = fakeEndpoint({ profile: [profileWith((d) => { d.recentAcSubmissionList = answers; })], difficulties: [difficulties] });
  const { recent } = await fetchLeetcode('sample-user', options);
  assert.deepEqual(recent.map((q) => q.slug), ['problem-0', 'problem-1', 'problem-2', 'problem-3', 'problem-4']);
  assert.equal(Object.keys(calls[1].variables).length, 5);
});

test('a user with no contests and no solved problems has empty lists', async () => {
  const profile = profileWith((d) => {
    d.userContestRanking = null;
    d.userContestRankingHistory = [];
    d.recentAcSubmissionList = [];
  });
  const { calls, options } = fakeEndpoint({ profile: [profile] });
  const data = await fetchLeetcode('sample-user', options);
  assert.equal(data.contest, null);
  assert.deepEqual(data.history, []);
  assert.deepEqual(data.recent, []);
  // With no recent problems, there is no difficulty query.
  assert.equal(calls.length, 1);
});

test('a ranking with 0 contests is no contest', async () => {
  const profile = profileWith((d) => { d.userContestRanking = { attendedContestsCount: 0, rating: 1500, globalRanking: 0, topPercentage: null, badge: null }; });
  const { options } = fakeEndpoint({ profile: [profile] });
  assert.equal((await fetchLeetcode('sample-user', options)).contest, null);
});

test('the contest badge is its name', async () => {
  const profile = profileWith((d) => { d.userContestRanking.badge = { name: 'Knight' }; });
  const { options } = fakeEndpoint({ profile: [profile] });
  assert.equal((await fetchLeetcode('sample-user', options)).contest.badge, 'Knight');
});

test('an unknown user fails at once', async () => {
  const unknown = json({
    errors: [{ message: 'That user does not exist.', path: ['matchedUser'] }],
    data: { matchedUser: null, userContestRanking: null, userContestRankingHistory: [], recentAcSubmissionList: [], allQuestionsCount: [] },
  });
  const { calls, options } = fakeEndpoint({ profile: [unknown] });
  await assert.rejects(fetchLeetcode('nobody', options), /user nobody not found/);
  assert.equal(calls.length, 1);
});

test('another GraphQL error fails with its message', async () => {
  const { options } = fakeEndpoint({ profile: [json({ errors: [{ message: 'Cannot query field "x"' }], data: null })] });
  await assert.rejects(fetchLeetcode('sample-user', options), /Cannot query field "x"/);
});

test('HTTP 403 fails at once and says that the endpoint can block servers', async () => {
  const { calls, options } = fakeEndpoint({ profile: [new Response('Forbidden', { status: 403 })] });
  await assert.rejects(fetchLeetcode('sample-user', options), /HTTP 403.*block/);
  assert.equal(calls.length, 1);
});

test('a changed answer fails, and does not give wrong values', async () => {
  for (const change of [
    (d) => { d.matchedUser.submitStatsGlobal.acSubmissionNum = []; },
    (d) => { d.allQuestionsCount[1].count = '880'; },
    (d) => { d.userContestRankingHistory[0].contest = null; },
    (d) => { d.recentAcSubmissionList[0].timestamp = 'yesterday'; },
  ]) {
    const { options } = fakeEndpoint({ profile: [profileWith(change)] });
    await assert.rejects(fetchLeetcode('sample-user', options), /the answer changed/);
  }
  const { options } = fakeEndpoint({ difficulties: [json({ data: { q0: { difficulty: 'Medium' }, q1: null, q2: { difficulty: 'Hard' } } })] });
  await assert.rejects(fetchLeetcode('sample-user', options), /the difficulty of two-sum/);
});

for (const [name, answer] of [
  ['a server error', () => new Response('Bad gateway', { status: 502 })],
  ['a network error', () => new Error('connection reset')],
  ['a rate limit', () => new Response('Too many requests', { status: 429 })],
  ['an HTML page', () => new Response('<html></html>')],
]) {
  test(`${name} gets 1 retry`, async () => {
    const once = fakeEndpoint({ profile: [answer()] });
    assert.equal((await fetchLeetcode('sample-user', once.options)).ranking, 51234);
    const twice = fakeEndpoint({ profile: [answer(), answer()] });
    await assert.rejects(fetchLeetcode('sample-user', twice.options), /leetcode\.com/);
    assert.equal(twice.calls.length, 2);
  });
}
