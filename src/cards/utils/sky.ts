// The night sky: stars, shooting stars and fireworks. One star in 3 twinkles.

import {
  circle,
  element,
  group,
  itemAt,
  path,
  pick,
  type Point,
  px,
  type Random,
} from '../../shared/index.ts';
import type { CardContext } from './context.ts';
import type { Box, Placer } from './placer.ts';

const COLORS = { star: '#eef1ff', meteor: '#fff', spark: '#fff6d8' };

type SkyContext = Pick<CardContext, 'width' | 'random'>;

// `spacing` is the width for each star: a smaller value gives more stars.
export function drawStars(
  { width, random }: SkyContext,
  { spacing = 9, height = 190 } = {},
): string {
  let stars = '';
  for (let i = 0; i < width / spacing; i++) {
    const [x, y, r] = [random() * width, random() * height, 0.5 + random()];
    const look =
      i % 3 === 0
        ? { style: `animation:twinkle ${px(2 + random() * 4)}s ${px(random() * 4)}s infinite` }
        : { opacity: px(0.3 + random() * 0.7) };
    stars += circle(x, y, r, COLORS.star, look);
  }
  return stars;
}

// The CSS animations of the shooting stars and the fireworks, by class name.
export const SKY_ANIMATIONS = {
  meteor:
    '@keyframes meteor{0%{transform:none;opacity:0}1%{opacity:1}' +
    '7%,100%{transform:translate(120px,40px);opacity:0}}' +
    '.meteor{opacity:0;animation:meteor 9s linear infinite}',
  firework:
    '@keyframes burst{0%{transform:scale(.2);opacity:0}15%{opacity:1}' +
    '60%,100%{transform:scale(1);opacity:0}}' +
    '.firework{animation:burst 4.2s ease-out infinite}',
};

// The direction of a shooting star. `angle` turns it clockwise in degrees,
// and `flip` makes it move to the left.
export interface Direction {
  readonly angle: number;
  readonly flip: boolean;
}
const STRAIGHT: Direction = { angle: 0, flip: false };

// A shooting star starts at (x, y) and moves 120 to the right and 40 down.
export function meteor(
  x: number,
  y: number,
  delay: string,
  { angle, flip }: Direction = STRAIGHT,
): string {
  const streak = (startX: number, startY: number) =>
    element('path', {
      class: 'meteor',
      style: `animation-delay:${delay}s`,
      d: `M${px(startX)} ${px(startY)}l46 15`,
      stroke: COLORS.meteor,
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
    });
  if (!angle && !flip) return streak(x, y);
  const turn = (flip ? ' scale(-1 1)' : '') + (angle ? ` rotate(${angle})` : '');
  return group({ transform: `translate(${px(x)} ${px(y)})${turn}` }, streak(0, 0));
}

// The far end of the path of a shooting star, from its start.
export function meteorEnd({ angle, flip }: Direction): Point {
  const [length, drop, turn] = [166, 55, (angle * Math.PI) / 180];
  const x = length * Math.cos(turn) - drop * Math.sin(turn);
  return [flip ? -x : x, length * Math.sin(turn) + drop * Math.cos(turn)];
}

const FIREWORK_COLORS = [
  '#ff5c72',
  '#ffc531',
  '#4cc26a',
  '#5fb8ff',
  '#c58bff',
  '#ff8f2e',
  '#7cf2d0',
  '#ff7ad9',
  '#fff3c4',
];
// The time of one burst in seconds, and the delay between 2 fireworks.
const BURST_SECONDS = 4.2;
const FIREWORK_DELAY = 0.61;

// Firework number `index`, in 2 random colours. There are 3 shapes, and each one follows in turn.
function firework(x: number, y: number, size: number, index: number, random: Random) {
  const [main, second] = [pick(random, FIREWORK_COLORS), pick(random, FIREWORK_COLORS)];
  const shapes = [
    () => rays(12, size, main),
    () => sparks(14, size, 1.9, main) + sparks(8, size * 0.55, 1.6, second),
    () => rays(10, size * 0.8, main) + sparks(10, size, 2.1, second),
  ];
  const drawShape = itemAt(shapes, index % shapes.length);
  const burst = group(
    {
      class: 'firework',
      style: `animation-delay:${px((index * FIREWORK_DELAY) % BURST_SECONDS)}s`,
      opacity: '.9',
    },
    drawShape() + element('circle', { r: 2.4, fill: COLORS.spark }),
  );
  return group({ transform: `translate(${px(x)} ${px(y)})` }, burst);
}

// Points on a circle around (0, 0), with the same space between them.
function around(count: number, radius: number): Point[] {
  return Array.from({ length: count }, (_, k) => {
    const angle = (k / count) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

const sparks = (count: number, radius: number, r: number, fill: string): string =>
  around(count, radius)
    .map(([x, y]) => circle(x, y, r, fill))
    .join('');

function rays(count: number, length: number, stroke: string): string {
  const lines = around(count, length).map(
    ([x, y]) => `M${px(x * 0.32)} ${px(y * 0.32)}L${px(x)} ${px(y)}`,
  );
  return path(lines.join(''), { stroke, 'stroke-width': 2, 'stroke-linecap': 'round' });
}

const MAX_TRIES = 400;

interface FireworkPlan {
  readonly count: number;
  // The size of the next firework. A larger number of tries means that the sky is more full.
  readonly sizeOf: (tries: number) => number;
  readonly top: number;
  readonly bottom: number;
  // The box around a firework of a size, as the distance from its centre.
  readonly reachOf: (size: number) => number;
}

// Places fireworks at random free places between the top and the bottom.
export function scatterFireworks(
  { width, placer }: { readonly width: number; readonly placer: Placer },
  random: Random,
  { count, sizeOf, top, bottom, reachOf }: FireworkPlan,
): string {
  let fireworks = '';
  let placed = 0;
  for (let tries = 0; placed < count && tries < MAX_TRIES; tries++) {
    const size = sizeOf(tries);
    const x = size + random() * (width - 2 * size);
    const y = top + size + random() * (bottom - top - 2 * size);
    const reach = reachOf(size);
    const box: Box = { x: x - reach, y: y - reach, width: reach * 2, height: reach * 2 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    fireworks += firework(x, y, size, placed, random);
    placed++;
  }
  return fireworks;
}
