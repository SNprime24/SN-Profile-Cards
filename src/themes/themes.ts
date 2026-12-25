// The list of all themes. To add a theme, add it to this list.

import type { Theme } from '../shared/index.ts';
import { tokyonight } from './tokyonight.ts';

const THEMES: readonly Theme[] = [tokyonight];

export function findTheme(name: string): Theme {
  const theme = THEMES.find((known) => known.name === name);
  if (theme) return theme;
  const names = THEMES.map((known) => known.name).join(', ');
  throw new Error(`Unknown theme: ${name}. The themes are: ${names}`);
}
