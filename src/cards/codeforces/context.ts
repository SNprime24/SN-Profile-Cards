// The values that each drawing step of the Codeforces card uses.

import type { Point } from '../../shared/index.ts';
import type { CardContext } from '../utils/index.ts';
import type { Rank } from './ranks.ts';
import type { RatedRidge, Ridge } from './ridge.ts';
import type { Facts, RatedFacts } from './summary.ts';

export interface Context extends CardContext {
  readonly facts: Facts;
  readonly rank: Rank;
  readonly ridge: Ridge | RatedRidge;
  // The place of the rating now, at the end of the ridge.
  readonly now: Point;
}
export interface RatedContext extends Context {
  readonly facts: RatedFacts;
  readonly ridge: RatedRidge;
}

// True for a user with 1 or more rated contests.
export const isRated = (ctx: Context): ctx is RatedContext => ctx.facts.rated;

// The name of a rank. The half-width card has less space, so it uses the short name.
export const rankName = (rank: Rank, full: boolean): string => (full ? rank.name : rank.short);
