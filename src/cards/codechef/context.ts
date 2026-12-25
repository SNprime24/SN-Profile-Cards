// The values that each drawing step of the CodeChef card uses.

import type { PlatformData } from '../../shared/index.ts';
import type { CardContext } from '../utils/index.ts';
import type { Chart } from './scale.ts';

export type CodechefData = PlatformData<'codechef'>;

export interface Context extends CardContext {
  readonly data: CodechefData;
  readonly chart: Chart;
  // The rating now, or null for a user with no contests.
  readonly rating: number | null;
}
