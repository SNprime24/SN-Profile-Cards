// Tests the LeetCode fetcher with saved answers of the endpoint. It makes no network calls.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchStats } from '../src/fetch.ts';
import type { Fetch } from '../src/fetchers/index.ts';
import { fetchLeetcode } from '../src/fetchers/leetcode.ts';
import { itemAt } from '../src/shared/index.ts';
import * as spec from '../src/spec/index.ts';
import { type Answer, give, json, noWait, readJson } from './helpers/samples.ts';

type Kind = 'profile' | 'difficulties';
type JsonObject = Record<string, unknown>;

const REQUEST = spec.openObject({
  query: spec.text,
  variables: spec.anything,
});
const SAVED = spec.openObject({ data: spec.openObject({ matchedUser: spec.anything }) });

const savedAnswer = (kind: Kind): unknown => readJson(`test/fixtures/leetcode/${kind}.json`);

// A fake endpoint. The profile query gets profile.json, and the difficulty query gets
// difficulties.json. `answers` can replace them with a list of answers, used in order.
function fakeEndpoint(answers: Readonly<Partial<Record<Kind, Answer[]>>> = {}) {
  const calls: { url: string; kind: Kind; init: RequestInit; variables: unknown; query: string }[] =
    [];
  const fetch: Fetch = (url, init) => {
    assert.ok(typeof init.body === 'string');
    const { query, variables } = spec.parse(JSON.parse(init.body), REQUEST, 'wrong request');
    const kind = query.startsWith('query profile') ? 'profile' : 'difficulties';
    calls.push({ url, kind, init, variables, query });
    return give(answers[kind]?.shift() ?? json(savedAnswer(kind)));
  };
  return { calls, options: { fetch, wait: noWait } };
}

// The saved profile answer with other values for some fields.
function profileWith(values: JsonObject): Response {
  const { data } = spec.parse(savedAnswer('profile'), SAVED, 'wrong fixture');
  return json({ data: { ...data, ...values } });
}

const fetchWith = (profile: Answer) => {
  const { calls, options } = fakeEndpoint({ profile: [profile] });
  return { calls, result: fetchLeetcode('sample-user', options) };
};

test('the data comes from the profile query and the difficulty query', async () => {
  const { options } = fakeEndpoint();
  assert.deepEqual(await fetchLeetcode('sample-user', options), {
    ranking: 51234,
    solved: { all: 600, easy: 220, medium: 320, hard: 60 },
    totals: { all: 3500, easy: 880, medium: 1830, hard: 790 },
    // 2 accepted answers for one problem count one time, with the newer time.
    recent: [
      {
        title: 'Course Schedule II',
        slug: 'course-schedule-ii',
        difficulty: 'Medium',
        date: '2026-12-10T16:25:00Z',
      },
      { title: 'Two Sum', slug: 'two-sum', difficulty: 'Easy', date: '2026-12-08T15:30:00Z' },
      {
        title: 'Median of Two Sorted Arrays',
        slug: 'median-of-two-sorted-arrays',
        difficulty: 'Hard',
        date: '2026-12-07T17:00:00Z',
      },
    ],
    contest: {
      rating: 1612.358,
      globalRanking: 180412,
      attended: 3,
      topPercentage: 31.2,
      badge: null,
    },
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
  const stats = await fetchStats(
    { platforms: { leetcode: { username: 'sample-user' } } },
    { fetchers: { leetcode: (username) => fetchLeetcode(username, options) } },
  );
  assert.equal(stats.platforms.leetcode?.data.solved.all, 600);
});

test('the requests send the username, the slugs and a Referer', async () => {
  const { calls, options } = fakeEndpoint();
  await fetchLeetcode('sample-user', options);
  assert.equal(calls.length, 2);
  const [profile, difficulties] = [itemAt(calls, 0), itemAt(calls, 1)];
  assert.equal(profile.kind, 'profile');
  assert.equal(profile.url, 'https://leetcode.com/graphql');
  assert.deepEqual(profile.variables, { username: 'sample-user' });
  assert.equal(new Headers(profile.init.headers).get('Referer'), 'https://leetcode.com');
  assert.equal(difficulties.kind, 'difficulties');
  assert.deepEqual(difficulties.variables, {
    s0: 'course-schedule-ii',
    s1: 'two-sum',
    s2: 'median-of-two-sorted-arrays',
  });
  assert.match(difficulties.query, /q2: question\(titleSlug: \$s2\) \{ difficulty \}/);
});

test('the recent list keeps 5 different problems', async () => {
  const answers = Array.from({ length: 8 }, (_, i) => ({
    title: `Problem ${i}`,
    titleSlug: `problem-${i}`,
    timestamp: String(1796000000 - i * 3600),
  }));
  const questions = answers.map((_, i) => [`q${i}`, { difficulty: 'Easy' }]);
  const { calls, options } = fakeEndpoint({
    profile: [profileWith({ recentAcSubmissionList: answers })],
    difficulties: [json({ data: Object.fromEntries(questions) as unknown })],
  });
  const { recent } = await fetchLeetcode('sample-user', options);
  const slugs = ['problem-0', 'problem-1', 'problem-2', 'problem-3', 'problem-4'];
  assert.deepEqual(
    recent.map(({ slug }) => slug),
    slugs,
  );
  const variables = Object.fromEntries(slugs.map((slug, i) => [`s${i}`, slug]));
  assert.deepEqual(itemAt(calls, 1).variables, variables);
});

test('a user with no contests and no solved problems has empty lists', async () => {
  const { calls, result } = fetchWith(
    profileWith({
      userContestRanking: null,
      userContestRankingHistory: [],
      recentAcSubmissionList: [],
    }),
  );
  const data = await result;
  assert.equal(data.contest, null);
  assert.deepEqual(data.history, []);
  assert.deepEqual(data.recent, []);
  // With no recent problems, there is no difficulty query.
  assert.equal(calls.length, 1);
});

const RANKING = { attendedContestsCount: 3, rating: 1500, globalRanking: 9, topPercentage: 4 };

test('a ranking with 0 contests is no contest', async () => {
  const ranking = { ...RANKING, attendedContestsCount: 0, topPercentage: null, badge: null };
  const { result } = fetchWith(profileWith({ userContestRanking: ranking }));
  assert.equal((await result).contest, null);
});

test('the contest badge is its name', async () => {
  const ranking = { ...RANKING, badge: { name: 'Knight' } };
  const { result } = fetchWith(profileWith({ userContestRanking: ranking }));
  assert.equal((await result).contest?.badge, 'Knight');
});

test('an unknown user fails at once', async () => {
  const { calls, result } = fetchWith(
    json({
      errors: [{ message: 'That user does not exist.', path: ['matchedUser'] }],
      data: {
        matchedUser: null,
        userContestRanking: null,
        userContestRankingHistory: [],
        recentAcSubmissionList: [],
        allQuestionsCount: [],
      },
    }),
  );
  await assert.rejects(result, /user sample-user not found/);
  assert.equal(calls.length, 1);
});

test('another GraphQL error fails with its message', async () => {
  const errors = [{ message: 'Cannot query field "x"' }];
  await assert.rejects(fetchWith(json({ errors, data: null })).result, /Cannot query field "x"/);
});

test('HTTP 403 fails at once and says that the endpoint can block servers', async () => {
  const { calls, result } = fetchWith(new Response('Forbidden', { status: 403 }));
  await assert.rejects(result, /HTTP 403.*block/);
  assert.equal(calls.length, 1);
});

const CONTEST = { attended: true, rating: 1500, ranking: 10, contest: null };
const ANSWER = { title: 'Two Sum', titleSlug: 'two-sum', timestamp: 'yesterday' };
const CHANGED_ANSWERS: Readonly<Record<string, JsonObject>> = {
  'no solved counts': { matchedUser: { submitStatsGlobal: { acSubmissionNum: [] } } },
  'a count as a text': { allQuestionsCount: [{ difficulty: 'Easy', count: '880' }] },
  'a contest with no name': { userContestRankingHistory: [CONTEST] },
  'a time that is not a number': { recentAcSubmissionList: [ANSWER] },
};

for (const [name, values] of Object.entries(CHANGED_ANSWERS)) {
  test(`a changed answer with ${name} fails, and does not give wrong values`, async () => {
    await assert.rejects(fetchWith(profileWith(values)).result, /the answer changed/);
  });
}

test('a problem with no difficulty fails', async () => {
  const data = { q0: { difficulty: 'Medium' }, q1: null, q2: { difficulty: 'Hard' } };
  const { options } = fakeEndpoint({ difficulties: [json({ data })] });
  await assert.rejects(fetchLeetcode('sample-user', options), /the difficulty of two-sum/);
});

const TEMPORARY_PROBLEMS: Readonly<Record<string, () => Answer>> = {
  'a server error': () => new Response('Bad gateway', { status: 502 }),
  'a network error': () => new Error('connection reset'),
  'a rate limit': () => new Response('Too many requests', { status: 429 }),
  'an HTML page': () => new Response('<html></html>'),
};

for (const [name, answer] of Object.entries(TEMPORARY_PROBLEMS)) {
  test(`${name} gets 1 retry`, async () => {
    const once = fakeEndpoint({ profile: [answer()] });
    assert.equal((await fetchLeetcode('sample-user', once.options)).ranking, 51234);
    const twice = fakeEndpoint({ profile: [answer(), answer()] });
    await assert.rejects(fetchLeetcode('sample-user', twice.options), /leetcode\.com/);
    assert.equal(twice.calls.length, 2);
  });
}
