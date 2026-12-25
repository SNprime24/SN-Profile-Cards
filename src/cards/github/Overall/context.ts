// The values that each drawing step of the city card uses.

import type { PlatformData } from '../../../shared/index.ts';
import type { CardContext } from '../../utils/index.ts';

export type GithubData = PlatformData<'github'>;
export type Contributions = GithubData['contributions'];

export interface Context extends CardContext {
  readonly data: GithubData;
}
