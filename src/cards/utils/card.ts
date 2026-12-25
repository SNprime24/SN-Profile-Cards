// The SVG frame of a card: the size, the corners, the label for screen readers and the animations.

import {
  element,
  escapeXml,
  FONT,
  formatDate,
  group,
  itemAt,
  MIDDLE,
  rect,
  text,
  type Theme,
} from '../../shared/index.ts';

// Maps a class name to its CSS.
export type Animations = Readonly<Record<string, string>>;

interface CardParts {
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly defs: string;
  readonly body: string;
  readonly animations: Animations;
}

const CORNER = 12;
const TWINKLE = '@keyframes twinkle{50%{opacity:.15}}';
const REDUCED_MOTION = '@media(prefers-reduced-motion:reduce){*{animation:none!important}}';

const sizeOf = (width: number, height: number): string =>
  `width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`;

// Only the animations that `body` uses go into the card.
export function renderCard({ width, height, label, defs, body, animations }: CardParts): string {
  const xmlns = 'http://www.w3.org/2000/svg';
  const name = `role="img" aria-label="${escapeXml(label)}"`;
  const corners = element('rect', { width, height, rx: CORNER });
  return (
    `<svg xmlns="${xmlns}" ${sizeOf(width, height)} ${name} font-family="${FONT}">` +
    `<defs>${element('clipPath', { id: 'card' }, corners)}${defs}</defs>` +
    `<style>${animationStyles(body, animations)}</style>` +
    `${group({ 'clip-path': 'url(#card)' }, body)}</svg>\n`
  );
}

// The drawing with no animation is also complete, so a viewer who asks for less motion
// loses nothing.
function animationStyles(body: string, animations: Animations): string {
  const used = Object.entries(animations)
    .filter(([name]) => body.includes(`class="${name}"`))
    .map(([, css]) => css);
  return `${TWINKLE}${used.join('')}${REDUCED_MOTION}`;
}

const STALE_HEIGHT = 26;

// Adds a strip with "Last updated <date>" below a card with old values. The card gets taller,
// so the strip covers no part of the drawing. `svg` is the output of renderCard.
export function markStale(svg: string, fetchedAt: string, theme: Theme): string {
  const size = /^<svg [^>]*?width="(\d+)" height="(\d+)"/.exec(svg) ?? [];
  const [width, height] = [Number(itemAt(size, 1)), Number(itemAt(size, 2))];
  const total = height + STALE_HEIGHT;
  const label = `Last updated ${formatDate(fetchedAt, { withDay: true })}`;
  const strip = group(
    { class: 'stale' },
    rect(0, height, width, STALE_HEIGHT, theme.panel) +
      rect(0, height, width, 1, theme.divider) +
      text(width / 2, height + 17, 12, theme.soft, label, MIDDLE),
  );
  const clip = (clipHeight: number) =>
    `<clipPath id="card"><rect width="${width}" height="${clipHeight}"`;
  return svg
    .replace(sizeOf(width, height), sizeOf(width, total))
    .replace(/aria-label="[^"]*/, (start) => `${start}. ${escapeXml(label)}`)
    .replace(clip(height), clip(total))
    .replace(/<\/g><\/svg>\n$/, `${strip}</g></svg>\n`);
}

// A blur for glows. It covers an area of `percent` of the shape on each side, and the area
// must be large enough for the blur of the largest shape.
export function blurFilter(deviation: number, percentX: number, percentY = percentX): string {
  const area = {
    x: `-${percentX}%`,
    y: `-${percentY}%`,
    width: `${100 + 2 * percentX}%`,
    height: `${100 + 2 * percentY}%`,
  };
  const blur = element('feGaussianBlur', { stdDeviation: deviation });
  return element('filter', { id: 'blur', ...area }, blur);
}

// A gradient from the top to the bottom. Each stop is [offset, color].
export function verticalGradient(
  id: string,
  stops: readonly (readonly [offset: number, color: string])[],
): string {
  const content = stops.map(([offset, color]) => element('stop', { offset, 'stop-color': color }));
  return element('linearGradient', { id, x2: 0, y2: 1 }, content.join(''));
}
