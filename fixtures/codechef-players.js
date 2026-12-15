// Makes invented CodeChef data: a player who climbs from `start` to `now`.

import { seededRandom } from '../src/svg.js';

const DAY = 86_400_000;
const DIVISIONS = ['Div 4', 'Div 4', 'Div 3', 'Div 2', 'Div 2', 'Div 1', 'Div 1', 'Div 1'];

// `highestAt` is the position of the highest rating in the history, from 0 to 1.
export function samplePlayer({ seed, contests, start, now, highest, highestAt, stars, problems }) {
  const random = seededRandom(seed);
  const last = contests - 1;
  const peak = Math.round(highestAt * last);
  let noise = 0;
  const history = Array.from({ length: contests }, (_, i) => {
    noise = noise * 0.7 + (random() - 0.5) * 90;
    const climb = last === 0 ? 1 : (1 - Math.exp((-3.4 * i) / last)) / (1 - Math.exp(-3.4));
    const day = new Date(Date.parse('2023-03-01') + Math.round((1300 / contests) * i) * DAY).toISOString().slice(0, 10);
    return { code: `SAMPLE${i + 1}`, name: `Sample Starters ${i + 1} (Rated)`, date: day, rating: Math.min(highest - 5, Math.round(start + (now - start) * climb + noise)), place: 300 + Math.floor(random() * 9000) };
  });
  history[0].rating = start;
  history[peak].rating = highest;
  history[last].rating = now;
  return {
    rating: now,
    highestRating: highest,
    stars,
    division: DIVISIONS[stars],
    globalRank: Math.round(60_000 / stars ** 2.6),
    countryRank: Math.round(40_000 / stars ** 2.8),
    contests: contests + 3,
    problemsSolved: problems,
    history,
  };
}

export const UNRATED = { rating: null, highestRating: null, stars: 0, division: null, globalRank: null, countryRank: null, contests: 0, problemsSolved: 42, history: [] };

// One player for each star level, from 1 to 7 stars.
export const SAMPLE_PLAYERS = [
  [1, { seed: 31, contests: 12, start: 1000, now: 1240, highest: 1310, highestAt: 0.8, problems: 72 }],
  [2, { seed: 32, contests: 20, start: 1000, now: 1512, highest: 1560, highestAt: 0.8, problems: 120 }],
  [3, { seed: 33, contests: 30, start: 1000, now: 1710, highest: 1748, highestAt: 0.8, problems: 180 }],
  [4, { seed: 34, contests: 40, start: 1000, now: 1890, highest: 1932, highestAt: 0.8, problems: 240 }],
  [5, { seed: 35, contests: 52, start: 1000, now: 2105, highest: 2140, highestAt: 0.8, problems: 312 }],
  [6, { seed: 36, contests: 64, start: 1000, now: 2340, highest: 2410, highestAt: 0.8, problems: 384 }],
  [7, { seed: 37, contests: 80, start: 1000, now: 2680, highest: 2731, highestAt: 0.8, problems: 480 }],
].map(([stars, options]) => ({ stars, data: samplePlayer({ ...options, stars }) }));
