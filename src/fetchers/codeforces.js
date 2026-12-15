// Gets the Codeforces data from the official API. It needs no token.
// API docs: https://codeforces.com/apiHelp

import { request, sleep, TemporaryError, withRetry } from './http.js';

const API = 'https://codeforces.com/api/';
// The API permits 1 request each 2 seconds.
const GAP_MS = 2_000;
const PAGE_SIZE = 10_000;

export async function fetchCodeforces(username, { fetch, wait = sleep }) {
  let calls = 0;
  const call = async (method, params) => {
    if (calls++ > 0) await wait(GAP_MS);
    return withRetry(() => callApi(method, params, fetch), { wait });
  };

  const [user] = await call('user.info', { handles: username });
  const contests = await call('user.rating', { handle: username });
  const submissions = [];
  for (let page; !page || page.length === PAGE_SIZE;) {
    page = await call('user.status', { handle: username, from: submissions.length + 1, count: PAGE_SIZE });
    submissions.push(...page);
  }

  return {
    rating: user.rating ?? null,
    maxRating: user.maxRating ?? null,
    rank: user.rank ?? null,
    maxRank: user.maxRank ?? null,
    contests: contests.length,
    history: contests.map((c) => ({
      contestId: c.contestId,
      name: c.contestName,
      date: new Date(c.ratingUpdateTimeSeconds * 1000).toISOString().slice(0, 10),
      rating: c.newRating,
      place: c.rank,
    })),
    solved: countSolved(submissions),
  };
}

async function callApi(method, params, fetch) {
  const response = await request(`${API}${method}?${new URLSearchParams(params)}`, {}, { fetch });
  let body;
  try {
    body = await response.json();
  } catch {
    throw new TemporaryError(`codeforces.com: ${method} did not return JSON (HTTP ${response.status})`);
  }
  if (body.status === 'OK') return body.result;
  const message = `codeforces.com: ${method} failed: ${body.comment}`;
  throw /limit exceeded/i.test(body.comment) ? new TemporaryError(message) : new Error(message);
}

// Counts each problem one time, also when the user solved it more than once.
function countSolved(submissions) {
  const problems = new Map();
  for (const { verdict, problem } of submissions) {
    if (verdict === 'OK') problems.set(`${problem.contestId ?? problem.problemsetName}/${problem.index}`, problem);
  }
  const counts = new Map();
  for (const { rating } of problems.values()) {
    if (rating !== undefined) counts.set(rating, (counts.get(rating) ?? 0) + 1);
  }
  return {
    total: problems.size,
    byDifficulty: [...counts].sort(([a], [b]) => a - b).map(([difficulty, count]) => ({ difficulty, count })),
  };
}
