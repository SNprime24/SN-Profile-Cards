// The CodeChef card: a lantern festival at night. One lantern is lit for each star,
// the rating history is a string of bulbs, and a crowd walks between the food stalls.

import { formatDate, formatNumber, MIDDLE, rect, seededRandom, text } from '../../svg.js';
import { badgeWidth, drawBadge } from '../utils/badge.js';
import { blurFilter, renderCard, verticalGradient } from '../utils/card.js';
import { drawFacts } from '../utils/facts.js';
import { drawRating, drawTitle, drawUnrated } from '../utils/header.js';
import { cardHeight, HALF_WIDTH, isFullWidth } from '../utils/layout.js';
import { createPlacer } from '../utils/placer.js';
import { drawStars } from '../utils/sky.js';
import { bands, buildChart, drawBands, drawBulbs, drawGoal } from './chart.js';
import { drawFireworks, drawLanterns, drawPoles, lanternSpots } from './festival.js';
import { starsOf } from './stars.js';
import { drawCrowd, drawStalls } from './street.js';

export { STARS, starsOf } from './stars.js';

const SKY = ['#070a1c', '#18204a', '#3a2f6a'];

const ANIMATIONS = {
  lantern: '@keyframes sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}.lantern{animation:sway 2.6s ease-in-out infinite alternate}',
  bulb: '@keyframes glow{50%{opacity:.35}}.bulb{animation:glow 3s ease-in-out infinite}',
  firework: '@keyframes burst{0%{transform:scale(.2);opacity:0}15%{opacity:1}60%,100%{transform:scale(1);opacity:0}}.firework{animation:burst 4.2s ease-out infinite}',
  walker: '@keyframes stroll{0%{transform:translate(-18px,0)}25%{transform:translate(-9px,-1px)}50%{transform:translate(0,0)}75%{transform:translate(9px,-1px)}100%{transform:translate(18px,0)}}.walker{animation:stroll 8s ease-in-out infinite alternate}',
};

export function renderCodechef(entry, theme, { width = HALF_WIDTH } = {}) {
  const data = entry.data;
  const full = isFullWidth(width);
  const height = cardHeight(full);
  const rated = data.history.length > 0;
  const rating = data.rating ?? data.history.at(-1)?.rating ?? null;
  const level = rated ? starsOf(rating) : null;
  const chart = buildChart(data.history, width, full);
  const placer = createPlacer(width, chart.points);
  const ctx = { data, theme, width, height, full, rated, rating, level, random: seededRandom(7), chart, placer };

  // The order is the priority for the free places.
  const header = drawHeader(ctx, entry.username);
  for (const { x, y } of lanternSpots(ctx)) placer.reserve({ x: x - 18, y: y - 4, width: 36, height: 56 });
  for (const band of bands(chart)) placer.reserve(band.labelBox);
  if (rated) placer.reserve({ x: chart.points.at(-1)[0] - 12, y: chart.points.at(-1)[1] - 12, width: 24, height: 24 });
  const goal = drawGoal(ctx);
  const fireworks = drawFireworks(ctx);
  const bulbs = drawBulbs(ctx);

  const body = [
    rect(0, 0, width, height, 'url(#sky)'), drawStars(ctx, { height: 200 }), fireworks, drawBands(ctx), drawPoles(ctx), goal,
    bulbs, drawStalls(ctx), drawCrowd(ctx), drawLanterns(ctx), header, drawFacts(ctx, factItems(data)),
  ].join('');

  const label = rated
    ? `CodeChef: rating ${formatNumber(rating)}, ${data.stars} stars, highest ${formatNumber(data.highestRating ?? 0)}`
    : 'CodeChef: no rated contests yet';
  const defs = verticalGradient('sky', SKY, [0, 0.4, 0.75]) + blurFilter(9, { x: '-80%', y: '-80%', width: '260%', height: '260%' });
  return renderCard({ width, height, label, defs, body, animations: ANIMATIONS });
}

// The rating, a badge with the stars, and an outlined badge with the division.
function drawHeader(ctx, username) {
  const { data, theme, rated, rating, level, placer } = ctx;
  placer.reserve({ x: 14, y: 10, width: 150, height: 120 });
  const title = drawTitle(ctx, 'CodeChef', username);
  if (!rated) return title + drawUnrated(theme);
  const starLabel = `${data.stars} ★`;
  let header = title + drawRating(theme, rating) + drawBadge(24, 97, 18, level, starLabel, theme);
  if (data.division) {
    const x = 34 + badgeWidth(starLabel, 18);
    const divisionWidth = badgeWidth(data.division, 15);
    header += rect(x, 97, divisionWidth, 28.8, 'none', `rx="5" stroke="${theme.soft}" stroke-width="1.5"`) +
      text(x + divisionWidth / 2, 116, 15, theme.soft, data.division, `${MIDDLE} font-weight="700"`);
  }
  return header;
}

function factItems(data) {
  const { history } = data;
  const best = history.length > 0 ? history.reduce((a, c) => (c.place < a.place ? c : a)) : null;
  const highestIndex = history.length > 0 ? history.findIndex((c) => c.rating === Math.max(...history.map((h) => h.rating))) : -1;
  const none = '–';
  return [
    ['Global rank', data.globalRank ? `#${formatNumber(data.globalRank)}` : none, data.countryRank ? `country #${formatNumber(data.countryRank)}` : 'after the first contest'],
    ['Highest rating', data.highestRating ? formatNumber(data.highestRating) : none, highestIndex >= 0 ? formatDate(history[highestIndex].date) : 'after the first contest'],
    ['Problems solved', formatNumber(data.problemsSolved), `in ${formatNumber(data.contests)} contest${data.contests === 1 ? '' : 's'}`],
    ['Best finish', best ? `#${formatNumber(best.place)}` : none, best ? formatDate(best.date, { withDay: true }) : 'after the first contest'],
  ];
}
