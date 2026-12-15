// Gets the GitHub data from the official GraphQL API. It needs a token: in a workflow, the GITHUB_TOKEN of the job.
// API docs: https://docs.github.com/en/graphql

import { request, sleep, TemporaryError, withRetry } from './http.js';

const API = 'https://api.github.com/graphql';
const TOP_REPOS = 6;
// The cards can leave out some languages, so the fetcher keeps more than a card shows.
const TOP_LANGUAGES = 10;

const REPOS = `repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: STARGAZERS, direction: DESC }) {
  totalCount
  pageInfo { hasNextPage endCursor }
  nodes {
    name description stargazerCount forkCount pushedAt
    primaryLanguage { name color }
    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
  }
}`;

const PROFILE = `query($login: String!, $cursor: String) {
  user(login: $login) {
    name
    followers { totalCount }
    ${REPOS}
    contributionsCollection {
      contributionYears totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

const MORE_REPOS = `query($login: String!, $cursor: String) { user(login: $login) { ${REPOS} } }`;

// One contributions query covers a maximum of 1 year, so each year gets its own alias.
const yearsQuery = (years) => `query($login: String!) { user(login: $login) {
${years.map((year) => `  y${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") { contributionCalendar { weeks { contributionDays { date contributionCount } } } }`).join('\n')}
} }`;

export async function fetchGithub(username, { fetch, wait = sleep, token = process.env.GITHUB_TOKEN }) {
  if (!token) throw new Error('github.com: set GITHUB_TOKEN. The GitHub API needs a token.');
  const query = (text, variables) => withRetry(() => callApi(text, { login: username, ...variables }, { fetch, token }), { wait });

  const { user } = await query(PROFILE, { cursor: null });
  if (!user) throw new Error(`github.com: user ${username} not found`);
  const repos = [...user.repositories.nodes];
  for (let page = user.repositories.pageInfo; page.hasNextPage;) {
    const more = (await query(MORE_REPOS, { cursor: page.endCursor })).user.repositories;
    repos.push(...more.nodes);
    page = more.pageInfo;
  }

  const contributions = user.contributionsCollection;
  const lastYear = calendarDays(contributions.contributionCalendar);
  const years = contributions.contributionYears;
  const allYears = years.length === 0 ? {} : (await query(yearsQuery(years))).user;
  const allDays = mergeDays([...Object.values(allYears).flatMap((year) => calendarDays(year.contributionCalendar)), ...lastYear]);
  const today = lastYear.at(-1)?.date ?? null;

  return {
    name: user.name ?? null,
    followers: user.followers.totalCount,
    publicRepos: user.repositories.totalCount,
    totalStars: repos.reduce((sum, r) => sum + r.stargazerCount, 0),
    totalCommits: contributions.totalCommitContributions,
    totalPullRequests: contributions.totalPullRequestContributions,
    totalIssues: contributions.totalIssueContributions,
    contributions: {
      total: contributions.contributionCalendar.totalContributions,
      currentStreak: currentStreak(allDays, today),
      longestStreak: longestStreak(allDays),
      calendar: lastYear,
      years: yearTotals(allDays),
    },
    topRepos: topRepos(repos, username),
    languages: topLanguages(repos),
  };
}

async function callApi(query, variables, { fetch, token }) {
  const response = await request(API, {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'sn-profile-cards' },
    body: JSON.stringify({ query, variables }),
  }, { fetch });
  if (response.status === 401) throw new Error('github.com: the token is not valid (HTTP 401)');
  let body;
  try {
    body = await response.json();
  } catch {
    throw new TemporaryError(`github.com: the answer is not JSON (HTTP ${response.status})`);
  }
  const message = body.message ?? body.errors?.map((e) => e.message).join('; ');
  const rateLimited = /rate limit/i.test(message ?? '') || body.errors?.some((e) => e.type === 'RATE_LIMITED');
  if (rateLimited) throw new TemporaryError(`github.com: ${message}`);
  if (!response.ok) throw new Error(`github.com: HTTP ${response.status}: ${message}`);
  // An unknown user gives a NOT_FOUND error and no user. The caller reports it.
  if (body.errors && !body.errors.every((e) => e.type === 'NOT_FOUND')) throw new Error(`github.com: ${message}`);
  return body.data;
}

const calendarDays = (calendar) => calendar.weeks.flatMap((week) => week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })));

// The years overlap with the last year, so each date is kept one time, oldest first.
function mergeDays(days) {
  const byDate = new Map(days.map((day) => [day.date, day.count]));
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count }));
}

// The contributions of each year, oldest first.
export function yearTotals(days) {
  const totals = new Map();
  for (const day of days) {
    const year = Number(day.date.slice(0, 4));
    totals.set(year, (totals.get(year) ?? 0) + day.count);
  }
  return [...totals].sort(([a], [b]) => a - b).map(([year, total]) => ({ year, total }));
}

const NO_STREAK = { length: 0, start: null, end: null };

// The days with contributions up to today. When today has none yet, the streak can still end yesterday.
export function currentStreak(days, today) {
  const past = days.filter((day) => today === null || day.date <= today);
  let end = past.length - 1;
  if (end >= 0 && past[end].count === 0) end--;
  let start = end;
  while (start >= 0 && past[start].count > 0 && (start === end || isNextDay(past[start].date, past[start + 1].date))) start--;
  start++;
  if (end < 0 || start > end) return NO_STREAK;
  return { length: end - start + 1, start: past[start].date, end: past[end].date };
}

export function longestStreak(days) {
  let best = NO_STREAK;
  let start = -1;
  days.forEach((day, i) => {
    const continues = start >= 0 && day.count > 0 && isNextDay(days[i - 1].date, day.date);
    if (day.count > 0 && !continues) start = i;
    if (day.count === 0) start = -1;
    if (start >= 0 && i - start + 1 > best.length) best = { length: i - start + 1, start: days[start].date, end: day.date };
  });
  return best;
}

function isNextDay(earlier, later) {
  return Date.parse(`${later}T00:00:00Z`) - Date.parse(`${earlier}T00:00:00Z`) === 86_400_000;
}

// The most starred repos. The profile repo (named like the user) is not a project, so it is left out.
function topRepos(repos, username) {
  return repos
    .filter((r) => r.name.toLowerCase() !== username.toLowerCase())
    .sort((a, b) => b.stargazerCount - a.stargazerCount || b.pushedAt.localeCompare(a.pushedAt))
    .slice(0, TOP_REPOS)
    .map((r) => ({
      name: r.name,
      description: r.description || null,
      stars: r.stargazerCount,
      forks: r.forkCount,
      language: r.primaryLanguage?.name ?? null,
      languageColor: r.primaryLanguage?.color ?? null,
    }));
}

// The share of code in each language, by size, in all public repos.
function topLanguages(repos) {
  const sizes = new Map();
  for (const repo of repos) {
    for (const { size, node } of repo.languages.edges) {
      const current = sizes.get(node.name) ?? { color: node.color ?? null, size: 0 };
      current.size += size;
      sizes.set(node.name, current);
    }
  }
  const total = [...sizes.values()].reduce((sum, l) => sum + l.size, 0);
  return [...sizes]
    .sort(([, a], [, b]) => b.size - a.size)
    .slice(0, TOP_LANGUAGES)
    .map(([name, { color, size }]) => ({ name, color, percent: Math.round((size / total) * 1000) / 10 }));
}
