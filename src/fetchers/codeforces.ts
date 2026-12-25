// Gets the Codeforces data from the official API. It needs no token.
// API docs: https://codeforces.com/apiHelp

import { dateOf, itemAt, type PlatformData, utcTime } from '../shared/index.ts';
import * as spec from '../spec/index.ts';
import {
  type Fetch,
  type FetcherOptions,
  readJson,
  request,
  sleep,
  TemporaryError,
  withRetry,
} from './http.ts';

const API = 'https://codeforces.com/api/';
// The API permits 1 request each 2 seconds.
const GAP_MS = 2_000;
const PAGE_SIZE = 10_000;

const { array, count, integer, maybe, openObject, text } = spec;

const ANSWER = openObject({
  status: text,
  comment: maybe(text),
  result: maybe(spec.anything),
});
const USERS = array(
  openObject({
    rating: maybe(integer),
    maxRating: maybe(integer),
    rank: maybe(text),
    maxRank: maybe(text),
  }),
);
const CONTESTS = array(
  openObject({
    contestId: count,
    contestName: text,
    ratingUpdateTimeSeconds: count,
    newRating: integer,
    rank: count,
  }),
);
const SUBMISSIONS = array(
  openObject({
    verdict: maybe(text),
    problem: openObject({
      contestId: maybe(count),
      problemsetName: maybe(text),
      index: text,
      rating: maybe(count),
    }),
  }),
);
type Submission = spec.Infer<typeof SUBMISSIONS>[number];
type Params = Readonly<Record<string, string>>;

export async function fetchCodeforces(
  username: string,
  { fetch, wait = sleep }: FetcherOptions,
): Promise<PlatformData<'codeforces'>> {
  let calls = 0;
  const call = async <S extends spec.Spec>(method: string, params: Params, result: S) => {
    if (calls++ > 0) await wait(GAP_MS);
    const answer = await withRetry(() => callApi(method, params, fetch), wait);
    return spec.parse(answer, result, `codeforces.com: the answer of ${method} changed`);
  };

  const user = itemAt(await call('user.info', { handles: username }, USERS), 0);
  const contests = await call('user.rating', { handle: username }, CONTESTS);
  const submissions: Submission[] = [];
  let pageSize = PAGE_SIZE;
  while (pageSize === PAGE_SIZE) {
    const place = { from: String(submissions.length + 1), count: String(PAGE_SIZE) };
    const page = await call('user.status', { handle: username, ...place }, SUBMISSIONS);
    for (const submission of page) submissions.push(submission);
    pageSize = page.length;
  }

  return {
    rating: user.rating ?? null,
    maxRating: user.maxRating ?? null,
    rank: user.rank ?? null,
    maxRank: user.maxRank ?? null,
    contests: contests.length,
    history: contests.map((contest) => ({
      contestId: contest.contestId,
      name: contest.contestName,
      date: dateOf(utcTime(new Date(contest.ratingUpdateTimeSeconds * 1000))),
      rating: contest.newRating,
      place: contest.rank,
    })),
    solved: countSolved(submissions),
  };
}

async function callApi(method: string, params: Params, fetch: Fetch): Promise<unknown> {
  const query = new URLSearchParams(params).toString();
  const response = await request(`${API}${method}?${query}`, {}, fetch);
  const json = await readJson(response, `codeforces.com: ${method} did not return JSON`);
  const body = spec.parse(json, ANSWER, `codeforces.com: the answer of ${method} changed`);
  if (body.status === 'OK') return body.result;
  const comment = body.comment ?? 'no comment';
  const message = `codeforces.com: ${method} failed: ${comment}`;
  throw /limit exceeded/i.test(comment) ? new TemporaryError(message) : new Error(message);
}

// Counts each problem one time, also when the user solved it more than once.
function countSolved(submissions: readonly Submission[]): PlatformData<'codeforces'>['solved'] {
  const problems = new Map<string, Submission['problem']>();
  for (const { verdict, problem } of submissions) {
    const set = problem.contestId ?? problem.problemsetName ?? '';
    if (verdict === 'OK') problems.set(`${set}/${problem.index}`, problem);
  }
  const counts = new Map<number, number>();
  for (const { rating } of problems.values()) {
    if (typeof rating === 'number') counts.set(rating, (counts.get(rating) ?? 0) + 1);
  }
  return {
    total: problems.size,
    byDifficulty: [...counts]
      .sort(([a], [b]) => a - b)
      .map(([difficulty, solved]) => ({ difficulty, count: solved })),
  };
}
