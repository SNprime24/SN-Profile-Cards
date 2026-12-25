// The LeetCode problems card: a bonsai grows with the solved count. Its leaves show the mix of
// the difficulties. At full width, the card also lists the last solved problems.

import {
  type CardEntry,
  formatNumber,
  halo,
  type PlatformData,
  text,
  type Theme,
} from '../../../shared/index.ts';
import {
  type CardContext,
  type CardOptions,
  drawFacts,
  drawRating,
  drawStars,
  drawTitle,
  type Fact,
  HALF_WIDTH,
  LEFT,
  renderCard,
} from '../../utils/index.ts';
import {
  ANIMATIONS,
  createContext,
  DIFFICULTY_COLORS,
  drawHills,
  drawMoon,
  drawSky,
  drawUnit,
  footLabel,
  NONE,
  SKY_HALO,
  skyDefs,
} from '../shared/index.ts';
import { drawFallingLeaves, drawTree, fitTree, type TreeArea } from './bonsai.ts';
import { drawGravel, drawPot } from './pot.ts';
import { drawRecent } from './recent.ts';
import { growTree, STAGES, stageOf } from './tree.ts';

type LeetcodeData = PlatformData<'leetcode'>;

const SEED = 11;
const STARS_HEIGHT = 220;

export function renderLeetcode(
  { username, data }: CardEntry<'leetcode'>,
  theme: Theme,
  { width = HALF_WIDTH }: CardOptions = {},
): string {
  const { solved } = data;
  const ctx = createContext(width, theme, SEED);
  const { full } = ctx;
  const tree = growTree(solved, ctx.random);
  const place = fitTree(tree, treeArea(width, full));
  const { index, name } = stageOf(solved.all);

  const body = [
    drawSky(ctx),
    drawStars(ctx, { height: STARS_HEIGHT }),
    drawMoon(ctx),
    drawHills(ctx),
    drawGravel(width, width * (full ? 0.2 : 0.16)),
    drawPot(place.x, index),
    drawTree(tree, place),
    drawFallingLeaves(tree, place),
    footLabel(theme, `${name} · stage ${index + 1} of ${STAGES.length}`),
    full ? drawRecent(theme, data.recent) : '',
    drawHeader(ctx, username, data),
    drawFacts(ctx, factItems(data)),
  ].join('');
  const counts = `${solved.easy} easy, ${solved.medium} medium, ${solved.hard} hard`;
  const label = `LeetCode: ${formatNumber(solved.all)} solved, ${counts}`;
  const parts = { width, height: ctx.height, label, defs: skyDefs(), body };
  return renderCard({ ...parts, animations: ANIMATIONS });
}

// At full width the tree stands on the right, and the recently solved list is on the left.
const treeArea = (width: number, full: boolean): TreeArea =>
  full
    ? { left: width * 0.48, right: width - 16, top: 52, center: width * 0.73, maxScale: 1.3 }
    : { left: 16, right: width - 14, top: 140, center: width * 0.64, maxScale: 1 };

function factItems({ solved, totals, ranking }: LeetcodeData): Fact[] {
  const { Easy, Medium, Hard } = DIFFICULTY_COLORS;
  const fact = (label: string, value: number, total: number, color: string): Fact => ({
    label,
    value: formatNumber(value),
    note: `of ${formatNumber(total)}`,
    color,
  });
  return [
    fact('Easy', solved.easy, totals.easy, Easy),
    fact('Medium', solved.medium, totals.medium, Medium),
    fact('Hard', solved.hard, totals.hard, Hard),
    {
      label: 'Global rank',
      value: ranking ? `#${formatNumber(ranking)}` : NONE,
      note: 'by problems solved',
    },
  ];
}

// The solved count, and its share of all problems.
function drawHeader(ctx: CardContext, username: string, { solved, totals }: LeetcodeData): string {
  const { theme } = ctx;
  const share = totals.all ? ((solved.all / totals.all) * 100).toFixed(1) : '0.0';
  const note = `${share}% of ${formatNumber(totals.all)} problems`;
  return (
    drawTitle(ctx, 'LeetCode', username) +
    drawRating(theme, solved.all) +
    drawUnit(theme, solved.all, 'solved') +
    text(LEFT, 116, 15, theme.soft, note, halo(SKY_HALO))
  );
}
