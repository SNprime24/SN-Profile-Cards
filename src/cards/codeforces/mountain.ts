// The mountain of the Codeforces card: the hills, the rock, the snow, the ridge and the climber.

import {
  circle,
  element,
  group,
  itemAt,
  path,
  type Point,
  px,
  type Random,
} from '../../shared/index.ts';
import { type Context, isRated } from './context.ts';
import { flagShape, isAtHighest } from './labels.ts';
import { RANKS } from './ranks.ts';

const COLORS = {
  contour: '#dfe5ff',
  pole: '#fff',
  suit: '#ff8a4c',
  bag: '#ffd166',
  face: '#ffe0c2',
};
// The smallest distance between 2 peaks, so that their shadows do not cover each other.
const PEAK_GAP = { half: 17, full: 26 };
const FULL_PEAK_SCALE = 1.5;
const SNOW_DEPTH = 34;
const SNOW_STEP = 13;

// A high point of the ridge: a function from an offset to a point, as SVG path text.
export type Peak = (dx: number, dy: number) => string;

// The local high points of the ridge.
export function findPeaks({ ridge: { points }, full }: Context): Peak[] {
  const scale = full ? FULL_PEAK_SCALE : 1;
  const gap = full ? PEAK_GAP.full : PEAK_GAP.half;
  const peaks: Peak[] = [];
  let lastX = -Infinity;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = itemAt(points, i);
    const isPeak = y <= itemAt(points, i - 1)[1] && y <= itemAt(points, i + 1)[1];
    if (!isPeak || x - lastX < gap) continue;
    lastX = x;
    peaks.push((dx, dy) => `${px(x + dx * scale)} ${px(y + dy)}`);
  }
  return peaks;
}

const ridgePath = (points: readonly Point[]): string =>
  points.map(([x, y]) => `${px(x)} ${px(y)}`).join('L');

export function mountainPath({ ridge: { points }, width, height, now }: Context): string {
  const [, startY] = itemAt(points, 0);
  const end = `${width + 4} ${px(now[1] + 20)}V${height}z`;
  return `M-4 ${height}V${px(startY + 14)}L${ridgePath(points)}L${end}`;
}

export function drawHills({ rank, width, height }: Context): string {
  // Each point is [share of the width, y].
  const tops: Point[] = [
    [0.12, 236],
    [0.2, 268],
    [0.33, 190],
    [0.44, 244],
    [0.6, 176],
    [0.74, 226],
    [0.9, 168],
  ];
  const line = tops.map(([share, y]) => `${px(width * share)} ${y}`).join(' ');
  return path(`M-10 330L${line} ${width + 10} 214V${height}H-10z`, { fill: rank.hills });
}

export function drawMountain(ctx: Context, peaks: readonly Peak[], rock: string): string {
  const shadows = peaks.map((at) => peakShadow(at, ctx.random)).join('');
  return (
    path(mountainPath(ctx), { fill: 'url(#rock)' }) +
    group({ 'clip-path': 'url(#mountain)' }, shadows + rock + drawSnow(ctx))
  );
}

function peakShadow(at: Peak, random: Random): string {
  const bend = random() * 12;
  const left = [at(-4, 24), at(5, 44 + bend), at(-6, 72), at(7, 104 + bend), at(-2, 150)];
  const right = [at(46, 150), at(30, 96), at(34, 60)];
  return path(`M${at(0, 0)}L${left.join(' ')}L${right.join(' ')}z`, { fill: 'url(#shadow)' });
}

// The snow above a line near the highest rating.
function drawSnow(ctx: Context): string {
  const { rank, width, random } = ctx;
  if (!rank.snow || !isRated(ctx)) return '';
  const snowY = ctx.ridge.y(ctx.facts.highest) + SNOW_DEPTH;
  const edge: string[] = [];
  for (let x = 0; x <= width + 14; x += SNOW_STEP) {
    const wave = edge.length % 2 ? 9 : -6;
    edge.push(`${x} ${px(snowY + wave + (random() - 0.5) * 6)}`);
  }
  return path(`M0 0L${edge.join('L')}L${width + 14} 0z`, { fill: rank.snow });
}

// A dotted line at each rank.
export function drawContours(ctx: Context): string {
  if (!isRated(ctx)) return '';
  const { facts, width, ridge } = ctx;
  const dots = { stroke: COLORS.contour, 'stroke-opacity': '.28', 'stroke-dasharray': '2 6' };
  return RANKS.filter(({ from }) => from > ridge.bottom && from < ridge.top)
    .filter((rank) => rank !== facts.next)
    .map((rank) => path(`M0 ${px(ridge.y(rank.from))}H${width}`, dots))
    .join('');
}

export function drawRidgeLine({ facts, ridge }: Context): string {
  if (!facts.rated) return '';
  return element('path', {
    class: 'ridge',
    pathLength: 100,
    d: `M${ridgePath(ridge.points)}`,
    fill: 'none',
    stroke: 'url(#ranks)',
    'stroke-width': 3.2,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  });
}

// The climber at the rating now, with a flag or a pole in the hand.
export function drawClimber(ctx: Context): string {
  if (!isRated(ctx)) return '';
  const { facts, theme, now } = ctx;
  const { suit } = COLORS;
  const round = { 'stroke-linecap': 'round' };
  const hand = isAtHighest(facts)
    ? flagShape(12, 2, theme)
    : path('M9 -14l3 15', { stroke: COLORS.pole, 'stroke-width': 1.5 });
  const legs = { stroke: suit, 'stroke-width': 3.6, fill: 'none', ...round };
  const climber = [
    hand,
    path('M-1 0l1 -9 5 9M0 -9l1 -8', { ...legs, 'stroke-linejoin': 'round' }),
    path('M1 -15l9 2', { stroke: suit, 'stroke-width': 2.6, ...round }),
    element('rect', { x: -6, y: -19, width: 6, height: 9, rx: 2, fill: COLORS.bag }),
    circle(2, -22, 3.8, COLORS.face),
    path('M-2 -23a4 4 0 0 1 8 0z', { fill: theme.accent }),
  ].join('');
  const place = { transform: `translate(${px(now[0])} ${px(now[1] - 2)})` };
  return group({ class: 'climber' }, group(place, climber));
}
