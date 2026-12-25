// The CodeChef card: a lantern festival at night. One lantern is lit for each star,
// the rating history is a string of bulbs, and a crowd walks between the food stalls.

import {
  type CardEntry,
  formatDate,
  formatNumber,
  rect,
  seededRandom,
  type Theme,
} from '../../shared/index.ts';
import {
  badgeWidth,
  blurFilter,
  cardHeight,
  type CardOptions,
  createPlacer,
  drawBadge,
  drawFacts,
  drawOutlineBadge,
  drawRating,
  drawStars,
  drawTitle,
  drawUnrated,
  type Fact,
  HALF_WIDTH,
  isFullWidth,
  LEFT,
  renderCard,
  SKY_ANIMATIONS,
  verticalGradient,
} from '../utils/index.ts';
import { bandsOf, drawBands, drawBulbs, drawGoal } from './chart.ts';
import type { CodechefData, Context } from './context.ts';
import { drawFireworks, drawLanterns, drawPoles, lanternSpots } from './festival.ts';
import { buildChart, lastPlace } from './scale.ts';
import { starsOf } from './stars.ts';
import { drawCrowd, drawStalls } from './street.ts';

const SEED = 7;
const SKY = { top: '#070a1c', middle: '#18204a', bottom: '#3a2f6a' };
const STARS_HEIGHT = 200;
const BADGE_Y = 97;
const BADGE_SIZE = 18;
const NONE = '–';
const NO_CONTEST = 'after the first contest';

const ANIMATIONS = {
  lantern:
    '@keyframes sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}' +
    '.lantern{animation:sway 2.6s ease-in-out infinite alternate}',
  bulb: '@keyframes glow{50%{opacity:.35}}.bulb{animation:glow 3s ease-in-out infinite}',
  firework: SKY_ANIMATIONS.firework,
  walker:
    '@keyframes stroll{0%{transform:translate(-18px,0)}25%{transform:translate(-9px,-1px)}' +
    '50%{transform:translate(0,0)}75%{transform:translate(9px,-1px)}' +
    '100%{transform:translate(18px,0)}}' +
    '.walker{animation:stroll 8s ease-in-out infinite alternate}',
};

export function renderCodechef(
  { username, data }: CardEntry<'codechef'>,
  theme: Theme,
  { width = HALF_WIDTH }: CardOptions = {},
): string {
  const full = isFullWidth(width);
  const height = cardHeight(full);
  const lastContest = data.history.at(-1);
  const ratings = data.history.map((contest) => contest.rating);
  const chart = buildChart(ratings, width, full);
  const ctx: Context = {
    data,
    theme,
    width,
    height,
    full,
    rating: lastContest ? (data.rating ?? lastContest.rating) : null,
    random: seededRandom(SEED),
    chart,
    placer: createPlacer(
      width,
      chart.points.map(({ place }) => place),
    ),
  };

  // The order is the priority for the free places.
  const header = drawHeader(ctx, username);
  reservePlaces(ctx);
  const goal = drawGoal(ctx);
  const fireworks = drawFireworks(ctx);
  const bulbs = drawBulbs(ctx);

  const body = [
    rect(0, 0, width, height, 'url(#sky)'),
    drawStars(ctx, { height: STARS_HEIGHT }),
    fireworks,
    drawBands(ctx),
    drawPoles(ctx),
    goal,
    bulbs,
    drawStalls(ctx),
    drawCrowd(ctx),
    drawLanterns(ctx),
    header,
    drawFacts(ctx, factItems(data)),
  ].join('');
  const sky = verticalGradient('sky', [
    [0, SKY.top],
    [0.4, SKY.middle],
    [0.75, SKY.bottom],
  ]);
  const defs = sky + blurFilter(9, 80);
  return renderCard({ width, height, label: labelOf(ctx), defs, body, animations: ANIMATIONS });
}

function labelOf({ data, rating }: Context): string {
  if (rating === null) return 'CodeChef: no rated contests yet';
  const highest = formatNumber(data.highestRating ?? 0);
  return `CodeChef: rating ${formatNumber(rating)}, ${data.stars} stars, highest ${highest}`;
}

// The lanterns, the band labels and the last bulb keep their places.
function reservePlaces(ctx: Context): void {
  const { chart, placer } = ctx;
  for (const [x, y] of lanternSpots(ctx)) {
    placer.reserve({ x: x - 18, y: y - 4, width: 36, height: 56 });
  }
  for (const band of bandsOf(ctx)) placer.reserve(band.labelBox);
  if (ctx.rating === null) return;
  const [nowX, nowY] = lastPlace(chart);
  placer.reserve({ x: nowX - 12, y: nowY - 12, width: 24, height: 24 });
}

// The rating, a badge with the stars, and an outlined badge with the division.
function drawHeader(ctx: Context, username: string): string {
  const { data, theme, rating, placer } = ctx;
  placer.reserve({ x: 14, y: 10, width: 150, height: 120 });
  const title = drawTitle(ctx, 'CodeChef', username);
  if (rating === null) return title + drawUnrated(theme);
  const label = `${data.stars} ★`;
  const badge = drawBadge(LEFT, BADGE_Y, BADGE_SIZE, starsOf(rating), label, theme);
  const divisionX = LEFT + 10 + badgeWidth(label, BADGE_SIZE);
  const division = data.division ? drawOutlineBadge(divisionX, BADGE_Y, data.division, theme) : '';
  return title + drawRating(theme, rating) + badge + division;
}

const rankText = (rank: number | null): string => (rank ? `#${formatNumber(rank)}` : NONE);

function factItems(data: CodechefData): Fact[] {
  const { history, highestRating, contests } = data;
  const highest = Math.max(...history.map((contest) => contest.rating));
  const highestContest = history.find((contest) => contest.rating === highest);
  const bestPlace = Math.min(...history.map((contest) => contest.place));
  const best = history.find((contest) => contest.place === bestPlace);
  return [
    {
      label: 'Global rank',
      value: rankText(data.globalRank),
      note: data.countryRank ? `country ${rankText(data.countryRank)}` : NO_CONTEST,
    },
    {
      label: 'Highest rating',
      value: highestRating ? formatNumber(highestRating) : NONE,
      note: highestContest ? formatDate(highestContest.date) : NO_CONTEST,
    },
    {
      label: 'Problems solved',
      value: formatNumber(data.problemsSolved),
      note: `in ${formatNumber(contests)} contest${contests === 1 ? '' : 's'}`,
    },
    {
      label: 'Best finish',
      value: best ? `#${formatNumber(best.place)}` : NONE,
      note: best ? formatDate(best.date, { withDay: true }) : NO_CONTEST,
    },
  ];
}
