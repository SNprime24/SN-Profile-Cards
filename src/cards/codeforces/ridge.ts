// Changes the rating history into the ridge of the mountain.

import { itemAt, type Point } from '../../shared/index.ts';
import { RANKS } from './ranks.ts';
import type { Facts, RatedFacts } from './summary.ts';

const BASE_Y = 372;
const HEIGHT = 268;
const LEFT = 26;
const RIGHT_MARGIN = 40;
// The large rating is in the top left corner. The ridge and the flag stay below it.
const CLEAR_X = { half: 190, full: 215 };
const CLEAR_Y = 142;
const CLEAR_Y_FLAG = 205;
// The scale grows by this share, a maximum number of times, until the corner is clear.
const GROWTH = 0.02;
const MAX_GROWTHS = 60;
// The smallest range of ratings on the card.
const MIN_RANGE = 200;
// The largest number of contests on the ridge.
const MAX_CONTESTS = { half: 56, full: 110 };
// The hills of a user with no contests, as shares of the mountain height.
const UNRATED_HILLS = [0.04, 0.2, 0.15, 0.33, 0.28, 0.46, 0.42, 0.6];

export interface Ridge {
  readonly points: readonly Point[];
}
export interface RatedRidge extends Ridge {
  // The place of a contest and of a rating on the card.
  x(index: number): number;
  y(rating: number): number;
  // The lowest and the highest rating of the scale.
  readonly bottom: number;
  readonly top: number;
}

export function buildRidge(facts: RatedFacts, width: number, full: boolean): RatedRidge;
export function buildRidge(facts: Facts, width: number, full: boolean): Ridge | RatedRidge;
export function buildRidge(facts: Facts, width: number, full: boolean): Ridge | RatedRidge {
  const right = width - RIGHT_MARGIN;
  return facts.rated ? ratedRidge(facts, right, full) : unratedRidge(right);
}

function unratedRidge(right: number): Ridge {
  const step = (right - LEFT) / (UNRATED_HILLS.length - 1);
  return { points: UNRATED_HILLS.map((share, i) => [LEFT + i * step, BASE_Y - share * HEIGHT]) };
}

function ratedRidge(facts: RatedFacts, right: number, full: boolean): RatedRidge {
  const { history, highest, highestIndex, next } = facts;
  const size = full ? 'full' : 'half';
  const ratings = history.map((contest) => contest.rating);
  const last = ratings.length - 1;
  const bottom = Math.floor(Math.min(...ratings) / 100) * 100;
  let top = Math.max(highest, next?.from ?? highest, bottom + MIN_RANGE);

  const x = (index: number) => (last === 0 ? right : LEFT + (index / last) * (right - LEFT));
  const y = (rating: number) => BASE_Y - ((rating - bottom) / (top - bottom)) * HEIGHT;
  const pointOf = (index: number): Point => [x(index), y(itemAt(ratings, index))];
  const shown = chooseContests(ratings, highestIndex, MAX_CONTESTS[size]);

  const coversRating = (index: number) => {
    const [pointX, pointY] = pointOf(index);
    return pointX < CLEAR_X[size] && pointY < (index === highestIndex ? CLEAR_Y_FLAG : CLEAR_Y);
  };
  for (let i = 0; i < MAX_GROWTHS && shown.some(coversRating); i++) top += (top - bottom) * GROWTH;

  const points = shown.map(pointOf);
  // One contest is only one point, so the ridge starts at the foot of the mountain.
  if (points.length === 1) points.unshift([LEFT, BASE_Y]);
  return { points, x, y, bottom, top };
}

// A long history has too many points for the card. This always keeps the first and the last
// contest, the highest rating, and the first contest at each rank.
function chooseContests(ratings: readonly number[], highestIndex: number, limit: number) {
  const every = Math.ceil(ratings.length / limit);
  const firstAtRanks = RANKS.map(({ from }) => ratings.findIndex((rating) => rating >= from));
  const keep = new Set([0, highestIndex, ratings.length - 1, ...firstAtRanks]);
  return ratings.map((_, i) => i).filter((i) => i % every === 0 || keep.has(i));
}
