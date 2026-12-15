// The GitHub city card: an Indian city at night. Each building is one day, week, month or year of contributions:
// a busier one is a taller building, and the lit windows show the busy days. The moon shows the current streak.
// The Taj Mahal and India Gate stand behind the city, kites fly in the sky, and an Indian Railways train passes.

import { formatDate, formatNumber, px, rect, seededRandom, text } from '../../../svg.js';
import { blurFilter, renderCard, verticalGradient } from '../../utils/card.js';
import { drawFacts } from '../../utils/facts.js';
import { drawRating, drawTitle } from '../../utils/header.js';
import { cardHeight, HALF_WIDTH, isFullWidth } from '../../utils/layout.js';
import { createPlacer } from '../../utils/placer.js';
import { drawStars, SKY_ANIMATIONS } from '../../utils/sky.js';
import { drawCity } from './buildings.js';
import { drawLandmarks } from './landmarks.js';
import { GROUND_Y } from './layout.js';
import { drawFireworks, drawKites, drawMeteors, drawMoon } from './sky.js';
import { drawBackRow, drawFarCity, drawStreet } from './street.js';
import { drawTabs, totalOf, VIEW_SECONDS, viewAnimation, VIEWS } from './views.js';

export { VIEWS };

const SKY = ['#0a0d20', '#1d2452', '#46407f'];

const ANIMATIONS = {
  train: '@keyframes ride{from{transform:translateX(-300px)}to{transform:translateX(980px)}}.train{animation:ride 16s linear infinite}',
  flag: '@keyframes wave{50%{transform:scaleX(.68)}}.flag{animation:wave 1.4s ease-in-out infinite}',
  rise: '@keyframes rise{from{transform:translateY(220px)}}.rise{animation:rise 1.6s cubic-bezier(.2,.8,.2,1)}',
  meteor: SKY_ANIMATIONS.meteor,
  firework: SKY_ANIMATIONS.firework,
  kite: '@keyframes kite{from{transform:rotate(-7deg) translateY(-2px)}to{transform:rotate(7deg) translateY(3px)}}.kite{animation:kite 3.2s ease-in-out infinite alternate}',
};

export function renderGithubCity(entry, theme, { width = HALF_WIDTH, views = ['weeks'] } = {}) {
  const unknown = views.filter((view) => !VIEWS.includes(view));
  if (views.length === 0 || unknown.length > 0) throw new Error(`GitHub city views must be some of ${VIEWS.join(', ')}. Not valid: ${unknown.join(', ') || 'no views'}`);
  const { data } = entry;
  const full = isFullWidth(width);
  const height = cardHeight(full);
  const ctx = { data, theme, width, height, full, random: seededRandom(21), placer: createPlacer(width) };
  const totals = views.map((view) => totalOf(view, data.contributions));

  ctx.placer.reserve({ x: 14, y: 10, width: 260, height: 112 });
  const title = drawTitle(ctx, 'GitHub', entry.username);
  const tabs = views.length > 1 ? drawTabs(ctx, views) : '';
  const moon = drawMoon(ctx);
  // The views never show at the same time, so each view places its flag in its own copy of the placer.
  // The sky is the same for all views, so it keeps clear of the flags of all views.
  const placers = views.map(() => ctx.placer.fork());
  const cities = views.map((view, i) => drawCity({ ...ctx, placer: placers[i] }, view));
  for (const placer of placers) ctx.placer.reserve(...placer.boxes());
  // With 2 or more views, each view is a layer that shows in turn. The first view shows when there is no motion.
  const layer = (i, svg) => (views.length > 1 ? `<g class="view" style="animation-delay:${i * VIEW_SECONDS}s"${i > 0 ? ' opacity="0"' : ''}>${svg}</g>` : svg);
  // The number under the title counts the same days as the view, so it changes with the view.
  const header = title + totals.map((summary, i) => layer(i, drawRating(theme, summary.total) + text(24, 111, 15, theme.soft, summary.text))).join('');
  // The shooting stars only pass by, so they do not keep their place from the kites and the fireworks.
  const meteors = drawMeteors(ctx);
  const kites = drawKites(ctx);
  const fireworks = drawFireworks(ctx);
  const body = [
    rect(0, 0, width, height, 'url(#sky)'), drawStars(ctx), `<ellipse cx="${px(width * 0.62)}" cy="${GROUND_Y}" rx="${px(width * 0.55)}" ry="60" fill="#ff9933" opacity=".3" filter="url(#blur)"/>`,
    meteors, fireworks, moon, kites, drawLandmarks(ctx), drawFarCity(ctx), drawBackRow(ctx), ...cities.map((city, i) => layer(i, city.buildings)), drawStreet(ctx),
    ...cities.map((city, i) => layer(i, city.labels + city.flag)), header, tabs, drawFacts(ctx, factItems(data)),
  ].join('');

  const streak = data.contributions.currentStreak.length;
  const label = `GitHub: ${formatNumber(totals[0].total)} ${totals[0].text}, current streak ${formatNumber(streak)} day${streak === 1 ? '' : 's'}`;
  const defs = verticalGradient('sky', SKY, [0, 0.55, 0.85]) + verticalGradient('marble', ['#dfe2f6', '#8e94c6'], [0, 1]) +
    blurFilter(16, { x: '-100%', y: '-100%', width: '300%', height: '300%' });
  const animations = views.length > 1 ? { ...ANIMATIONS, view: viewAnimation(views.length) } : ANIMATIONS;
  return renderCard({ width, height, label, defs, body, animations });
}

function factItems({ contributions, totalCommits, totalPullRequests, totalIssues }) {
  const longest = contributions.longestStreak;
  return [
    ['Longest streak', `${formatNumber(longest.length)} day${longest.length === 1 ? '' : 's'}`, longest.start ? `from ${formatDate(longest.start, { withDay: true })}` : 'no streak yet'],
    ['Commits', formatNumber(totalCommits), 'in the last year'],
    ['Pull requests', formatNumber(totalPullRequests), 'in the last year'],
    ['Issues', formatNumber(totalIssues), 'in the last year'],
  ];
}
