// Gets the CodeChef data from the public profile page. CodeChef has no official public API,
// so this reads the HTML. When the page changes, the fetcher fails, and it does not return wrong values.

import { request, withRetry } from './http.js';

const PROFILE = 'https://www.codechef.com/users/';

export class PageChangedError extends Error {
  constructor(what) {
    super(`codechef.com: the profile page changed, so the fetcher cannot read ${what}`);
  }
}

export async function fetchCodechef(username, { fetch, wait }) {
  const html = await withRetry(async () => {
    const url = PROFILE + encodeURIComponent(username);
    // An unknown user gets a redirect to the home page.
    const response = await request(url, { redirect: 'manual' }, { fetch });
    if (response.status >= 300 && response.status < 400) throw new Error(`codechef.com: user ${username} not found`);
    if (!response.ok) throw new Error(`codechef.com: HTTP ${response.status} for user ${username}`);
    return response.text();
  }, { wait });
  return parseProfile(html);
}

export function parseProfile(html) {
  const history = parseHistory(html);
  const base = {
    contests: requireNumber(html, /Contests \((\d+)\)/, 'the number of contests'),
    problemsSolved: requireNumber(html, /Total Problems Solved:\s*(\d+)/, 'the number of solved problems'),
    history,
  };
  // A user with no rated contests has no rating and no ranks on the page.
  if (history.length === 0) {
    return { rating: null, highestRating: null, stars: 0, division: null, globalRank: null, countryRank: null, ...base };
  }

  const header = ratingHeader(html);
  // The ranks come directly after the rating. Other blocks later on the page have their own ranks.
  const ranks = html.slice(html.indexOf(header) + header.length).match(/^\s*<\/div>\s*<div class="rating-ranks"[\s\S]*?<\/ul>/)?.[0];
  if (!ranks) throw new PageChangedError('the ranks');
  return {
    rating: requireValue(header, /class="rating-number">([^<]*)</, 'the rating'),
    highestRating: requireValue(header, /\(Highest Rating ([^)]*)\)/, 'the highest rating'),
    stars: (header.match(/class="rating-star">([\s\S]*?)<\/div>/)?.[1] ?? '').split('&#9733;').length - 1,
    division: header.match(/<div>\s*\((Div \d)\)\s*<\/div>/)?.[1] ?? null,
    globalRank: requireValue(ranks, /<strong>([^<]*)<\/strong>\s*<\/a>\s*Global Rank/, 'the global rank'),
    countryRank: requireValue(ranks, /<strong>([^<]*)<\/strong>\s*<\/a>\s*Country Rank/, 'the country rank'),
    ...base,
  };
}

function parseHistory(html) {
  const json = html.match(/var all_rating = (\[[\s\S]*?\]);/)?.[1];
  if (!json) throw new PageChangedError('the rating history');
  let contests;
  try {
    contests = JSON.parse(json);
  } catch {
    throw new PageChangedError('the rating history');
  }
  return contests.map((c) => {
    const entry = { code: c.code, name: c.name, date: String(c.end_date).slice(0, 10), rating: Number(c.rating), place: Number(c.rank) };
    if (!entry.code || !entry.name || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isInteger(entry.rating) || !Number.isInteger(entry.place)) {
      throw new PageChangedError('a contest in the rating history');
    }
    return entry;
  });
}

// The page has more rating blocks, for example for DSA. This returns the block of the contest rating.
function ratingHeader(html) {
  const block = html.split('class="rating-header').slice(1).find((part) => part.includes('CodeChef Rating</strong>'));
  if (!block) throw new PageChangedError('the rating');
  return block.slice(0, block.indexOf('</small>') + '</small>'.length);
}

function requireNumber(html, pattern, what) {
  const match = html.match(pattern);
  if (!match) throw new PageChangedError(what);
  return Number(match[1]);
}

// A number, or null for a value such as "NA" or "Inactive".
function requireValue(html, pattern, what) {
  const match = html.match(pattern);
  if (!match) throw new PageChangedError(what);
  const value = match[1].trim();
  return /^\d+$/.test(value) ? Number(value) : null;
}
