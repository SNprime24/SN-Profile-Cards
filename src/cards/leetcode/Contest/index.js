// The LeetCode contest card: a bamboo grove, one stalk for each contest, as tall as the rating after that contest.

import { formatDate, formatNumber, MIDDLE, rect, text } from '../../../svg.js';
import { badgeWidth, drawBadge } from '../../utils/badge.js';
import { renderCard } from '../../utils/card.js';
import { drawFacts } from '../../utils/facts.js';
import { drawRating, drawTitle, drawUnrated } from '../../utils/header.js';
import { HALF_WIDTH } from '../../utils/layout.js';
import { drawStars } from '../../utils/sky.js';
import { ANIMATIONS, createContext, DIFFICULTY_COLORS, drawFireflies, drawHills, drawMoon, drawSky, drawUnit, NONE, skyDefs } from '../shared/index.js';
import { drawFarBamboo, drawGrove, drawMoss, SHOWN } from './bamboo.js';

export { SHOWN };

export function renderLeetcodeContest(entry, theme, { width = HALF_WIDTH } = {}) {
  const { contest, history } = entry.data;
  const ctx = createContext(width, theme, 23);
  const rated = contest !== null;

  const body = [
    drawSky(ctx), drawFarBamboo(ctx), drawStars(ctx, { height: 220 }), drawMoon(ctx), drawHills(ctx), drawMoss(ctx),
    drawGrove(ctx, rated ? history.slice(-SHOWN) : []), drawFireflies(ctx, rated ? contest.attended : 0),
    drawHeader(ctx, entry.username, contest), drawFacts(ctx, factItems(contest, history)),
  ].join('');

  const label = rated
    ? `LeetCode contests: rating ${formatNumber(contest.rating)}, ${topLabel(contest).toLowerCase()}, ${contest.attended} contests`
    : 'LeetCode contests: no contests yet';
  return renderCard({ width, height: ctx.height, label, defs: skyDefs(), body, animations: ANIMATIONS });
}

// "Top 4.95%": at most 2 decimals, with no zeros at the end.
const topLabel = (contest) => `Top ${Number(contest.topPercentage.toFixed(2))}%`;

// The rating, a badge with the top %, and an outlined badge with the contest badge, for example Knight.
function drawHeader(ctx, username, contest) {
  const { theme } = ctx;
  const title = drawTitle(ctx, 'LeetCode contests', username);
  if (contest === null) return title + drawUnrated(theme);
  const top = topLabel(contest);
  let header = title + drawRating(theme, contest.rating) + drawUnit(theme, contest.rating, 'rating') +
    drawBadge(24, 97, 18, { color: DIFFICULTY_COLORS.Medium }, top, theme);
  if (contest.badge) {
    const x = 34 + badgeWidth(top, 18);
    const width = badgeWidth(contest.badge, 15);
    header += rect(x, 97, width, 28.8, 'none', `rx="5" stroke="${theme.soft}" stroke-width="1.5"`) +
      text(x + width / 2, 116, 15, theme.soft, contest.badge, `${MIDDLE} font-weight="700"`);
  }
  return header;
}

// The facts use all contests, also the ones that the grove does not show.
function factItems(contest, history) {
  const later = 'after the first contest';
  if (contest === null) return [['Global rank', NONE, later], ['Highest rating', NONE, later], ['Contests', '0', 'none yet'], ['Best finish', NONE, later]];
  // A later contest wins a tie for the highest rating.
  const highest = history.reduce((best, c) => (best === null || c.rating >= best.rating ? c : best), null);
  const finish = history.reduce((best, c) => (best === null || c.ranking < best.ranking ? c : best), null);
  const since = history.length > SHOWN ? `last ${SHOWN} shown` : history.length > 0 ? `since ${formatDate(history[0].date)}` : 'rated';
  return [
    ['Global rank', `#${formatNumber(contest.globalRanking)}`, 'by contest rating'],
    ['Highest rating', formatNumber(highest?.rating ?? contest.rating), highest ? formatDate(highest.date) : 'now'],
    ['Contests', formatNumber(contest.attended), since],
    ['Best finish', finish ? `#${formatNumber(finish.ranking)}` : NONE, finish ? formatDate(finish.date, { withDay: true }) : 'no history yet'],
  ];
}
