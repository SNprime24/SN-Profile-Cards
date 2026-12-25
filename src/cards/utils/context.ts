// The values that each drawing step of a card uses.

import type { Random, Theme } from '../../shared/index.ts';
import type { Placer } from './placer.ts';

export interface CardContext {
  readonly theme: Theme;
  readonly width: number;
  readonly height: number;
  // True for a card with the full README width.
  readonly full: boolean;
  readonly random: Random;
  readonly placer: Placer;
}

export interface CardOptions {
  readonly width?: number;
}
