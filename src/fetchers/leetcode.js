// Gets the LeetCode data from the public GraphQL endpoint of leetcode.com. It needs no token.
// This endpoint is not an official API, so it can change. When an answer has an unexpected shape,
// the fetcher fails, and it does not return wrong values.

import { request, TemporaryError, withRetry } from './http.js';

const ENDPOINT = 'https://leetcode.com/graphql';
// The recent list keeps this number of different problems.
const RECENT = 5;
// The endpoint returns accepted answers, and one problem can have more than one. Ask for more, to find 5 different problems.
const RECENT_ANSWERS = 20;

const PROFILE_QUERY = `query profile($username: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $username) {
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
  }
  userContestRanking(username: $username) { attendedContestsCount rating globalRanking topPercentage badge { name } }
  userContestRankingHistory(username: $username) { attended rating ranking contest { title startTime } }
  recentAcSubmissionList(username: $username, limit: ${RECENT_ANSWERS}) { title titleSlug timestamp }
}`;

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export async function fetchLeetcode(username, { fetch, wait }) {
  const call = (query, variables) => withRetry(() => callGraphql(query, variables, fetch), { wait });

  const profile = await call(PROFILE_QUERY, { username });
  if (!profile.matchedUser) throw new Error(`leetcode.com: user ${username} not found`);
  const recent = uniqueRecent(profile.recentAcSubmissionList ?? []);
  // The recent answers have no difficulty, so one more query gets it for each problem.
  const difficulties = recent.length > 0 ? await call(difficultyQuery(recent.length), Object.fromEntries(recent.map((q, i) => [`s${i}`, q.titleSlug]))) : {};

  return {
    ranking: profile.matchedUser.profile?.ranking ?? null,
    solved: counts(profile.matchedUser.submitStatsGlobal?.acSubmissionNum, 'the solved problems'),
    totals: counts(profile.allQuestionsCount, 'the number of problems'),
    recent: recent.map((q, i) => ({
      title: q.titleSlug && q.title ? q.title : fail('a recent problem'),
      slug: q.titleSlug,
      difficulty: DIFFICULTIES.includes(difficulties[`q${i}`]?.difficulty) ? difficulties[`q${i}`].difficulty : fail(`the difficulty of ${q.titleSlug}`),
      date: utc(Number(q.timestamp)),
    })),
    contest: contestOf(profile.userContestRanking),
    history: (profile.userContestRankingHistory ?? []).filter((c) => c.attended).map((c) => ({
      name: c.contest?.title ?? fail('a contest name'),
      date: utc(c.contest.startTime).slice(0, 10),
      rating: c.rating,
      ranking: c.ranking,
    })),
  };
}

async function callGraphql(query, variables, fetch) {
  const response = await request(ENDPOINT, {
    method: 'POST',
    // The endpoint refuses a request with no Referer.
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com','User-Agent': 'Mozilla/5.0 (compatible; SN-Profile-Cards)' },
    body: JSON.stringify({ query, variables }),
  }, { fetch });
  if (response.status === 403) throw new Error('leetcode.com: HTTP 403, the endpoint refused the request. It can block the IP addresses of some servers.');
  let body;
  try {
    body = await response.json();
  } catch {
    // A page in place of JSON is usually a short block or a problem of the server.
    throw new TemporaryError(`leetcode.com: the answer is not JSON (HTTP ${response.status})`);
  }
  if (!response.ok) throw new Error(`leetcode.com: HTTP ${response.status}`);
  // An unknown user gives an error and matchedUser null. fetchLeetcode reports that.
  const errors = (body.errors ?? []).filter((e) => !(e.path?.[0] === 'matchedUser' && body.data?.matchedUser === null));
  if (errors.length > 0) throw new Error(`leetcode.com: ${errors.map((e) => e.message).join('; ')}`);
  if (!body.data) throw new Error('leetcode.com: the answer has no data');
  return body.data;
}

// One question for each problem, with the names q0, q1, …
function difficultyQuery(count) {
  const indexes = Array.from({ length: count }, (_, i) => i);
  return `query difficulties(${indexes.map((i) => `$s${i}: String!`).join(', ')}) {\n${indexes.map((i) => `  q${i}: question(titleSlug: $s${i}) { difficulty }`).join('\n')}\n}`;
}

// The newest answer of each problem, newest first.
function uniqueRecent(answers) {
  const seen = new Set();
  return answers.filter((q) => !seen.has(q.titleSlug) && seen.add(q.titleSlug)).slice(0, RECENT);
}

// [{ difficulty: 'All', count }, …] becomes { all, easy, medium, hard }.
function counts(list, what) {
  const count = (name) => {
    const value = list?.find((item) => item.difficulty === name)?.count;
    return Number.isInteger(value) ? value : fail(what);
  };
  return { all: count('All'), easy: count('Easy'), medium: count('Medium'), hard: count('Hard') };
}

// A user with no contests has no ranking, or a ranking with 0 contests.
function contestOf(ranking) {
  if (!ranking || !ranking.attendedContestsCount) return null;
  return {
    rating: ranking.rating,
    globalRanking: ranking.globalRanking,
    attended: ranking.attendedContestsCount,
    topPercentage: ranking.topPercentage,
    badge: ranking.badge?.name ?? null,
  };
}

const utc = (seconds) => (Number.isFinite(seconds) ? new Date(seconds * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z') : fail('a time'));

function fail(what) {
  throw new Error(`leetcode.com: the answer changed, so the fetcher cannot read ${what}`);
}
