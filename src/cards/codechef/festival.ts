// The festival above the chart: the poles, the rope with 7 lanterns, and the fireworks.

import {
  circle,
  ellipse,
  group,
  itemAt,
  MIDDLE,
  path,
  type Point,
  px,
  rect,
  seededRandom,
  text,
} from '../../shared/index.ts';
import { scatterFireworks } from '../utils/index.ts';
import type { Context } from './context.ts';
import { POLE_INSET, POLE_TOP, SKY_BOTTOM, STREET_Y } from './layout.ts';
import { STARS } from './stars.ts';

const LANTERNS = 7;
const POLE = {
  wood: '#3b2b35',
  side: '#5a4350',
  cap: '#2a1f28',
  light: '#ffcf70',
  lamp: '#ffe7b0',
};
const LANTERN = { unlit: '#2a3160', frame: '#0a0d20', star: '#fff8e0', unlitStar: '#4b5696' };
const ROPE = '#8d97c4';
const ROPE_SAG = 24;
const ROPE_STEP = 8;
// The space between a pole and the lantern next to it.
const ROPE_INSET = 32;

export function drawPoles({ width }: Context): string {
  return [POLE_INSET, width - POLE_INSET].map(drawPole).join('');
}

function drawPole(x: number): string {
  const height = STREET_Y - POLE_TOP;
  const lampY = POLE_TOP - 9;
  return (
    rect(x - 3, POLE_TOP, 6, height, POLE.wood) +
    rect(x - 3, POLE_TOP, 2, height, POLE.side) +
    rect(x - 6, POLE_TOP - 4, 12, 5, POLE.cap, 'rx="1.5"') +
    circle(x, lampY, 12, POLE.light, { opacity: '.35', filter: 'url(#blur)' }) +
    circle(x, lampY, 4.5, POLE.lamp)
  );
}

// The rope hangs from the top of one pole to the top of the other pole.
function ropeY(x: number, width: number): number {
  const share = (x - POLE_INSET) / (width - 2 * POLE_INSET);
  return POLE_TOP + 4 + Math.sin(share * Math.PI) * ROPE_SAG;
}

export function lanternSpots({ width }: Pick<Context, 'width'>): Point[] {
  const start = POLE_INSET + ROPE_INSET;
  const gap = (width - POLE_INSET - ROPE_INSET - start) / (LANTERNS - 1);
  return Array.from({ length: LANTERNS }, (_, i) => {
    const x = start + i * gap;
    return [x, ropeY(x, width)];
  });
}

// 7 lanterns on the rope. One is lit for each star, in the colour of that star.
export function drawLanterns(ctx: Context): string {
  const right = ctx.width - POLE_INSET;
  const points: string[] = [];
  for (let x = POLE_INSET; x < right; x += ROPE_STEP) {
    points.push(`${px(x)} ${px(ropeY(x, ctx.width))}`);
  }
  points.push(`${px(right)} ${px(ropeY(right, ctx.width))}`);
  const rope = path(`M${points.join('L')}`, { fill: 'none', stroke: ROPE, 'stroke-width': 1.5 });
  const lanterns = lanternSpots(ctx).map((spot, i) => drawLantern(spot, i, i < ctx.data.stars));
  return rope + lanterns.join('');
}

function drawLantern([x, y]: Point, index: number, isLit: boolean): string {
  const color = isLit ? itemAt(STARS, index).color : LANTERN.unlit;
  const middle = y + 26;
  const glow = circle(x, middle, 24, color, { opacity: '.45', filter: 'url(#blur)' });
  const ribs = [
    `M${px(x - 13)} ${px(y + 20)}h26`,
    `M${px(x - 14)} ${px(middle)}h28`,
    `M${px(x - 13)} ${px(y + 32)}h26`,
  ].join('');
  const place = `transform-origin:${px(x)}px ${px(y)}px;animation-delay:${px(-index * 0.5)}s`;
  const lantern = [
    isLit ? glow : '',
    path(`M${px(x)} ${px(y)}v8`, { stroke: ROPE }),
    rect(x - 7, y + 7, 14, 4, LANTERN.frame),
    ellipse(x, middle, 14.5, 16, color),
    path(ribs, { stroke: LANTERN.frame, 'stroke-opacity': '.3' }),
    rect(x - 7, y + 41, 14, 4, LANTERN.frame),
    text(x, y + 32, 16, isLit ? LANTERN.star : LANTERN.unlitStar, '★', MIDDLE),
  ].join('');
  return group({ class: 'lantern', style: place }, lantern);
}

// Fireworks in mixed colours, on every card. A higher star level adds more fireworks.
export function drawFireworks(ctx: Context): string {
  // Each star level has its own layout of fireworks.
  const random = seededRandom(23 + ctx.data.stars * 7);
  return scatterFireworks(ctx, random, {
    count: (ctx.full ? 9 : 6) + ctx.data.stars,
    // The size gets smaller when the sky is full.
    sizeOf: (tries) => 11 + random() * Math.max(4, 17 - tries / 25),
    top: 20,
    bottom: SKY_BOTTOM,
    reachOf: (size) => size * 0.75,
  });
}
