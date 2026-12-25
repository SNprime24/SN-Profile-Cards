// The rating chart: the star bands, the next star, and the rating history as a string of bulbs.

import {
  BOLD,
  circle,
  element,
  END,
  formatDate,
  formatNumber,
  halo,
  itemAt,
  path,
  type Point,
  px,
  rect,
  text,
} from '../../shared/index.ts';
import { badgeWidth, type Box, drawBadge } from '../utils/index.ts';
import type { Context } from './context.ts';
import { CHART, POLE_INSET } from './layout.ts';
import { lastPlace } from './scale.ts';
import { type StarLevel, STARS, starsOf } from './stars.ts';

const COLORS = { wire: '#6d79bd', highestBulb: '#fff6d8', ring: '#ffffff' };
const BAND_LABEL = { min: 11, half: 13, full: 14, width: 46 };
const GOAL_SIZE = 14;
const GOAL_HEIGHT = 24;
const HIGHEST_LETTER_WIDTH = 7.8;
const HIGHEST_HEIGHT = 32;
// The wire sags this far below the lower bulb, and a bulb has a glow around it.
const SAG = 6;
const GLOW = 7;
const HIGHEST_GLOW = 11;
const TWINKLE_SHARE = 0.35;

interface Band {
  readonly star: StarLevel;
  readonly top: number;
  readonly bottom: number;
  readonly labelSize: number;
  readonly labelY: number;
  readonly labelBox: Box;
}

// The star bands in the chart. Each one has a label at the right edge.
export function bandsOf({ chart, width, full }: Pick<Context, 'chart' | 'width' | 'full'>): Band[] {
  return STARS.flatMap((star, i) => {
    const from = Math.max(chart.low, star.from);
    const to = Math.min(chart.high, STARS[i + 1]?.from ?? Infinity);
    if (from >= to) return [];
    const [top, bottom] = [chart.y(to), chart.y(from)];
    // A thin band gets a smaller label, but every band gets one.
    const largest = full ? BAND_LABEL.full : BAND_LABEL.half;
    const labelSize = Math.max(BAND_LABEL.min, Math.min(largest, bottom - top - 3));
    const labelY = Math.min(bottom - 3, (top + bottom) / 2 + labelSize * 0.36);
    const labelBox = {
      x: width - BAND_LABEL.width,
      y: labelY - labelSize,
      width: BAND_LABEL.width,
      height: labelSize + 4,
    };
    return [{ star, top, bottom, labelSize, labelY, labelBox }];
  });
}

export function drawBands(ctx: Context): string {
  const { theme, width } = ctx;
  const look = `${END} font-weight="700" ${halo(theme.ink)}`;
  return bandsOf(ctx)
    .map(({ star: { stars, color }, top, bottom, labelSize, labelY }) => {
      const opacity = `opacity="${stars % 2 ? 0.07 : 0.12}"`;
      return (
        rect(0, top, width, bottom - top, color, opacity) +
        text(width - 14, labelY, labelSize, color, `${stars} ★`, look)
      );
    })
    .join('');
}

// A dashed line at the next star, with the points that are missing.
export function drawGoal({ chart, rating, theme, width, full, placer }: Context): string {
  const { next } = chart;
  if (!next || rating === null) return '';
  const y = chart.y(next.from);
  const missing = formatNumber(next.from - rating);
  const label = full ? `${missing} points to ${next.stars} ★` : `+${missing} to ${next.stars} ★`;
  const labelWidth = badgeWidth(label, GOAL_SIZE);
  const [nowX] = lastPlace(chart);
  const columns = [nowX - 14 - labelWidth, width / 2 - labelWidth / 2, width * 0.3, 40];
  const spot = placer.place(labelWidth, GOAL_HEIGHT, [
    ...columns.map((x): Point => [x, y - 29]),
    ...columns.map((x): Point => [x, y + 6]),
  ]);
  const dashes = { stroke: next.color, 'stroke-width': 1.6, 'stroke-dasharray': '7 6' };
  const badge = spot ? drawBadge(spot.x, spot.y, GOAL_SIZE, next, label, theme) : '';
  return path(`M0 ${px(y)}H${width}`, dashes) + badge;
}

// The parts of the wire, from the left pole through each contest to the right pole.
function wireParts({ chart, width }: Context): [start: Point, end: Point][] {
  const places = chart.points.map(({ place }) => place);
  const tied: Point[] = [
    [POLE_INSET, itemAt(places, 0)[1]],
    ...places,
    [width - POLE_INSET, lastPlace(chart)[1]],
  ];
  return tied.slice(1).map((end, i) => [itemAt(tied, i), end]);
}

// The lowest point of the bulb string between x1 and x2, with space for the bulbs.
export function stringBottom(ctx: Context, x1: number, x2: number): number {
  if (ctx.rating === null) return CHART.top + 40;
  const above = wireParts(ctx).filter(([start, end]) => end[0] >= x1 && start[0] <= x2);
  return Math.max(...above.flatMap(([start, end]) => [start[1], end[1]])) + SAG + GLOW + 1;
}

export function drawBulbs(ctx: Context): string {
  if (ctx.rating === null) return '';
  const { chart } = ctx;
  // The wire hangs a little between 2 bulbs, and its ends are tied to the poles.
  const parts = wireParts(ctx);
  const [startX, startY] = itemAt(parts, 0)[0];
  const curves = parts.map(([[x1, y1], [x2, y2]]) => {
    const middle = `${px((x1 + x2) / 2)} ${px(Math.max(y1, y2) + SAG)}`;
    return `Q${middle} ${px(x2)} ${px(y2)}`;
  });
  const wire = path(`M${px(startX)} ${px(startY)}${curves.join('')}`, {
    fill: 'none',
    stroke: COLORS.wire,
    'stroke-width': 1.4,
  });
  const bulbs = chart.points.map(({ index, rating, place }) =>
    drawBulb(ctx, place, starsOf(rating).color, index === chart.highestIndex),
  );
  // The newest contest gets a ring.
  const [nowX, nowY] = lastPlace(chart);
  const ring = circle(nowX, nowY, 9, 'none', { stroke: COLORS.ring, 'stroke-width': 2 });
  return wire + bulbs.join('') + ring + drawHighest(ctx);
}

function drawBulb({ random }: Context, [x, y]: Point, color: string, isHighest: boolean) {
  const twinkle = random() < TWINKLE_SHARE;
  const look = twinkle ? { class: 'bulb', style: `animation-delay:${px(random() * 4)}s` } : {};
  const bulb = element('circle', {
    ...look,
    cx: px(x),
    cy: px(y),
    r: isHighest ? 5.5 : 3.4,
    fill: isHighest ? COLORS.highestBulb : color,
  });
  return circle(x, y, isHighest ? HIGHEST_GLOW : GLOW, color, { opacity: '.25' }) + bulb;
}

// The label of the highest rating, at a free place near its bulb.
function drawHighest({ chart, data, theme, placer }: Context): string {
  const highest = chart.points.find(({ index }) => index === chart.highestIndex);
  if (!highest) return '';
  const label = `Highest ${formatNumber(data.highestRating ?? chart.highest)}`;
  const date = formatDate(itemAt(data.history, chart.highestIndex).date);
  const width = label.length * HIGHEST_LETTER_WIDTH;
  const spot = placer.place(width, HIGHEST_HEIGHT, placesNear(highest.place, width));
  if (!spot) return '';
  const outline = halo(theme.ink);
  return (
    text(spot.x, spot.y + 14, 15, theme.text, label, `${BOLD} ${outline}`) +
    text(spot.x, spot.y + 31, 13, theme.soft, date, outline)
  );
}

// Places for a label of a width near a point, the closest first.
function placesNear([x, y]: Point, width: number): Point[] {
  const near: Point[] = [
    [x - width / 2, y - 44],
    [x + 12, y - 36],
    [x - width - 12, y - 36],
    [x + 12, y + 4],
    [x - width - 12, y + 4],
    [x - width / 2, y + 14],
    [x - width / 2, y + 30],
    [x - width - 30, y + 20],
  ];
  const columns = [40, 80, 120, 180, 240, 320, -width - 40, -width - 80];
  const further = [16, 32, 48, 64].flatMap((dy) => columns.map((dx): Point => [x + dx, y + dy]));
  return [...near, ...further];
}
