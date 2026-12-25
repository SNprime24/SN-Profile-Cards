// Gets the LeetCode data from the public GraphQL endpoint of leetcode.com. It needs no token.
// The endpoint is not official. When an answer changes, the fetcher fails with no wrong values.

import { dateOf, DIFFICULTIES, type PlatformData, utcTime } from '../shared/index.ts';
import * as spec from '../spec/index.ts';
import { type Fetch, type FetcherOptions, readJson, request, withRetry } from './http.ts';

const SITE = 'https://leetcode.com';
const ENDPOINT = `${SITE}/graphql`;
const FORBIDDEN = 403;
// The recent list keeps this number of different problems.
const RECENT = 5;
// The endpoint returns accepted answers, and one problem can have more than one.
// Ask for more, to find 5 different problems.
const RECENT_ANSWERS = 20;

const PROFILE_QUERY = `query profile($username: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $username) {
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
  }
  userContestRanking(username: $username) {
    attendedContestsCount rating globalRanking topPercentage badge { name }
  }
  userContestRankingHistory(username: $username) {
    attended rating ranking contest { title startTime }
  }
  recentAcSubmissionList(username: $username, limit: ${RECENT_ANSWERS}) {
    title titleSlug timestamp
  }
}`;

const { amount, anything, array, count, flag, maybe, nullable, oneOf, openObject, text } = spec;

const ANSWER = openObject({
  data: maybe(anything),
  errors: maybe(array(openObject({ message: text, path: maybe(array(anything)) }))),
});
const COUNTS = array(openObject({ difficulty: text, count }));
const CONTEST_RANKING = openObject({
  attendedContestsCount: maybe(count),
  rating: maybe(amount),
  globalRanking: maybe(count),
  topPercentage: maybe(amount),
  badge: maybe(openObject({ name: text })),
});
const PROFILE = openObject({
  allQuestionsCount: COUNTS,
  matchedUser: nullable(
    openObject({
      profile: maybe(openObject({ ranking: maybe(count) })),
      submitStatsGlobal: maybe(openObject({ acSubmissionNum: COUNTS })),
    }),
  ),
  userContestRanking: maybe(CONTEST_RANKING),
  userContestRankingHistory: maybe(
    array(
      openObject({
        attended: flag,
        rating: maybe(amount),
        ranking: maybe(count),
        contest: maybe(openObject({ title: text, startTime: count })),
      }),
    ),
  ),
  recentAcSubmissionList: maybe(
    array(openObject({ title: text, titleSlug: text, timestamp: text })),
  ),
});
// The data for an unknown user.
const NO_USER = openObject({ matchedUser: nullable(oneOf([])) });
const QUESTION = maybe(openObject({ difficulty: text }));

type Profile = spec.Infer<typeof PROFILE>;
type Answer = NonNullable<Profile['recentAcSubmissionList']>[number];
type LeetcodeData = PlatformData<'leetcode'>;
type Variables = Readonly<Record<string, string>>;

export async function fetchLeetcode(
  username: string,
  { fetch, wait }: FetcherOptions,
): Promise<LeetcodeData> {
  const call = async <S extends spec.Spec>(query: string, variables: Variables, result: S) => {
    const data = await withRetry(() => callGraphql(query, variables, fetch), wait);
    return spec.parse(data, result, changed('these fields'));
  };

  const profile = await call(PROFILE_QUERY, { username }, PROFILE);
  const user = profile.matchedUser;
  if (!user) throw new Error(`leetcode.com: user ${username} not found`);
  const recent = uniqueRecent(profile.recentAcSubmissionList ?? []);

  // The recent answers have no difficulty, so one more query gets it for each problem.
  const slugs = Object.fromEntries(recent.map((answer, i) => [`s${i}`, answer.titleSlug]));
  const questions = openObject(Object.fromEntries(recent.map((_, i) => [`q${i}`, QUESTION])));
  const difficulties =
    recent.length > 0 ? await call(difficultyQuery(recent.length), slugs, questions) : {};

  return {
    ranking: user.profile?.ranking ?? null,
    solved: countsOf(user.submitStatsGlobal?.acSubmissionNum ?? [], 'the solved problems'),
    totals: countsOf(profile.allQuestionsCount, 'the number of problems'),
    recent: recent.map((answer, i) => recentProblem(answer, difficulties[`q${i}`]?.difficulty)),
    contest: contestOf(profile.userContestRanking),
    history: historyOf(profile.userContestRankingHistory ?? []),
  };
}

async function callGraphql(query: string, variables: Variables, fetch: Fetch): Promise<unknown> {
  const init = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // The endpoint refuses a request with no Referer.
      Referer: SITE,
      'User-Agent': 'Mozilla/5.0 (compatible; SN-Profile-Cards)',
    },
    body: JSON.stringify({ query, variables }),
  };
  const response = await request(ENDPOINT, init, fetch);
  if (response.status === FORBIDDEN) {
    throw new Error(
      'leetcode.com: HTTP 403, the endpoint refused the request. ' +
        'It can block the IP addresses of some servers.',
    );
  }
  const json = await readJson(response, 'leetcode.com: the answer is not JSON');
  if (!response.ok) throw new Error(`leetcode.com: HTTP ${response.status}`);
  const { data, errors } = spec.parse(json, ANSWER, changed('the answer'));
  // An unknown user gives an error and matchedUser null. fetchLeetcode reports that.
  const isUnknownUser = spec.matches(data, NO_USER);
  const others = (errors ?? []).filter(
    ({ path }) => !(isUnknownUser && path?.[0] === 'matchedUser'),
  );
  if (others.length > 0) {
    throw new Error(`leetcode.com: ${others.map(({ message }) => message).join('; ')}`);
  }
  if (!data) throw new Error('leetcode.com: the answer has no data');
  return data;
}

// One question for each problem, with the names q0, q1, …
function difficultyQuery(size: number): string {
  const indexes = Array.from({ length: size }, (_, i) => i);
  const variables = indexes.map((i) => `$s${i}: String!`).join(', ');
  const questions = indexes.map((i) => `  q${i}: question(titleSlug: $s${i}) { difficulty }`);
  return `query difficulties(${variables}) {\n${questions.join('\n')}\n}`;
}

// The newest answer of each problem, newest first.
function uniqueRecent(answers: readonly Answer[]): Answer[] {
  const slugs = answers.map((answer) => answer.titleSlug);
  return answers.filter((answer, i) => slugs.indexOf(answer.titleSlug) === i).slice(0, RECENT);
}

function recentProblem(answer: Answer, difficulty?: string): LeetcodeData['recent'][number] {
  const { title, titleSlug } = answer;
  if (!title || !titleSlug) fail('a recent problem');
  return {
    title,
    slug: titleSlug,
    difficulty:
      DIFFICULTIES.find((known) => known === difficulty) ?? fail(`the difficulty of ${titleSlug}`),
    date: utcOf(Number(answer.timestamp)),
  };
}

// [{ difficulty: 'All', count }, …] becomes { all, easy, medium, hard }.
function countsOf(list: spec.Infer<typeof COUNTS>, what: string): LeetcodeData['solved'] {
  const countOf = (name: string) =>
    list.find(({ difficulty }) => difficulty === name)?.count ?? fail(what);
  return {
    all: countOf('All'),
    easy: countOf('Easy'),
    medium: countOf('Medium'),
    hard: countOf('Hard'),
  };
}

// A user with no contests has no ranking, or a ranking with 0 contests.
function contestOf(ranking: Profile['userContestRanking']): LeetcodeData['contest'] {
  if (!ranking?.attendedContestsCount) return null;
  return {
    rating: ranking.rating ?? fail('the contest rating'),
    globalRanking: ranking.globalRanking ?? fail('the contest ranking'),
    attended: ranking.attendedContestsCount,
    topPercentage: ranking.topPercentage ?? fail('the top percentage'),
    badge: ranking.badge?.name ?? null,
  };
}

function historyOf(
  contests: NonNullable<Profile['userContestRankingHistory']>,
): LeetcodeData['history'] {
  return contests
    .filter(({ attended }) => attended)
    .map(({ contest, rating, ranking }) => ({
      name: contest?.title ?? fail('a contest name'),
      date: dateOf(utcOf(contest?.startTime ?? NaN)),
      rating: rating ?? fail('a contest rating'),
      ranking: ranking ?? fail('a contest ranking'),
    }));
}

const utcOf = (seconds: number): string =>
  Number.isFinite(seconds) ? utcTime(new Date(seconds * 1000)) : fail('a time');

const changed = (what: string): string =>
  `leetcode.com: the answer changed, so the fetcher cannot read ${what}`;

function fail(what: string): never {
  throw new Error(changed(what));
}
