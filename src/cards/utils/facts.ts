// The panel of facts at the foot of a card: 4 columns, or 2 rows of 2 at half width.

import { BOLD, rect, text } from '../../shared/index.ts';
import type { CardContext } from './context.ts';
import { LEFT, PANEL_Y } from './layout.ts';

export interface Fact {
  readonly label: string;
  readonly value: string;
  readonly note: string;
  // With no colour, the label is muted.
  readonly color?: string;
}

const ROW_HEIGHT = 80;
const LABEL_SIZE = 14;
const VALUE_SIZE = 27;
const NOTE_SIZE = 13;

type Context = Pick<CardContext, 'theme' | 'width' | 'height' | 'full'>;

export function drawFacts({ theme, width, height, full }: Context, facts: readonly Fact[]): string {
  const columns = full ? 4 : 2;
  const columnWidth = (width - 20) / columns;
  let panel = rect(0, PANEL_Y, width, height - PANEL_Y, theme.panel);
  for (const [i, { label, value, note, color }] of facts.entries()) {
    const x = LEFT + (i % columns) * columnWidth;
    const y = PANEL_Y + Math.floor(i / columns) * ROW_HEIGHT;
    if (i % columns) panel += rect(x - 20, y + 14, 1, 58, theme.divider);
    panel +=
      text(x, y + 25, LABEL_SIZE, color ?? theme.muted, label, color && 'font-weight="700"') +
      text(x, y + 54, VALUE_SIZE, theme.text, value, BOLD) +
      text(x, y + 74, NOTE_SIZE, theme.muted, note);
  }
  if (full) return panel;
  return panel + rect(LEFT, PANEL_Y + ROW_HEIGHT, width - 2 * LEFT, 1, theme.divider);
}
