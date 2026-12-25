// A label on a solid colour, for a rank or a star level.

import {
  BOLD,
  element,
  escapeXml,
  MIDDLE,
  px,
  rect,
  text,
  type Theme,
} from '../../shared/index.ts';

const COLORS = { shadow: '#05060f', dark: '#0b0710', twoColorText: '#ff7a80' };
const LETTER_WIDTH = 0.53;
const PADDING = 1.2;
const HEIGHT = 1.6;
const BASELINE = 1.16;

export interface BadgeLook {
  readonly color: string;
  // The first letter has a different colour, as in the Legendary Grandmaster rank of Codeforces.
  readonly twoColors?: boolean;
}

// An estimate of the width, from the length of the label.
export const badgeWidth = (label: string, size: number): number =>
  label.length * size * LETTER_WIDTH + size * PADDING;

export function drawBadge(
  x: number,
  y: number,
  size: number,
  look: BadgeLook,
  label: string,
  theme: Theme,
): string {
  const width = badgeWidth(label, size);
  const height = size * HEIGHT;
  const shadow = rect(x - 2, y - 2, width + 4, height + 4, COLORS.shadow, 'rx="7" opacity=".6"');
  const [textX, textY] = [x + width / 2, y + size * BASELINE];
  if (!look.twoColors) {
    const box = rect(x, y, width, height, look.color, 'rx="5"');
    return shadow + box + text(textX, textY, size, theme.ink, label, `${MIDDLE} ${BOLD}`);
  }
  const border = `rx="5" stroke="${look.color}" stroke-width="2"`;
  const first = /^[A-Z]/.exec(label)?.[0] ?? '';
  const attributes = {
    x: px(textX),
    y: px(textY),
    'font-size': size,
    fill: COLORS.twoColorText,
    'text-anchor': 'middle',
    'font-weight': 800,
  };
  const content =
    element('tspan', { fill: theme.text }, first) + escapeXml(label.slice(first.length));
  return (
    shadow + rect(x, y, width, height, COLORS.dark, border) + element('text', attributes, content)
  );
}

// A badge with a border and no fill, for a second label next to a badge of size 18.
export function drawOutlineBadge(x: number, y: number, label: string, theme: Theme): string {
  const size = 15;
  const width = badgeWidth(label, size);
  const border = `rx="5" stroke="${theme.soft}" stroke-width="1.5"`;
  return (
    rect(x, y, width, 18 * HEIGHT, 'none', border) +
    text(x + width / 2, y + 19, size, theme.soft, label, `${MIDDLE} font-weight="700"`)
  );
}
