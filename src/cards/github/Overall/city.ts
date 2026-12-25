// The GitHub city card: an Indian city at night. Each building is one day, week, month or year.
// A busier one is a taller building, and the moon shows the current streak.

import {
  type CardEntry,
  ellipse,
  formatDate,
  formatNumber,
  itemAt,
  rect,
  seededRandom,
  text,
  type Theme,
  type View,
} from '../../../shared/index.ts';
import {
  blurFilter,
  cardHeight,
  type CardOptions,
  createPlacer,
  drawFacts,
  drawRating,
  drawStars,
  drawTitle,
  type Fact,
  HALF_WIDTH,
  isFullWidth,
  LEFT,
  renderCard,
  SKY_ANIMATIONS,
  verticalGradient,
} from '../../utils/index.ts';
import { drawCity } from './buildings.ts';
import type { Context, GithubData } from './context.ts';
import { drawLandmarks } from './landmarks.ts';
import { GROUND_Y } from './layout.ts';
import { drawFireworks, drawKites, drawMeteors, drawMoon } from './sky.ts';
import { drawBackRow, drawFarCity, drawStreet } from './street.ts';
import { drawTabs, totalOf, viewAnimation, viewLayer, type ViewTotal } from './views.ts';

const SEED = 21;
const SKY = { top: '#0a0d20', middle: '#1d2452', bottom: '#46407f' };
const MARBLE = { top: '#dfe2f6', bottom: '#8e94c6' };
const HORIZON = '#ff9933';
const LAST_YEAR = 'in the last year';

const ANIMATIONS = {
  train:
    '@keyframes ride{from{transform:translateX(-300px)}to{transform:translateX(980px)}}' +
    '.train{animation:ride 16s linear infinite}',
  flag:
    '@keyframes wave{50%{transform:scaleX(.68)}}' +
    '.flag{animation:wave 1.4s ease-in-out infinite}',
  rise:
    '@keyframes rise{from{transform:translateY(220px)}}' +
    '.rise{animation:rise 1.6s cubic-bezier(.2,.8,.2,1)}',
  meteor: SKY_ANIMATIONS.meteor,
  firework: SKY_ANIMATIONS.firework,
  kite:
    '@keyframes kite{from{transform:rotate(-7deg) translateY(-2px)}' +
    'to{transform:rotate(7deg) translateY(3px)}}' +
    '.kite{animation:kite 3.2s ease-in-out infinite alternate}',
};

interface CityOptions extends CardOptions {
  // The views to show in turn, in order. The first view shows when there is no motion.
  readonly views?: readonly View[];
}

export function renderGithubCity(
  { username, data }: CardEntry<'github'>,
  theme: Theme,
  { width = HALF_WIDTH, views = ['weeks'] }: CityOptions = {},
): string {
  if (views.length === 0) throw new Error('The GitHub city card has no views.');
  const full = isFullWidth(width);
  const height = cardHeight(full);
  const placer = createPlacer(width);
  const ctx: Context = { data, theme, width, height, full, random: seededRandom(SEED), placer };
  const totals = views.map((view) => totalOf(view, data.contributions));
  // With 2 or more views, each view is a layer that shows in turn.
  const layersOf = (parts: readonly string[]) =>
    views.length > 1 ? parts.map((svg, i) => viewLayer(i, svg)) : parts;

  placer.reserve({ x: 14, y: 10, width: 260, height: 112 });
  const title = drawTitle(ctx, 'GitHub', username);
  const tabs = views.length > 1 ? drawTabs(ctx, views) : '';
  const moon = drawMoon(ctx);
  const cities = drawCities(ctx, views);
  // The shooting stars only pass by, so they do not keep their place from the kites
  // and the fireworks.
  const meteors = drawMeteors(ctx);
  const kites = drawKites(ctx);
  const fireworks = drawFireworks(ctx);

  const body = [
    rect(0, 0, width, height, 'url(#sky)'),
    drawStars(ctx),
    drawHorizon(width),
    meteors,
    fireworks,
    moon,
    kites,
    drawLandmarks(ctx),
    drawFarCity(ctx),
    drawBackRow(ctx),
    ...layersOf(cities.map((city) => city.buildings)),
    drawStreet(ctx),
    ...layersOf(cities.map((city) => city.labels + city.flag)),
    title,
    ...layersOf(totals.map((total) => drawTotal(theme, total))),
    tabs,
    drawFacts(ctx, factItems(data)),
  ].join('');
  const animations =
    views.length > 1 ? { ...ANIMATIONS, view: viewAnimation(views.length) } : ANIMATIONS;
  const label = labelOf(data, itemAt(totals, 0));
  return renderCard({ width, height, label, defs: drawDefs(), body, animations });
}

// The views never show at the same time, so each view places its flag in its own copy
// of the placer. The sky is the same for all views, so it keeps clear of the flags of all views.
function drawCities(ctx: Context, views: readonly View[]) {
  const layers = views.map((view) => ({ view, placer: ctx.placer.fork() }));
  const cities = layers.map(({ view, placer }) => drawCity({ ...ctx, placer }, view));
  for (const { placer } of layers) ctx.placer.reserve(...placer.boxes());
  return cities;
}

const drawHorizon = (width: number): string =>
  ellipse(width * 0.62, GROUND_Y, width * 0.55, 60, HORIZON, {
    opacity: '.3',
    filter: 'url(#blur)',
  });

// The number under the title counts the same days as the view, so it changes with the view.
const drawTotal = (theme: Theme, { total, text: note }: ViewTotal): string =>
  drawRating(theme, total) + text(LEFT, 111, 15, theme.soft, note);

const daysText = (count: number): string => `${formatNumber(count)} day${count === 1 ? '' : 's'}`;

function labelOf({ contributions }: GithubData, { total, text: note }: ViewTotal): string {
  const streak = daysText(contributions.currentStreak.length);
  return `GitHub: ${formatNumber(total)} ${note}, current streak ${streak}`;
}

function factItems(data: GithubData): Fact[] {
  const { length, start } = data.contributions.longestStreak;
  const streakNote = start ? `from ${formatDate(start, { withDay: true })}` : 'no streak yet';
  return [
    { label: 'Longest streak', value: daysText(length), note: streakNote },
    { label: 'Commits', value: formatNumber(data.totalCommits), note: LAST_YEAR },
    { label: 'Pull requests', value: formatNumber(data.totalPullRequests), note: LAST_YEAR },
    { label: 'Issues', value: formatNumber(data.totalIssues), note: LAST_YEAR },
  ];
}

function drawDefs(): string {
  const sky = verticalGradient('sky', [
    [0, SKY.top],
    [0.55, SKY.middle],
    [0.85, SKY.bottom],
  ]);
  const marble = verticalGradient('marble', [
    [0, MARBLE.top],
    [1, MARBLE.bottom],
  ]);
  return sky + marble + blurFilter(16, 100);
}
