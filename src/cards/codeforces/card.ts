// The Codeforces card: the rating history as a mountain. The rank chooses the scene.

import {
  type CardEntry,
  element,
  formatDate,
  formatNumber,
  itemAt,
  path,
  px,
  rect,
  seededRandom,
  type Theme,
} from '../../shared/index.ts';
import {
  blurFilter,
  cardHeight,
  type CardOptions,
  createPlacer,
  drawFacts,
  drawStars,
  type Fact,
  HALF_WIDTH,
  isFullWidth,
  renderCard,
  verticalGradient,
} from '../utils/index.ts';
import type { Context } from './context.ts';
import { isRated } from './context.ts';
import { drawFlag, drawGoal, drawHeader, drawMilestones } from './labels.ts';
import {
  drawClimber,
  drawContours,
  drawHills,
  drawMountain,
  drawRidgeLine,
  findPeaks,
  mountainPath,
} from './mountain.ts';
import { RANKS } from './ranks.ts';
import { buildRidge } from './ridge.ts';
import { drawScene } from './scenes.ts';
import { ANIMATIONS } from './styles.ts';
import { type Facts, summarize } from './summary.ts';
import { drawTrees } from './trees.ts';

const SEED = 11;
// The width for each star in the sky. A higher scene has more stars.
const STAR_SPACING = { normal: 9, high: 3 };
const COLORS = { shadow: '#0a0d20', haloLight: '#ffe28a', halo: '#ffb83c' };
const RAY_COLORS = { start: '#ffe9a8', end: '#ffd45e' };
const NONE = '–';

export function renderCodeforces(
  { username, data }: CardEntry<'codeforces'>,
  theme: Theme,
  { width = HALF_WIDTH }: CardOptions = {},
): string {
  const facts = summarize(data);
  const full = isFullWidth(width);
  const height = cardHeight(full);
  const rank = facts.rated ? facts.rank : itemAt(RANKS, 0);
  const ridge = buildRidge(facts, width, full);
  const ctx: Context = {
    facts,
    theme,
    width,
    height,
    full,
    rank,
    ridge,
    placer: createPlacer(width, ridge.points),
    random: seededRandom(SEED),
    now: itemAt(ridge.points, -1),
  };

  // The order is the priority for the free places.
  const header = drawHeader(ctx, username);
  const flag = drawFlag(ctx);
  const goal = drawGoal(ctx);
  const trees = drawTrees(ctx);
  const milestones = drawMilestones(ctx);
  const peaks = findPeaks(ctx);
  const isHigh = rank.scene === 'space' || rank.scene === 'summit';
  const stars = drawStars(ctx, { spacing: isHigh ? STAR_SPACING.high : STAR_SPACING.normal });
  const scene = drawScene({ ...ctx, peaks });

  const body = [
    rect(0, 0, width, height, 'url(#sky)'),
    stars,
    scene.back,
    drawHills(ctx),
    drawMountain(ctx, peaks, scene.rock),
    drawContours(ctx),
    goal.line,
    drawRidgeLine(ctx),
    drawGround(ctx),
    scene.middle,
    milestones,
    goal.label,
    flag,
    drawClimber(ctx),
    scene.front,
    header,
    trees,
    drawFacts(ctx, factItems(facts)),
  ].join('');
  const label = labelOf(facts);
  return renderCard({ width, height, label, defs: drawDefs(ctx), body, animations: ANIMATIONS });
}

function labelOf(facts: Facts): string {
  if (!facts.rated) return 'Codeforces: no rated contests yet';
  const [rating, highest] = [formatNumber(facts.rating), formatNumber(facts.highest)];
  return `Codeforces: rating ${rating}, ${facts.rank.name}, highest ${highest}`;
}

function drawGround({ width, height, theme }: Context): string {
  const top = `V372Q${px(width * 0.25)} 350 ${px(width * 0.5)} 368T${width + 4} 356`;
  return path(`M-4 ${height}${top}V${height}z`, { fill: theme.ground });
}

function factItems(facts: Facts): Fact[] {
  return [bestFinish(facts), lastContest(facts), problemsSolved(facts), contests(facts)];
}

function bestFinish(facts: Facts): Fact {
  const label = 'Best finish';
  if (!facts.rated) return { label, value: NONE, note: 'after the first contest' };
  const { best, wins } = facts;
  const note =
    wins > 1 ? `won ${formatNumber(wins)} contests` : formatDate(best.date, { withDay: true });
  return { label, value: `#${formatNumber(best.place)}`, note };
}

function lastContest(facts: Facts): Fact {
  const label = 'Last contest';
  const gain = facts.rated ? facts.lastGain : null;
  if (gain === null) return { label, value: NONE, note: 'after 2 contests' };
  return { label, value: `${gain > 0 ? '+' : ''}${formatNumber(gain)}`, note: 'rating points' };
}

function problemsSolved({ solved, hardest }: Facts): Fact {
  const note = hardest ? `hardest rated ${formatNumber(hardest)}` : 'no rated problems yet';
  return { label: 'Problems solved', value: formatNumber(solved.total), note };
}

function contests(facts: Facts): Fact {
  const { length } = facts.history;
  const note =
    facts.rated && length > 1
      ? `rating went up in ${formatNumber(facts.gains)}`
      : `rated contest${length === 1 ? '' : 's'}`;
  return { label: 'Contests', value: formatNumber(length), note };
}

function drawDefs(ctx: Context): string {
  const { rank } = ctx;
  const [skyTop, skyMiddle, skyBottom] = rank.sky;
  const [rockTop, rockBottom] = rank.rock;
  return [
    element('clipPath', { id: 'mountain' }, element('path', { d: mountainPath(ctx) })),
    verticalGradient('sky', [
      [0, skyTop],
      [0.28, skyMiddle],
      [0.5, skyBottom],
    ]),
    verticalGradient('rock', [
      [0, rockTop],
      [0.6, rockBottom],
    ]),
    rankGradient(ctx),
    shadowGradient(),
    rank.scene === 'summit' ? summitGradients() : '',
    blurFilter(20, 40, 80),
  ].join('');
}

const stop = (color: string, opacity: string, offset?: string | number): string =>
  element('stop', { offset, 'stop-color': color, 'stop-opacity': opacity });

const shadowGradient = (): string =>
  element(
    'linearGradient',
    { id: 'shadow', x2: 0, y2: 1 },
    stop(COLORS.shadow, '.42') + stop(COLORS.shadow, '0', 1),
  );

// The ridge line changes its colour at each rank.
function rankGradient(ctx: Context): string {
  if (!isRated(ctx)) return '';
  const { ridge } = ctx;
  const share = (rating: number) => {
    const exact = (rating - ridge.bottom) / (ridge.top - ridge.bottom);
    return Math.round(Math.min(1, Math.max(0, exact)) * 1e4) / 1e4;
  };
  const stops = RANKS.flatMap((rank, i) =>
    [rank.from, RANKS[i + 1]?.from ?? Infinity].map((rating) =>
      element('stop', { offset: share(rating), 'stop-color': rank.color }),
    ),
  );
  const line = { x1: 0, x2: 0, y1: px(ridge.y(ridge.bottom)), y2: px(ridge.y(ridge.top)) };
  const attributes = { id: 'ranks', gradientUnits: 'userSpaceOnUse', ...line };
  return element('linearGradient', attributes, stops.join(''));
}

// The golden light at the summit, and its rays.
function summitGradients(): string {
  const light =
    stop(COLORS.haloLight, '.85') + stop(COLORS.halo, '.4', '.35') + stop(COLORS.halo, '0', 1);
  const ray = stop(RAY_COLORS.start, '.4') + stop(RAY_COLORS.end, '0', '.8');
  return (
    element('radialGradient', { id: 'halo' }, light) +
    element('linearGradient', { id: 'ray', x2: 0, y1: 1, y2: 0 }, ray)
  );
}
