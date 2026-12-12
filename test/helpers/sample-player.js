// Makes invented Codeforces data: a player who climbs from `start` to `now`.

import { seededRandom } from '../../src/svg.js';

const DAY = 86_400_000;

// `highestAt` is the position of the highest rating in the history, from 0 to 1.
export function samplePlayer({ seed, contests, start, now, highest, highestAt, bestPlace, problems }) {
  const random = seededRandom(seed);
  const last = contests - 1;
  const peak = Math.round(highestAt * last);
  const [firstDay, lastDay] = [Date.parse('2022-09-10'), Date.parse('2026-11-28')];
  let noise = 0;
  const history = Array.from({ length: contests }, (_, i) => {
    noise = noise * 0.72 + (random() - 0.5) * (40 + now * 0.05);
    const climb = (1 - Math.exp((-3.6 * i) / last)) / (1 - Math.exp(-3.6));
    const rating = Math.min(highest - 6, Math.round(start + (now - start) * climb + noise));
    const day = new Date(firstDay + Math.round(((lastDay - firstDay) / DAY) * (i / last)) * DAY);
    return { contestId: 1000 + i, name: `Sample Round ${i + 1}`, date: day.toISOString().slice(0, 10), rating, place: bestPlace + 1 + Math.floor(random() * bestPlace * 6) };
  });
  history[0].rating = start;
  Object.assign(history[peak], { rating: highest, place: bestPlace });
  history[last].rating = now;
  return player(history, sampleProblems(now, problems));
}

export function player(history, solved = { total: 0, byDifficulty: [] }) {
  const ratings = history.map((c) => c.rating);
  return {
    rating: ratings.at(-1) ?? null,
    maxRating: ratings.length > 0 ? Math.max(...ratings) : null,
    rank: null,
    maxRank: null,
    contests: history.length,
    history,
    solved,
  };
}

function sampleProblems(rating, total) {
  const hardest = Math.min(3500, Math.max(1000, Math.round((rating + 350) / 100) * 100));
  const middle = 800 + (hardest - 800) * 0.34;
  const levels = [];
  for (let difficulty = 800; difficulty <= hardest; difficulty += 100) {
    const share = Math.exp(-(((difficulty - middle) / (hardest - 700)) ** 2) * 5.5) + (difficulty === 800 ? 0.5 : 0);
    levels.push({ difficulty, share });
  }
  const sum = levels.reduce((s, level) => s + level.share, 0);
  const byDifficulty = levels.map(({ difficulty, share }) => ({ difficulty, count: Math.max(1, Math.round((share / sum) * total)) }));
  return { total: byDifficulty.reduce((s, level) => s + level.count, 0), byDifficulty };
}

// One player for each rank, from Newbie to tourist.
export const SAMPLE_PLAYERS = [
  ['Newbie', { seed: 5, contests: 14, start: 412, now: 968, highest: 1021, highestAt: 0.78, bestPlace: 4120, problems: 64 }],
  ['Pupil', { seed: 9, contests: 26, start: 468, now: 1312, highest: 1349, highestAt: 0.8, bestPlace: 2210, problems: 142 }],
  ['Specialist', { seed: 13, contests: 38, start: 490, now: 1480, highest: 1512, highestAt: 0.66, bestPlace: 940, problems: 210 }],
  ['Expert', { seed: 17, contests: 60, start: 502, now: 1742, highest: 1796, highestAt: 0.7, bestPlace: 388, problems: 412 }],
  ['Candidate Master', { seed: 23, contests: 78, start: 540, now: 1968, highest: 2031, highestAt: 0.84, bestPlace: 121, problems: 688 }],
  ['Master', { seed: 31, contests: 96, start: 611, now: 2187, highest: 2187, highestAt: 1, bestPlace: 57, problems: 1040 }],
  ['International Master', { seed: 37, contests: 110, start: 702, now: 2341, highest: 2372, highestAt: 0.9, bestPlace: 24, problems: 1325 }],
  ['Grandmaster', { seed: 41, contests: 128, start: 880, now: 2488, highest: 2534, highestAt: 0.74, bestPlace: 9, problems: 1710 }],
  ['International Grandmaster', { seed: 47, contests: 150, start: 1010, now: 2712, highest: 2790, highestAt: 0.82, bestPlace: 3, problems: 2150 }],
  ['Legendary Grandmaster', { seed: 53, contests: 240, start: 1500, now: 3180, highest: 3304, highestAt: 0.88, bestPlace: 1, problems: 2800 }],
  ['tourist', { seed: 59, contests: 300, start: 1602, now: 4012, highest: 4012, highestAt: 1, bestPlace: 1, problems: 3000 }],
].map(([rank, options]) => ({ rank, data: samplePlayer(options) }));
