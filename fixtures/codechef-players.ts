// Makes invented CodeChef data: a player who climbs from `start` to `now`.

import {
  DAY_MS,
  dateOf,
  itemAt,
  type PlatformData,
  seededRandom,
  utcTime,
} from '../src/shared/index.ts';

type CodechefData = PlatformData<'codechef'>;

const FIRST_DAY = Date.parse('2023-03-01');
// The history covers this number of days.
const DAYS = 1300;
const DIVISIONS = ['Div 4', 'Div 4', 'Div 3', 'Div 2', 'Div 2', 'Div 1', 'Div 1', 'Div 1'];
// A larger value gives a faster climb at the start.
const CLIMB_SPEED = 3.4;

interface PlayerOptions {
  readonly seed: number;
  readonly contests: number;
  readonly start: number;
  readonly now: number;
  readonly highest: number;
  readonly stars: number;
  readonly problems: number;
}
// The place of the highest rating in the history, from 0 to 1.
const HIGHEST_AT = 0.8;

function samplePlayer(options: PlayerOptions): CodechefData {
  const { seed, contests, start, now, highest, stars, problems } = options;
  const random = seededRandom(seed);
  const last = contests - 1;
  let noise = 0;
  const history = Array.from({ length: contests }, (_, i) => {
    noise = noise * 0.7 + (random() - 0.5) * 90;
    const climb = (1 - Math.exp((-CLIMB_SPEED * i) / last)) / (1 - Math.exp(-CLIMB_SPEED));
    const day = new Date(FIRST_DAY + Math.round((DAYS / contests) * i) * DAY_MS);
    return {
      code: `SAMPLE${i + 1}`,
      name: `Sample Starters ${i + 1} (Rated)`,
      date: dateOf(utcTime(day)),
      rating: Math.min(highest - 5, Math.round(start + (now - start) * climb + noise)),
      place: 300 + Math.floor(random() * 9000),
    };
  });
  itemAt(history, 0).rating = start;
  itemAt(history, Math.round(HIGHEST_AT * last)).rating = highest;
  itemAt(history, last).rating = now;
  return {
    rating: now,
    highestRating: highest,
    stars,
    division: itemAt(DIVISIONS, stars),
    globalRank: Math.round(60_000 / stars ** 2.6),
    countryRank: Math.round(40_000 / stars ** 2.8),
    contests: contests + 3,
    problemsSolved: problems,
    history,
  };
}

export const UNRATED: CodechefData = {
  rating: null,
  highestRating: null,
  stars: 0,
  division: null,
  globalRank: null,
  countryRank: null,
  contests: 0,
  problemsSolved: 42,
  history: [],
};

// One player for each star level, from 1 to 7 stars.
export const SAMPLE_PLAYERS = [
  { seed: 31, contests: 12, now: 1240, highest: 1310, problems: 72 },
  { seed: 32, contests: 20, now: 1512, highest: 1560, problems: 120 },
  { seed: 33, contests: 30, now: 1710, highest: 1748, problems: 180 },
  { seed: 34, contests: 40, now: 1890, highest: 1932, problems: 240 },
  { seed: 35, contests: 52, now: 2105, highest: 2140, problems: 312 },
  { seed: 36, contests: 64, now: 2340, highest: 2410, problems: 384 },
  { seed: 37, contests: 80, now: 2680, highest: 2731, problems: 480 },
].map((options, i) => {
  const stars = i + 1;
  return { stars, data: samplePlayer({ ...options, start: 1000, stars }) };
});
