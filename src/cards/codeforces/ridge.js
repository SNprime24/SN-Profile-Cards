// Changes the rating history into the ridge of the mountain.

import { RANKS } from './ranks.js';

const BASE_Y = 372;
const HEIGHT = 268;
const LEFT = 26;
// The large rating is in the top left corner. The ridge and the flag stay below it.
const CLEAR_Y = 142;
const CLEAR_Y_FLAG = 205;
// The hills of a user with no contests, as shares of the mountain height.
const UNRATED_HILLS = [0.04, 0.2, 0.15, 0.33, 0.28, 0.46, 0.42, 0.6];

export function buildRidge(facts, width, full) {
  const right = width - 40;
  if (!facts.rated) {
    const step = (right - LEFT) / (UNRATED_HILLS.length - 1);
    return { points: UNRATED_HILLS.map((share, i) => [LEFT + i * step, BASE_Y - share * HEIGHT]) };
  }

  const { history, highest, highestIndex, next } = facts;
  const ratings = history.map((c) => c.rating);
  const last = ratings.length - 1;
  const bottom = Math.floor(Math.min(...ratings) / 100) * 100;
  let top = Math.max(highest, next?.from ?? highest, bottom + 200);

  const x = (index) => (last === 0 ? right : LEFT + (index / last) * (right - LEFT));
  const y = (rating) => BASE_Y - ((rating - bottom) / (top - bottom)) * HEIGHT;
  const shown = chooseContests(ratings, highestIndex, full ? 110 : 56);

  const clearX = full ? 215 : 190;
  const coversRating = (i) => x(i) < clearX && y(ratings[i]) < (i === highestIndex ? CLEAR_Y_FLAG : CLEAR_Y);
  for (let i = 0; i < 60 && shown.some(coversRating); i++) top += (top - bottom) * 0.02;

  const points = shown.map((i) => [x(i), y(ratings[i])]);
  // One contest is only one point, so the ridge starts at the foot of the mountain.
  if (points.length === 1) points.unshift([LEFT, BASE_Y]);
  return { points, x, y, bottom, top };
}

// A long history has too many points for the card. This always keeps the first and the last contest,
// the highest rating, and the first contest at each rank.
function chooseContests(ratings, highestIndex, limit) {
  const every = Math.ceil(ratings.length / limit);
  const keep = new Set([0, highestIndex, ratings.length - 1, ...RANKS.map((rank) => ratings.findIndex((r) => r >= rank.from))]);
  return ratings.map((_, i) => i).filter((i) => i % every === 0 || keep.has(i));
}
