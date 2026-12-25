// The night sky of the city card: the moon, the shooting stars, the fireworks and the kites.

import {
  BOLD,
  circle,
  formatNumber,
  group,
  itemAt,
  MIDDLE,
  path,
  px,
  seededRandom,
  SEMIBOLD,
  text,
} from '../../../shared/index.ts';
import {
  type Box,
  type Direction,
  meteor,
  meteorEnd,
  scatterFireworks,
} from '../../utils/index.ts';
import type { Context } from './context.ts';

const MOON = {
  light: '#f3dfa0',
  face: '#fbf0c8',
  crater: '#e6cf8c',
  number: '#2a2140',
  text: '#4a3a5c',
};
const MAX_TRIES = 300;

// The moon shows the current streak.
export function drawMoon({ data, width, full, placer }: Context): string {
  const place = full ? { x: width - 120, y: 96, r: 40 } : { x: width - 76, y: 92, r: 34 };
  const { x, y, r } = place;
  placer.reserve({ x: x - r, y: y - r, width: r * 2, height: r * 2 });
  const streak = formatNumber(data.contributions.currentStreak.length);
  const [size, noteY] = full ? [32, y + 24] : [28, y + 21];
  return [
    circle(x, y, r + 16, MOON.light, { opacity: '.3', filter: 'url(#blur)' }),
    circle(x, y, r, MOON.face),
    circle(x - r * 0.45, y - r * 0.4, r * 0.15, MOON.crater, { opacity: '.6' }),
    circle(x + r * 0.5, y + r * 0.55, r * 0.18, MOON.crater, { opacity: '.6' }),
    text(x, y + 6, size, MOON.number, streak, `${MIDDLE} ${BOLD}`),
    text(x, noteY, 12, MOON.text, 'day streak', `${MIDDLE} ${SEMIBOLD}`),
  ].join('');
}

// Each shooting star moves in a different direction.
const METEOR_DIRECTIONS: readonly Direction[] = [
  { angle: 0, flip: false },
  { angle: 8, flip: true },
  { angle: 18, flip: false },
];
const METEOR_SEED = 43;
const METEORS = { half: 2, full: 3 };
// Each shooting star starts at least this far from the others.
const METEOR_DISTANCE = { x: 90, y: 40 };
const EDGE = 8;

interface Meteor {
  readonly x: number;
  readonly y: number;
  readonly direction: Direction;
}

// Shooting stars in the open sky, clear of the title and the moon.
export function drawMeteors({ width, full, placer }: Context): string {
  const random = seededRandom(METEOR_SEED);
  const count = full ? METEORS.full : METEORS.half;
  // On the half-width card the title fills the top, so the shooting stars can start lower.
  const range = full ? 100 : 136;
  const isInCard = (box: Box) => box.x >= EDGE && box.x + box.width <= width - EDGE;
  const meteors: Meteor[] = [];
  for (let tries = 0; meteors.length < count && tries < MAX_TRIES; tries++) {
    const direction = itemAt(METEOR_DIRECTIONS, meteors.length % METEOR_DIRECTIONS.length);
    const [endX, endY] = meteorEnd(direction);
    const [x, y] = [20 + random() * (width - 40), 14 + random() * range];
    const size = { width: Math.abs(endX) + 8, height: endY + 8 };
    const box = { x: x + Math.min(0, endX) - 4, y: y - 4, ...size };
    const isNearOther = meteors.some(
      (other) =>
        Math.abs(other.x - x) < METEOR_DISTANCE.x && Math.abs(other.y - y) < METEOR_DISTANCE.y,
    );
    if (isInCard(box) && placer.isFree(box) && !isNearOther) meteors.push({ x, y, direction });
  }
  return meteors.map(({ x, y, direction }, i) => meteor(x, y, px(i * 3 + 1.5), direction)).join('');
}

const FIREWORK_SEED = 47;
const FIREWORKS = { half: 4, full: 7 };

// Fireworks in mixed colours, above the monuments.
export function drawFireworks(ctx: Context): string {
  const random = seededRandom(FIREWORK_SEED);
  return scatterFireworks(ctx, random, {
    count: ctx.full ? FIREWORKS.full : FIREWORKS.half,
    sizeOf: () => 10 + random() * 12,
    top: 24,
    bottom: 172,
    // The box is a little larger than the firework, so that the sparks do not touch the moon
    // or the text.
    reachOf: (size) => size + 4,
  });
}

// Kites with tails, in festival colours.
const KITE_COLORS = [
  { main: '#ff9933', second: '#ffffff' },
  { main: '#e0245e', second: '#ffd166' },
  { main: '#2f9e44', second: '#ffffff' },
  { main: '#4263eb', second: '#ff9933' },
  { main: '#ffd43b', second: '#e03131' },
];
const KITE_FRAME = '#2a2140';
const KITE_SEED = 31;
const KITES = { half: 3, full: 5 };

// The kites keep clear of the title and the moon.
export function drawKites({ width, full, placer }: Context): string {
  const random = seededRandom(KITE_SEED);
  const count = full ? KITES.full : KITES.half;
  let kites = '';
  let placed = 0;
  for (let tries = 0; placed < count && tries < MAX_TRIES; tries++) {
    const size = 11 + random() * 6;
    const [x, y] = [30 + random() * (width - 60), 40 + random() * 150];
    const reach = size + 6;
    const box = { x: x - reach, y: y - reach, width: size * 2 + 12, height: size * 2 + 50 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    kites += drawKite(x, y, size, placed);
    placed++;
  }
  return kites;
}

function drawKite(x: number, y: number, size: number, index: number): string {
  const { main, second } = itemAt(KITE_COLORS, index % KITE_COLORS.length);
  const [centerX, centerY] = [px(x), px(y)];
  const [left, right] = [px(x - size * 0.8), px(x + size * 0.8)];
  const [top, bottom] = [px(y - size), px(y + size)];
  const tail = `M${centerX} ${bottom}c-6 10 6 18 -2 28c-5 6 2 12 -3 18`;
  const upper = `M${centerX} ${top}L${right} ${centerY}L${centerX} `;
  const frame = `M${centerX} ${top}V${bottom}M${left} ${centerY}H${right}`;
  const delay = px(-index * 0.9);
  const style = `transform-origin:${centerX}px ${centerY}px;animation-delay:${delay}s`;
  const kite = [
    path(tail, { fill: 'none', stroke: second, 'stroke-width': 1.2, opacity: '.8' }),
    path(`${upper}${bottom}L${left} ${centerY}z`, { fill: main }),
    path(`${upper}${centerY}z`, { fill: second, opacity: '.85' }),
    path(frame, { stroke: KITE_FRAME, 'stroke-width': '.8', opacity: '.6' }),
  ].join('');
  return group({ class: 'kite', style }, kite);
}
