// The scale of the CodeChef rating chart: the range of ratings and the place of each contest.

import { itemAt, type Point } from '../../shared/index.ts';
import { ALWAYS_HIGH, ALWAYS_LOW, CHART } from './layout.ts';
import { type StarLevel, STARS } from './stars.ts';

const LEFT = 26;
const RIGHT_MARGIN = { half: 64, full: 120 };
// The largest number of contests in the chart.
const MAX_CONTESTS = { half: 56, full: 110 };
// The free space below the lowest rating and above the highest rating, in rating points.
const SPACE_BELOW = 60;
const SPACE_ABOVE = 40;

// One contest that the chart shows.
export interface ChartPoint {
  readonly index: number;
  readonly rating: number;
  readonly place: Point;
}
export interface Chart {
  readonly highest: number;
  readonly highestIndex: number;
  // The next star level, or null at the top level and for a user with no contests.
  readonly next: StarLevel | null;
  readonly low: number;
  readonly high: number;
  // The y of a rating on the card.
  y(rating: number): number;
  readonly points: readonly ChartPoint[];
}

// A long history keeps the first, the last and the highest contest.
// A user with no contests gets the scale with no points.
export function buildChart(ratings: readonly number[], width: number, full: boolean): Chart {
  const size = full ? 'full' : 'half';
  const last = ratings.length - 1;
  const now = ratings.at(-1);
  const highest = now === undefined ? ALWAYS_LOW : Math.max(...ratings);
  const highestIndex = ratings.indexOf(highest);
  const next = now === undefined ? null : (STARS.find(({ from }) => from > now) ?? null);
  const lowest = Math.floor((Math.min(highest, ...ratings) - SPACE_BELOW) / 100) * 100;
  const low = Math.min(ALWAYS_LOW, lowest);
  const high = Math.max(ALWAYS_HIGH, highest + SPACE_ABOVE, (next?.from ?? 0) + SPACE_ABOVE);

  const right = width - RIGHT_MARGIN[size];
  const x = (index: number) => (last === 0 ? right : LEFT + (index / last) * (right - LEFT));
  const y = (rating: number) =>
    CHART.bottom - ((rating - low) / (high - low)) * (CHART.bottom - CHART.top);
  const every = Math.ceil(ratings.length / MAX_CONTESTS[size]);
  const points = ratings
    .map((rating, index): ChartPoint => ({ index, rating, place: [x(index), y(rating)] }))
    .filter(({ index }) => index % every === 0 || index === highestIndex || index === last);
  return { highest, highestIndex, next, low, high, y, points };
}

// The place of the last contest. A chart with no contests has none.
export const lastPlace = (chart: Chart): Point => itemAt(chart.points, -1).place;
