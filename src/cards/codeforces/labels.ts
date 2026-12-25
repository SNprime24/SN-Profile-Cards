// The labels of the Codeforces card: the header, the flag, the next rank and the milestones.

import {
  BOLD,
  circle,
  element,
  formatDate,
  formatNumber,
  halo,
  itemAt,
  path,
  type Point,
  px,
  SEMIBOLD,
  text,
  type Theme,
} from '../../shared/index.ts';
import { badgeWidth, drawBadge, drawRating, drawTitle, drawUnrated, LEFT } from '../utils/index.ts';
import { type Context, isRated, rankName, type RatedContext } from './context.ts';
import { type Rank, RANKS } from './ranks.ts';
import type { RatedFacts } from './summary.ts';

const WHITE = '#fff';
// The rank badge under the rating.
const BADGE_Y = 97;
const BADGE_SIZE = { normal: 18, small: 15 };
const MAX_HALF_BADGE_WIDTH = 160;
const GOAL_SIZE = 14;
const GOAL_HEIGHT = 24;
// The badges of the ranks that the user reached.
const MILESTONE_SIZE = 15;
const MILESTONE_HEIGHT = 46;
const MILESTONE_GAPS = [15, 34, 60, 88];
const MAX_MILESTONES = { half: 3, full: 5 };
const HIGHEST_LETTER_WIDTH = 7.8;

export function drawHeader(ctx: Context, username: string): string {
  const { theme, full, rank, placer } = ctx;
  placer.reserve({ x: 14, y: 10, width: 150, height: 84 });
  const title = drawTitle(ctx, 'Codeforces', username);
  if (!isRated(ctx)) {
    placer.reserve({ x: 14, y: 92, width: 170, height: 28 });
    return title + drawUnrated(theme);
  }
  const [nowX, nowY] = ctx.now;
  const { name, size, width } = rankBadge(rank, full);
  placer.reserve(
    { x: 14, y: 92, width: width + 16, height: 38 },
    { x: nowX - 14, y: nowY - 44, width: 34, height: 50 },
  );
  const badge = drawBadge(LEFT, BADGE_Y, size, rank, name, theme);
  return title + drawRating(theme, ctx.facts.rating) + badge;
}

function rankBadge(rank: Rank, full: boolean) {
  const name = rankName(rank, full);
  const fits = full || badgeWidth(name, BADGE_SIZE.normal) <= MAX_HALF_BADGE_WIDTH;
  const size = fits ? BADGE_SIZE.normal : BADGE_SIZE.small;
  return { name, size, width: badgeWidth(name, size) };
}

export function flagShape(x: number, y: number, theme: Theme): string {
  const pole = path(`M${px(x)} ${px(y)}v-32`, { stroke: WHITE, 'stroke-width': 2.2 });
  const cloth = element('path', {
    class: 'flag',
    style: `transform-origin:${px(x)}px ${px(y)}px`,
    d: `M${px(x)} ${px(y - 32)}l22 7 -22 8z`,
    fill: theme.accent,
  });
  return pole + cloth;
}

export const isAtHighest = (facts: RatedFacts): boolean =>
  facts.highestIndex === facts.history.length - 1;

// The flag on the highest rating. When that is the rating now, the climber holds the flag.
export function drawFlag(ctx: Context): string {
  if (!isRated(ctx) || isAtHighest(ctx.facts)) return '';
  const { facts, theme, rank, ridge, placer } = ctx;
  const [x, y] = [ridge.x(facts.highestIndex), ridge.y(facts.highest)];
  const label = `Highest ${formatNumber(facts.highest)}`;
  const width = label.length * HIGHEST_LETTER_WIDTH;
  placer.reserve({ x: x - 4, y: y - 36, width: 32, height: 40 });
  const above: Point = [x - 12, y - 71];
  const spot = placer.place(width, 32, [
    above,
    [x - width + 8, y - 71],
    [x + 28, y - 46],
    [x - width - 10, y - 46],
    [x - width / 2, y - 84],
  ]) ?? { x: above[0], y: above[1] };
  const outline = halo(rank.sky[0]);
  const date = formatDate(itemAt(facts.history, facts.highestIndex).date);
  return (
    flagShape(x, y, theme) +
    text(spot.x, spot.y + 14, 15, theme.text, label, `${BOLD} ${outline}`) +
    text(spot.x, spot.y + 31, 13, theme.soft, date, outline)
  );
}

// A dashed line at the next rank, with the points that are missing.
export function drawGoal(ctx: Context): { line: string; label: string } {
  if (!isRated(ctx) || !ctx.facts.next) return { line: '', label: '' };
  const { theme, width, full, rank, ridge, placer } = ctx;
  const { next, rating } = ctx.facts;
  const [nowX] = ctx.now;
  const y = ridge.y(next.from);
  const missing = formatNumber(next.from - rating);
  const label = full ? `${missing} points to ${next.name}` : `+${missing} to ${next.short}`;
  const labelWidth = badgeWidth(label, GOAL_SIZE);
  const right = width - 14 - labelWidth;
  const columns = [
    nowX - 18 - labelWidth,
    nowX - 40 - labelWidth,
    (width - labelWidth) / 2,
    width * 0.4,
    right,
    width * 0.3,
  ];
  const spot = placer.place(labelWidth, GOAL_HEIGHT, [
    ...columns.map((x): Point => [x, y - 29]),
    [right, 46],
    [width * 0.42, 46],
    [width * 0.42, 12],
    ...columns.map((x): Point => [x, y + 6]),
  ]);
  // The line starts after the badge of the rank when they have the same height.
  const start = y > 88 && y < 132 ? 34 + rankBadge(rank, full).width : 0;
  const dashes = { stroke: next.color, 'stroke-width': 1.6, 'stroke-dasharray': '7 6' };
  return {
    line: path(`M${px(start)} ${px(y)}H${width}`, dashes),
    label: spot ? drawBadge(spot.x, spot.y, GOAL_SIZE, next, label, theme) : '',
  };
}

// The first contest at each rank. The highest ranks get a badge first, when there is a free place.
export function drawMilestones(ctx: Context): string {
  if (!isRated(ctx)) return '';
  const { history, highest } = ctx.facts;
  const start = itemAt(history, 0).rating;
  const reached = RANKS.filter(({ from }) => from > start && from <= highest).reverse();
  let badgesLeft = ctx.full ? MAX_MILESTONES.full : MAX_MILESTONES.half;
  let dots = '';
  let badges = '';
  for (const rank of reached) {
    const index = history.findIndex(({ rating }) => rating >= rank.from);
    const contest = itemAt(history, index);
    const [x, y] = [ctx.ridge.x(index), ctx.ridge.y(contest.rating)];
    const badge = badgesLeft > 0 ? milestoneBadge(ctx, rank, [x, y], contest.date) : null;
    if (badge !== null) {
      badgesLeft--;
      badges += badge;
    }
    const [r, lineWidth] = badge === null ? [3.5, 2] : [5.5, 3];
    dots += circle(x, y, r, WHITE, { stroke: rank.color, 'stroke-width': lineWidth });
  }
  return dots + badges;
}

// The badge of a rank below its point on the ridge, or null when there is no free place.
function milestoneBadge(ctx: RatedContext, rank: Rank, [x, y]: Point, date: string) {
  const { theme, full, placer } = ctx;
  const label = `${rankName(rank, full)} ${formatNumber(rank.from)}`;
  const width = badgeWidth(label, MILESTONE_SIZE);
  const places = MILESTONE_GAPS.flatMap((gap): Point[] => [
    [x - 6, y + gap],
    [x - width + 6, y + gap],
    [x - width / 2, y + gap],
  ]);
  const spot = placer.place(width + 4, MILESTONE_HEIGHT, places);
  if (!spot) return null;
  const line = { stroke: rank.color, 'stroke-width': 2.5 };
  const dateLook = `${SEMIBOLD} ${halo(ctx.rank.rock[1])}`;
  return (
    path(`M${px(x)} ${px(y)}V${px(spot.y + 4)}`, line) +
    drawBadge(spot.x, spot.y, MILESTONE_SIZE, rank, label, theme) +
    text(spot.x + 2, spot.y + 41, 14, theme.text, formatDate(date), dateLook)
  );
}
