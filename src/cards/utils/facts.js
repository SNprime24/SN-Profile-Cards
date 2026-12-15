// The panel of facts at the foot of a card: 4 columns at full width, or 2 rows of 2 at half width.

import { BOLD, rect, text } from '../../svg.js';
import { PANEL_Y } from './layout.js';

// `items` is a list of [label, value, note, labelColor]. With no labelColor, the label is muted.
export function drawFacts({ theme, width, height, full }, items) {
  const columns = full ? 4 : 2;
  const columnWidth = (width - 20) / columns;
  let panel = rect(0, PANEL_Y, width, height - PANEL_Y, theme.panel);
  items.forEach(([label, value, note, labelColor], i) => {
    const x = 24 + (i % columns) * columnWidth;
    const y = PANEL_Y + Math.floor(i / columns) * 80;
    if (i % columns) panel += rect(x - 20, y + 14, 1, 58, theme.divider);
    const labelText = labelColor ? text(x, y + 25, 14, labelColor, label, 'font-weight="700"') : text(x, y + 25, 14, theme.muted, label);
    panel += labelText + text(x, y + 54, 27, theme.text, value, BOLD) + text(x, y + 74, 13, theme.muted, note);
  });
  return full ? panel : panel + rect(24, PANEL_Y + 80, width - 48, 1, theme.divider);
}
