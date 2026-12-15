// The LeetCode problems card: a bonsai grows with the solved count, and its leaves show the mix of Easy, Medium and Hard.
// At full width, the card also lists the last problems that the user solved.

import { formatNumber, halo, text } from '../../../svg.js';
import { renderCard } from '../../utils/card.js';
import { drawFacts } from '../../utils/facts.js';
import { drawRating, drawTitle } from '../../utils/header.js';
import { HALF_WIDTH } from '../../utils/layout.js';
import { drawStars } from '../../utils/sky.js';
import { ANIMATIONS, createContext, DIFFICULTY_COLORS, drawHills, drawMoon, drawSky, drawUnit, footLabel, NONE, SKY_HALO, skyDefs } from '../shared/index.js';
import { drawFallingLeaves, drawGravel, drawPot, drawTree, fitTree, growTree, STAGES, stageOf } from './bonsai.js';
import { drawRecent } from './recent.js';

export { STAGES, stageOf };
export { fitTitle } from './recent.js';

export function renderLeetcode(entry, theme, { width = HALF_WIDTH } = {}) {
  const { solved, totals, ranking, recent } = entry.data;
  const ctx = createContext(width, theme, 11);
  const { full } = ctx;
  const stage = stageOf(solved.all);

  // At full width the tree stands on the right, and the recently solved list is on the left.
  const tree = growTree(solved, ctx.random);
  const place = fitTree(tree, full
    ? { left: width * 0.48, right: width - 16, top: 52, center: width * 0.73, maxScale: 1.3 }
    : { left: 16, right: width - 14, top: 140, center: width * 0.64, maxScale: 1 });

  const body = [
    drawSky(ctx), drawStars(ctx, { height: 220 }), drawMoon(ctx), drawHills(ctx), drawGravel(width, width * (full ? 0.2 : 0.16)),
    drawPot(place.x, stage), drawTree(tree, place), drawFallingLeaves(tree, place),
    footLabel(theme, `${STAGES[stage].name} · stage ${stage + 1} of ${STAGES.length}`),
    full ? drawRecent(theme, recent) : '',
    drawHeader(ctx, entry.username, solved, totals),
    drawFacts(ctx, [
      ['Easy', formatNumber(solved.easy), `of ${formatNumber(totals.easy)}`, DIFFICULTY_COLORS.Easy],
      ['Medium', formatNumber(solved.medium), `of ${formatNumber(totals.medium)}`, DIFFICULTY_COLORS.Medium],
      ['Hard', formatNumber(solved.hard), `of ${formatNumber(totals.hard)}`, DIFFICULTY_COLORS.Hard],
      ['Global rank', ranking ? `#${formatNumber(ranking)}` : NONE, 'by problems solved'],
    ]),
  ].join('');

  const label = `LeetCode: ${formatNumber(solved.all)} solved, ${solved.easy} easy, ${solved.medium} medium, ${solved.hard} hard`;
  return renderCard({ width, height: ctx.height, label, defs: skyDefs(), body, animations: ANIMATIONS });
}

// The solved count, and its share of all problems.
function drawHeader(ctx, username, solved, totals) {
  const { theme } = ctx;
  const share = totals.all ? ((solved.all / totals.all) * 100).toFixed(1) : '0.0';
  return drawTitle(ctx, 'LeetCode', username) + drawRating(theme, solved.all) + drawUnit(theme, solved.all, 'solved') +
    text(24, 116, 15, theme.soft, `${share}% of ${formatNumber(totals.all)} problems`, halo(SKY_HALO));
}
