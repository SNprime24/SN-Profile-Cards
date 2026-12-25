// Gets the CodeChef data from the public profile page, because CodeChef has no official public API.
// When the page changes, the fetcher fails, and it does not return wrong values.

import { dateOf, type PlatformData } from '../shared/index.ts';
import * as spec from '../spec/index.ts';
import { type FetcherOptions, request, withRetry } from './http.ts';

const PROFILE = 'https://www.codechef.com/users/';
const REDIRECT = 300;
const CLIENT_ERROR = 400;

const PATTERNS = {
  history: /var all_rating = (\[[\s\S]*?\]);/,
  contests: /Contests \((\d+)\)/,
  problemsSolved: /Total Problems Solved:\s*(\d+)/,
  rating: /class="rating-number">([^<]*)</,
  highestRating: /\(Highest Rating ([^)]*)\)/,
  stars: /class="rating-star">([\s\S]*?)<\/div>/,
  division: /<div>\s*\((Div \d)\)\s*<\/div>/,
  ranks: /^\s*<\/div>\s*<div class="rating-ranks"[\s\S]*?<\/ul>/,
  globalRank: /<strong>([^<]*)<\/strong>\s*<\/a>\s*Global Rank/,
  countryRank: /<strong>([^<]*)<\/strong>\s*<\/a>\s*Country Rank/,
};
const STAR = '&#9733;';
const HEADER_START = 'class="rating-header';
const HEADER_TITLE = 'CodeChef Rating</strong>';
const HEADER_END = '</small>';

// The page gives the numbers of a contest as text.
const CONTESTS = spec.array(
  spec.openObject({
    code: spec.text,
    name: spec.text,
    end_date: spec.text,
    rating: spec.anything,
    rank: spec.anything,
  }),
);

type CodechefData = PlatformData<'codechef'>;
type History = CodechefData['history'];

export class PageChangedError extends Error {
  constructor(what: string) {
    super(`codechef.com: the profile page changed, so the fetcher cannot read ${what}`);
  }
}

export async function fetchCodechef(
  username: string,
  { fetch, wait }: FetcherOptions,
): Promise<CodechefData> {
  const html = await withRetry(async () => {
    const url = PROFILE + encodeURIComponent(username);
    // An unknown user gets a redirect to the home page.
    const response = await request(url, { redirect: 'manual' }, fetch);
    if (response.status >= REDIRECT && response.status < CLIENT_ERROR) {
      throw new Error(`codechef.com: user ${username} not found`);
    }
    if (!response.ok) {
      throw new Error(`codechef.com: HTTP ${response.status} for user ${username}`);
    }
    return response.text();
  }, wait);
  return parseProfile(html);
}

export function parseProfile(html: string): CodechefData {
  const history = parseHistory(html);
  const base = {
    contests: Number(findText(html, PATTERNS.contests, 'the number of contests')),
    problemsSolved: Number(
      findText(html, PATTERNS.problemsSolved, 'the number of solved problems'),
    ),
    history,
  };
  // A user with no rated contests has no rating and no ranks on the page.
  if (history.length === 0) {
    return {
      rating: null,
      highestRating: null,
      stars: 0,
      division: null,
      globalRank: null,
      countryRank: null,
      ...base,
    };
  }

  const header = ratingHeader(html);
  // The ranks come directly after the rating. Later blocks on the page have their own ranks.
  const afterHeader = html.slice(html.indexOf(header) + header.length);
  const ranks = PATTERNS.ranks.exec(afterHeader)?.[0];
  if (!ranks) throw new PageChangedError('the ranks');
  return {
    rating: findNumber(header, PATTERNS.rating, 'the rating'),
    highestRating: findNumber(header, PATTERNS.highestRating, 'the highest rating'),
    stars: (PATTERNS.stars.exec(header)?.[1] ?? '').split(STAR).length - 1,
    division: PATTERNS.division.exec(header)?.[1] ?? null,
    globalRank: findNumber(ranks, PATTERNS.globalRank, 'the global rank'),
    countryRank: findNumber(ranks, PATTERNS.countryRank, 'the country rank'),
    ...base,
  };
}

function parseHistory(html: string): History {
  const json = findText(html, PATTERNS.history, 'the rating history');
  let contests: unknown;
  try {
    contests = JSON.parse(json);
  } catch {
    throw new PageChangedError('the rating history');
  }
  const wrongContest = 'a contest in the rating history';
  if (!spec.matches(contests, CONTESTS)) throw new PageChangedError(wrongContest);
  return contests.map((contest) => {
    const date = dateOf(contest.end_date);
    const [rating, place] = [Number(contest.rating), Number(contest.rank)];
    const isWrong =
      contest.code === '' ||
      contest.name === '' ||
      !spec.matches(date, spec.date) ||
      !Number.isInteger(rating) ||
      !Number.isInteger(place);
    if (isWrong) throw new PageChangedError(wrongContest);
    return { code: contest.code, name: contest.name, date, rating, place };
  });
}

// The page has more rating blocks, for example for DSA. This returns the contest rating block.
function ratingHeader(html: string): string {
  const blocks = html.split(HEADER_START).slice(1);
  const block = blocks.find((part) => part.includes(HEADER_TITLE));
  if (!block) throw new PageChangedError('the rating');
  return block.slice(0, block.indexOf(HEADER_END) + HEADER_END.length);
}

// The text in the first group of the pattern.
function findText(html: string, pattern: RegExp, what: string): string {
  const value = pattern.exec(html)?.[1];
  if (value === undefined) throw new PageChangedError(what);
  return value;
}

// A number, or null for a value such as "NA" or "Inactive".
function findNumber(html: string, pattern: RegExp, what: string): number | null {
  const value = findText(html, pattern, what).trim();
  return /^\d+$/.test(value) ? Number(value) : null;
}
