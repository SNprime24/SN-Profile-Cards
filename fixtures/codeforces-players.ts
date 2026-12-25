// Makes invented Codeforces data: a player who climbs from `start` to `now`.

import {
  DAY_MS,
  dateOf,
  itemAt,
  type PlatformData,
  seededRandom,
  sumOf,
  utcTime,
} from '../src/shared/index.ts';

type CodeforcesData = PlatformData<'codeforces'>;

const FIRST_DAY = Date.parse('2022-09-10');
const LAST_DAY = Date.parse('2026-11-28');
// A larger value gives a faster climb at the start.
const CLIMB_SPEED = 3.6;
const EASIEST = 800;
const HARDEST = 3500;

interface PlayerOptions {
  readonly seed: number;
  readonly contests: number;
  readonly start: number;
  readonly now: number;
  readonly highest: number;
  // The place of the highest rating in the history, from 0 to 1.
  readonly highestAt: number;
  readonly bestPlace: number;
  readonly problems: number;
}

function samplePlayer(options: PlayerOptions): CodeforcesData {
  const { seed, contests, start, now, highest, highestAt, bestPlace, problems } = options;
  const random = seededRandom(seed);
  const last = contests - 1;
  let noise = 0;
  const history = Array.from({ length: contests }, (_, i) => {
    noise = noise * 0.72 + (random() - 0.5) * (40 + now * 0.05);
    const climb = (1 - Math.exp((-CLIMB_SPEED * i) / last)) / (1 - Math.exp(-CLIMB_SPEED));
    const days = Math.round(((LAST_DAY - FIRST_DAY) / DAY_MS) * (i / last));
    return {
      contestId: 1000 + i,
      name: `Sample Round ${i + 1}`,
      date: dateOf(utcTime(new Date(FIRST_DAY + days * DAY_MS))),
      rating: Math.min(highest - 6, Math.round(start + (now - start) * climb + noise)),
      place: bestPlace + 1 + Math.floor(random() * bestPlace * 6),
    };
  });
  itemAt(history, 0).rating = start;
  const peak = itemAt(history, Math.round(highestAt * last));
  peak.rating = highest;
  peak.place = bestPlace;
  itemAt(history, last).rating = now;
  return player(history, sampleProblems(now, problems));
}

export function player(
  history: CodeforcesData['history'],
  solved: CodeforcesData['solved'] = { total: 0, byDifficulty: [] },
): CodeforcesData {
  const ratings = history.map(({ rating }) => rating);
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

function sampleProblems(rating: number, total: number): CodeforcesData['solved'] {
  const wanted = Math.round((rating + 350) / 100) * 100;
  const hardest = Math.min(HARDEST, Math.max(1000, wanted));
  const middle = EASIEST + (hardest - EASIEST) * 0.34;
  const levels: { difficulty: number; share: number }[] = [];
  for (let difficulty = EASIEST; difficulty <= hardest; difficulty += 100) {
    const distance = (difficulty - middle) / (hardest - 700);
    const share = Math.exp(-(distance ** 2) * 5.5) + (difficulty === EASIEST ? 0.5 : 0);
    levels.push({ difficulty, share });
  }
  const sum = sumOf(levels, ({ share }) => share);
  const byDifficulty = levels.map(({ difficulty, share }) => ({
    difficulty,
    count: Math.max(1, Math.round((share / sum) * total)),
  }));
  return { total: sumOf(byDifficulty, ({ count }) => count), byDifficulty };
}

// The columns: seed, contests, start, now, highest, highestAt, bestPlace, problems.
type Row = readonly [number, number, number, number, number, number, number, number];

const ROWS: readonly (readonly [rank: string, row: Row])[] = [
  ['Newbie', [5, 14, 412, 968, 1021, 0.78, 4120, 64]],
  ['Pupil', [9, 26, 468, 1312, 1349, 0.8, 2210, 142]],
  ['Specialist', [13, 38, 490, 1480, 1512, 0.66, 940, 210]],
  ['Expert', [17, 60, 502, 1742, 1796, 0.7, 388, 412]],
  ['Candidate Master', [23, 78, 540, 1968, 2031, 0.84, 121, 688]],
  ['Master', [31, 96, 611, 2187, 2187, 1, 57, 1040]],
  ['International Master', [37, 110, 702, 2341, 2372, 0.9, 24, 1325]],
  ['Grandmaster', [41, 128, 880, 2488, 2534, 0.74, 9, 1710]],
  ['International Grandmaster', [47, 150, 1010, 2712, 2790, 0.82, 3, 2150]],
  ['Legendary Grandmaster', [53, 240, 1500, 3180, 3304, 0.88, 1, 2800]],
  ['tourist', [59, 300, 1602, 4012, 4012, 1, 1, 3000]],
];

// One player for each rank, from Newbie to tourist.
export const SAMPLE_PLAYERS = ROWS.map(([rank, row]) => {
  const [seed, contests, start, now, highest, highestAt, bestPlace, problems] = row;
  const options = { seed, contests, start, now, highest, highestAt, bestPlace, problems };
  return { rank, data: samplePlayer(options) };
});
