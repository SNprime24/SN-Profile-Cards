// Calculates the facts on the card from the Codeforces data in stats.json.

import { itemAt, type PlatformData } from '../../shared/index.ts';
import { nextRank, type Rank, rankOf } from './ranks.ts';

type CodeforcesData = PlatformData<'codeforces'>;
export type Contest = CodeforcesData['history'][number];
type Solved = CodeforcesData['solved'];
export type DifficultyCount = Solved['byDifficulty'][number];

interface CommonFacts {
  readonly history: readonly Contest[];
  readonly solved: Solved;
  readonly hardest: number | null;
}
export interface UnratedFacts extends CommonFacts {
  readonly rated: false;
}
export interface RatedFacts extends CommonFacts {
  readonly rated: true;
  readonly rating: number;
  readonly highest: number;
  readonly highestIndex: number;
  readonly rank: Rank;
  readonly next: Rank | null;
  // The contest with the best place.
  readonly best: Contest;
  readonly wins: number;
  // The change of the rating in the last contest. The first contest gives the first rating,
  // so it has no gain.
  readonly lastGain: number | null;
  // The number of contests with a higher rating than the contest before.
  readonly gains: number;
}
export type Facts = RatedFacts | UnratedFacts;

export function summarize({ history, solved }: CodeforcesData): Facts {
  const difficulties = solved.byDifficulty.map(({ difficulty }) => difficulty);
  const hardest = difficulties.length > 0 ? Math.max(...difficulties) : null;
  const common = { history, solved, hardest };
  const last = history.at(-1);
  if (!last) return { ...common, rated: false };

  const { rating } = last;
  const highest = Math.max(...history.map((contest) => contest.rating));
  const rank = rankOf(rating);
  const changes = history.slice(1).map((contest, i) => contest.rating - itemAt(history, i).rating);
  return {
    ...common,
    rated: true,
    rating,
    highest,
    highestIndex: history.findIndex((contest) => contest.rating === highest),
    rank,
    next: nextRank(rank),
    best: history.reduce((best, contest) => (contest.place < best.place ? contest : best)),
    wins: history.filter((contest) => contest.place === 1).length,
    lastGain: changes.at(-1) ?? null,
    gains: changes.filter((change) => change > 0).length,
  };
}
