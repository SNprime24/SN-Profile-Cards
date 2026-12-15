// The 2 LeetCode cards, in one garden at night.
// The problems card: a bonsai grows with the solved count, and its leaves show the mix of Easy, Medium and Hard.
// The contest card: a bamboo grove, one stalk for each contest, as tall as the rating after that contest.

import { formatDate, formatNumber, halo, MIDDLE, rect, seededRandom, text } from '../../svg.js';
import { badgeWidth, drawBadge } from '../utils/badge.js';
import { renderCard, verticalGradient } from '../utils/card.js';
import { drawFacts } from '../utils/facts.js';
import { drawRating, drawTitle, drawUnrated } from '../utils/header.js';
import { cardHeight, HALF_WIDTH, isFullWidth } from '../utils/layout.js';
import { createPlacer } from '../utils/placer.js';
import { drawStars } from '../utils/sky.js';
import { drawFarBamboo, drawGrove, drawMoss, SHOWN } from './bamboo.js';
import { drawFallingLeaves, drawGravel, drawPot, drawTree, fitTree, growTree, STAGES, stageOf } from './bonsai.js';
import { ANIMATIONS, DIFFICULTY_COLORS, drawFireflies, drawHills, drawMoon, drawUnit, footLabel, SKY, SKY_HALO, SKY_STOPS } from './garden.js';

export { SHOWN, STAGES, stageOf };

// The recently solved list shows this number of problems, at full width only.
const RECENT = 5;
const NONE = '–';

function setup(width, seed) {
  const full = isFullWidth(width);
  return { width, full, height: cardHeight(full), random: seededRandom(seed), placer: createPlacer(width) };
}

const sky = (ctx) => rect(0, 0, ctx.width, ctx.height, 'url(#sky)');
const skyDefs = () => verticalGradient('sky', SKY, SKY_STOPS);

export function renderLeetcode(entry, theme, { width = HALF_WIDTH } = {}) {
  const { data } = entry;
  const ctx = { ...setup(width, 11), theme };
  const { full, random } = ctx;
  const { solved, totals } = data;
  const stage = stageOf(solved.all);

  // At full width the tree stands on the right, and the recently solved list is on the left.
  const tree = growTree(solved, random);
  const area = full
    ? { left: width * 0.48, right: width - 16, top: 52, center: width * 0.73, maxScale: 1.3 }
    : { left: 16, right: width - 14, top: 140, center: width * 0.64, maxScale: 1 };
  const place = fitTree(tree, area);

  ctx.placer.reserve({ x: 14, y: 10, width: 150, height: 120 });
  const share = totals.all ? ((solved.all / totals.all) * 100).toFixed(1) : '0.0';
  const header = drawTitle(ctx, 'LeetCode', entry.username) + drawRating(theme, solved.all) + drawUnit(theme, solved.all, 'solved') +
    text(24, 116, 15, theme.soft, `${share}% of ${formatNumber(totals.all)} problems`, halo(SKY_HALO));

  const body = [
    sky(ctx), drawStars(ctx, { height: 220 }), drawMoon(ctx), drawHills(ctx), drawGravel(width, full ? width * 0.2 : width * 0.16),
    drawPot(place.x, stage), drawTree(tree, place), drawFallingLeaves(tree, place),
    footLabel(theme, `${STAGES[stage].name} · stage ${stage + 1} of ${STAGES.length}`),
    full ? drawRecent(theme, data.recent) : '', header,
    drawFacts(ctx, [
      ['Easy', formatNumber(solved.easy), `of ${formatNumber(totals.easy)}`, DIFFICULTY_COLORS.Easy],
      ['Medium', formatNumber(solved.medium), `of ${formatNumber(totals.medium)}`, DIFFICULTY_COLORS.Medium],
      ['Hard', formatNumber(solved.hard), `of ${formatNumber(totals.hard)}`, DIFFICULTY_COLORS.Hard],
      ['Global rank', data.ranking ? `#${formatNumber(data.ranking)}` : NONE, 'by problems solved'],
    ]),
  ].join('');

  const label = `LeetCode: ${formatNumber(solved.all)} solved, ${solved.easy} easy, ${solved.medium} medium, ${solved.hard} hard`;
  return renderCard({ width, height: ctx.height, label, defs: skyDefs(), body, animations: ANIMATIONS });
}

// The last problems that the user solved, with the difficulty and the day.
function drawRecent(theme, recent) {
  const [x, width, top, rowHeight] = [24, 340, 166, 40];
  const tags = { Easy: 'Easy', Medium: 'Med.', Hard: 'Hard' };
  let list = text(x, 154, 14, theme.muted, 'Recently solved', `font-weight="700" ${halo(SKY_HALO)}`);
  if (recent.length === 0) return list + text(x, top + 24, 14, theme.soft, 'No problems solved yet', halo(SKY_HALO));
  recent.slice(0, RECENT).forEach((problem, i) => {
    const y = top + i * rowHeight;
    const day = formatDate(problem.date.slice(0, 10), { withDay: true }).replace(/ \d+$/, '');
    list += rect(x, y, width, rowHeight - 6, theme.panel, 'rx="8" opacity=".72"') +
      rect(x + 8, y + 8, 46, 18, DIFFICULTY_COLORS[problem.difficulty], 'rx="4"') +
      text(x + 31, y + 21.5, 13, theme.ink, tags[problem.difficulty], `${MIDDLE} font-weight="800"`) +
      text(x + 64, y + 22, 14, theme.text, fitTitle(problem.title), 'font-weight="600"') +
      text(x + width - 10, y + 22, 13, theme.muted, day, 'text-anchor="end"');
  });
  return list;
}

// The space for a title between the difficulty tag and the day, in pixels.
const TITLE_SPACE = 214;

// An estimate of the width of a letter at 14 px, semibold. Wide capitals take more space than narrow letters.
const letterWidth = (c) => (/[MWmw]/.test(c) ? 12 : /[A-Z]/.test(c) ? 9.5 : /[iljtfr.,'’ ()-]/.test(c) ? 4.5 : 7.6);

// A title that is too long ends with "…".
export function fitTitle(title) {
  const width = (s) => [...s].reduce((sum, c) => sum + letterWidth(c), 0);
  if (width(title) <= TITLE_SPACE) return title;
  let cut = title;
  while (cut.length > 1 && width(`${cut}…`) > TITLE_SPACE) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export function renderLeetcodeContest(entry, theme, { width = HALF_WIDTH } = {}) {
  const { contest, history } = entry.data;
  const ctx = { ...setup(width, 23), theme };
  const rated = contest !== null;

  ctx.placer.reserve({ x: 14, y: 10, width: 150, height: 120 });
  let header = drawTitle(ctx, 'LeetCode contests', entry.username);
  if (rated) {
    const top = `Top ${Number(contest.topPercentage.toFixed(2))}%`;
    header += drawRating(theme, contest.rating) + drawUnit(theme, contest.rating, 'rating') + drawBadge(24, 97, 18, { color: DIFFICULTY_COLORS.Medium }, top, theme);
    if (contest.badge) {
      const x = 34 + badgeWidth(top, 18);
      const badge = badgeWidth(contest.badge, 15);
      header += rect(x, 97, badge, 28.8, 'none', `rx="5" stroke="${theme.soft}" stroke-width="1.5"`) +
        text(x + badge / 2, 116, 15, theme.soft, contest.badge, `${MIDDLE} font-weight="700"`);
    }
  } else {
    header += drawUnrated(theme);
  }

  const body = [
    sky(ctx), drawFarBamboo(ctx), drawStars(ctx, { height: 220 }), drawMoon(ctx), drawHills(ctx), drawMoss(ctx),
    drawGrove(ctx, rated ? history.slice(-SHOWN) : []), drawFireflies(ctx, rated ? contest.attended : 0), header,
    drawFacts(ctx, contestFacts(contest, history)),
  ].join('');

  const label = rated
    ? `LeetCode contests: rating ${formatNumber(contest.rating)}, top ${Number(contest.topPercentage.toFixed(2))}%, ${contest.attended} contests`
    : 'LeetCode contests: no contests yet';
  return renderCard({ width, height: ctx.height, label, defs: skyDefs(), body, animations: ANIMATIONS });
}

// The facts use all contests, also the ones that the grove does not show.
function contestFacts(contest, history) {
  const later = 'after the first contest';
  if (contest === null) return [['Global rank', NONE, later], ['Highest rating', NONE, later], ['Contests', '0', 'none yet'], ['Best finish', NONE, later]];
  const highest = history.reduce((best, c) => (c.rating >= (best?.rating ?? -Infinity) ? c : best), null);
  const finish = history.reduce((best, c) => (c.ranking < (best?.ranking ?? Infinity) ? c : best), null);
  const since = history.length > SHOWN ? `last ${SHOWN} shown` : history.length > 0 ? `since ${formatDate(history[0].date)}` : 'rated';
  return [
    ['Global rank', `#${formatNumber(contest.globalRanking)}`, 'by contest rating'],
    ['Highest rating', formatNumber(highest?.rating ?? contest.rating), highest ? formatDate(highest.date) : 'now'],
    ['Contests', formatNumber(contest.attended), since],
    ['Best finish', finish ? `#${formatNumber(finish.ranking)}` : NONE, finish ? formatDate(finish.date, { withDay: true }) : 'no history yet'],
  ];
}
