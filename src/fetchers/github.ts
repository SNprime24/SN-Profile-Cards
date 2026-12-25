// Gets the GitHub data from the official GraphQL API. It needs a token, for example GITHUB_TOKEN.
// API docs: https://docs.github.com/en/graphql

import { DAY_MS, type PlatformData, sumOf } from '../shared/index.ts';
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

const API = 'https://api.github.com/graphql';
const UNAUTHORIZED = 401;
const TOP_REPOS = 6;
// The cards can leave out some languages, so the fetcher keeps more than a card shows.
const TOP_LANGUAGES = 10;

const REPOS = `repositories(
  first: 100, after: $cursor, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC,
  orderBy: { field: STARGAZERS, direction: DESC }
) {
  totalCount
  pageInfo { hasNextPage endCursor }
  nodes {
    name description stargazerCount forkCount pushedAt
    primaryLanguage { name color }
    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
      edges { size node { name color } }
    }
  }
}`;

const PROFILE_QUERY = `query($login: String!, $cursor: String) {
  user(login: $login) {
    name
    followers { totalCount }
    ${REPOS}
    contributionsCollection {
      contributionYears totalCommitContributions
      totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

const REPOS_QUERY = `query($login: String!, $cursor: String) { user(login: $login) { ${REPOS} } }`;

// One contributions query covers a maximum of 1 year, so each year gets its own alias.
function yearsQuery(years: readonly number[]): string {
  const calendar = 'contributionCalendar { weeks { contributionDays { date contributionCount } } }';
  const collections = years.map((year) => {
    const range = `from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z"`;
    return `  y${year}: contributionsCollection(${range}) { ${calendar} }`;
  });
  return `query($login: String!) { user(login: $login) {\n${collections.join('\n')}\n} }`;
}

const { anything, array, count, flag, maybe, nullable, openObject, text } = spec;

const ANSWER = openObject({
  message: maybe(text),
  data: maybe(anything),
  errors: maybe(array(openObject({ type: maybe(text), message: text }))),
});
const LANGUAGE = openObject({ name: text, color: maybe(text) });
const REPO = openObject({
  name: text,
  description: maybe(text),
  stargazerCount: count,
  forkCount: count,
  pushedAt: maybe(text),
  primaryLanguage: maybe(LANGUAGE),
  languages: maybe(openObject({ edges: array(openObject({ size: count, node: LANGUAGE })) })),
});
const REPOSITORIES = openObject({
  totalCount: count,
  pageInfo: openObject({ hasNextPage: flag, endCursor: maybe(text) }),
  nodes: array(REPO),
});
const WEEKS = array(
  openObject({ contributionDays: array(openObject({ date: text, contributionCount: count })) }),
);
const YEAR = openObject({ contributionCalendar: openObject({ weeks: WEEKS }) });
const PROFILE = openObject({
  user: nullable(
    openObject({
      name: maybe(text),
      followers: openObject({ totalCount: count }),
      repositories: REPOSITORIES,
      contributionsCollection: openObject({
        contributionYears: array(count),
        totalCommitContributions: count,
        totalPullRequestContributions: count,
        totalIssueContributions: count,
        contributionCalendar: openObject({ totalContributions: count, weeks: WEEKS }),
      }),
    }),
  ),
});
const MORE_REPOS = openObject({ user: openObject({ repositories: REPOSITORIES }) });

type GithubData = PlatformData<'github'>;
type Day = GithubData['contributions']['calendar'][number];
type Streak = GithubData['contributions']['currentStreak'];
type Repo = spec.Infer<typeof REPO>;
type Repositories = spec.Infer<typeof REPOSITORIES>;
type Variables = Readonly<Record<string, string | null | undefined>>;
type Query = <S extends spec.Spec>(
  query: string,
  variables: Variables,
  result: S,
) => Promise<spec.Infer<S>>;

export async function fetchGithub(
  username: string,
  options: FetcherOptions & { readonly token?: string | undefined },
): Promise<GithubData> {
  const { fetch, wait = sleep, token = process.env['GITHUB_TOKEN'] } = options;
  if (!token) throw new Error('github.com: set GITHUB_TOKEN. The GitHub API needs a token.');
  const query: Query = async (code, variables, result) => {
    const all = { login: username, ...variables };
    const data = await withRetry(() => callApi(code, all, fetch, token), wait);
    return spec.parse(data, result, 'github.com: the answer changed');
  };

  const { user } = await query(PROFILE_QUERY, { cursor: null }, PROFILE);
  if (!user) throw new Error(`github.com: user ${username} not found`);
  const repos = await allRepos(user.repositories, query);
  const contributions = user.contributionsCollection;
  const lastYear = calendarDays(contributions.contributionCalendar.weeks);
  const allDays = await allYears(contributions.contributionYears, lastYear, query);

  return {
    name: user.name ?? null,
    followers: user.followers.totalCount,
    publicRepos: user.repositories.totalCount,
    totalStars: sumOf(repos, (repo) => repo.stargazerCount),
    totalCommits: contributions.totalCommitContributions,
    totalPullRequests: contributions.totalPullRequestContributions,
    totalIssues: contributions.totalIssueContributions,
    contributions: {
      total: contributions.contributionCalendar.totalContributions,
      currentStreak: currentStreak(allDays, lastYear.at(-1)?.date ?? null),
      longestStreak: longestStreak(allDays),
      calendar: lastYear,
      years: yearTotals(allDays),
    },
    topRepos: topRepos(repos, username),
    languages: topLanguages(repos),
  };
}

async function callApi(
  query: string,
  variables: Variables,
  fetch: Fetch,
  token: string,
): Promise<unknown> {
  const init = {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'sn-profile-cards',
    },
    body: JSON.stringify({ query, variables }),
  };
  const response = await request(API, init, fetch);
  if (response.status === UNAUTHORIZED) {
    throw new Error('github.com: the token is not valid (HTTP 401)');
  }
  const json = await readJson(response, 'github.com: the answer is not JSON');
  const body = spec.parse(json, ANSWER, 'github.com: the answer changed');
  const errors = body.errors ?? [];
  const message =
    body.message ?? (errors.map((error) => error.message).join('; ') || 'no error message');
  if (/rate limit/i.test(message) || errors.some(({ type }) => type === 'RATE_LIMITED')) {
    throw new TemporaryError(`github.com: ${message}`);
  }
  if (!response.ok) throw new Error(`github.com: HTTP ${response.status}: ${message}`);
  // An unknown user gives a NOT_FOUND error and no user. The caller reports it.
  if (errors.some(({ type }) => type !== 'NOT_FOUND')) throw new Error(`github.com: ${message}`);
  return body.data;
}

// The repos of all pages.
async function allRepos(first: Repositories, query: Query): Promise<Repo[]> {
  const repos = [...first.nodes];
  let page = first.pageInfo;
  while (page.hasNextPage) {
    const more = await query(REPOS_QUERY, { cursor: page.endCursor }, MORE_REPOS);
    repos.push(...more.user.repositories.nodes);
    page = more.user.repositories.pageInfo;
  }
  return repos;
}

// The days of all years, oldest first. The years overlap with the last year,
// so each date is kept one time, with the count of the last year.
async function allYears(
  years: readonly number[],
  lastYear: readonly Day[],
  query: Query,
): Promise<Day[]> {
  if (years.length === 0) return [...lastYear];
  const collections = openObject(Object.fromEntries(years.map((year) => [`y${year}`, YEAR])));
  const { user } = await query(yearsQuery(years), {}, openObject({ user: collections }));
  const days = years.flatMap((year) =>
    calendarDays(user[`y${year}`]?.contributionCalendar.weeks ?? []),
  );
  const byDate = new Map([...days, ...lastYear].map((day) => [day.date, day.count]));
  return [...byDate]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, contributions]) => ({ date, count: contributions }));
}

const calendarDays = (weeks: spec.Infer<typeof WEEKS>): Day[] =>
  weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })),
  );

// The contributions of each year, oldest first.
export function yearTotals(days: readonly Day[]): GithubData['contributions']['years'] {
  const totals = new Map<number, number>();
  for (const day of days) {
    const year = Number(day.date.slice(0, 4));
    totals.set(year, (totals.get(year) ?? 0) + day.count);
  }
  return [...totals].sort(([a], [b]) => a - b).map(([year, total]) => ({ year, total }));
}

const NO_STREAK: Streak = { length: 0, start: null, end: null };

// All streaks, oldest first. A streak is a list of days in sequence that have contributions.
function streaksOf(days: readonly Day[]): Streak[] {
  const streaks: Streak[] = [];
  let last: Streak = NO_STREAK;
  for (const { date, count: contributions } of days) {
    if (contributions === 0) continue;
    if (last.end !== null && isNextDay(last.end, date)) {
      last.length++;
      last.end = date;
    } else {
      last = { length: 1, start: date, end: date };
      streaks.push(last);
    }
  }
  return streaks;
}

// The days with contributions up to today. When today has none yet, the streak can end yesterday.
export function currentStreak(days: readonly Day[], today: string | null): Streak {
  const past = days.filter((day) => today === null || day.date <= today);
  const streak = streaksOf(past).at(-1);
  const lastDates = past.slice(-2).map((day) => day.date);
  return streak?.end && lastDates.includes(streak.end) ? streak : NO_STREAK;
}

export function longestStreak(days: readonly Day[]): Streak {
  return streaksOf(days).reduce(
    (best, streak) => (streak.length > best.length ? streak : best),
    NO_STREAK,
  );
}

const startOf = (date: string): number => Date.parse(`${date}T00:00:00Z`);
const isNextDay = (earlier: string, later: string): boolean =>
  startOf(later) - startOf(earlier) === DAY_MS;

// The most starred repos. The profile repo has the name of the user. It is not a project,
// so it is left out.
function topRepos(repos: readonly Repo[], username: string): GithubData['topRepos'] {
  return repos
    .filter((repo) => repo.name.toLowerCase() !== username.toLowerCase())
    .sort(
      (a, b) =>
        b.stargazerCount - a.stargazerCount || (b.pushedAt ?? '').localeCompare(a.pushedAt ?? ''),
    )
    .slice(0, TOP_REPOS)
    .map((repo) => ({
      name: repo.name,
      // An empty description is no description.
      description: repo.description === '' ? null : (repo.description ?? null),
      stars: repo.stargazerCount,
      forks: repo.forkCount,
      language: repo.primaryLanguage?.name ?? null,
      languageColor: repo.primaryLanguage?.color ?? null,
    }));
}

// The share of code in each language, by size, in all public repos.
function topLanguages(repos: readonly Repo[]): GithubData['languages'] {
  const sizes = new Map<string, { color: string | null; size: number }>();
  for (const { size, node } of repos.flatMap((repo) => repo.languages?.edges ?? [])) {
    const current = sizes.get(node.name) ?? { color: node.color ?? null, size: 0 };
    current.size += size;
    sizes.set(node.name, current);
  }
  const total = sumOf([...sizes.values()], ({ size }) => size);
  return [...sizes]
    .sort(([, a], [, b]) => b.size - a.size)
    .slice(0, TOP_LANGUAGES)
    .map(([name, { color, size }]) => ({
      name,
      color,
      percent: Math.round((size / total) * 1000) / 10,
    }));
}
