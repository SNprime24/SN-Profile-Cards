// The trees of the Codeforces card: one tree for each difficulty of the solved problems.

import {
  BOLD,
  formatNumber,
  halo,
  itemAt,
  MIDDLE,
  path,
  px,
  rect,
  sumOf,
  text,
  type Theme,
} from '../../shared/index.ts';
import type { Context } from './context.ts';
import { rankOf } from './ranks.ts';
import type { DifficultyCount } from './summary.ts';

const TREE_Y = 402;
const LABEL_Y = 421;
const TRUNK = '#3a2a2a';
const MIN_TREE_HEIGHT = 16;
const TREE_GROWTH = 82;
const LAYERS = 3;
const MARGIN = 16;
// Half of the width that a tree and its number need.
const HALF_COLUMN = 14;
const TITLE = 'Problems solved by difficulty';
const TITLE_WIDTH = 226;
const TITLE_Y = 314;
const TITLE_X = { half: 62, full: 108 };
// The steps of difficulty, and the largest number of trees with each step.
const STEPS = [
  { step: 100, half: 12, full: 12 },
  { step: 200, half: 10, full: 14 },
];
const LARGEST_STEP = 300;

interface Group {
  readonly from: number;
  readonly label: string;
  readonly count: number;
}

// One tree for each difficulty, or for a group of difficulties when there are many.
export function drawTrees({ facts, theme, width, full, rank, placer }: Context): string {
  const groups = groupDifficulties(facts.solved.byDifficulty, full);
  if (groups.length === 0) return '';
  const largest = Math.max(...groups.map((group) => group.count));
  const column = (width - 2 * MARGIN) / groups.length;
  const titleX = full ? TITLE_X.full : TITLE_X.half;
  let titleY = TITLE_Y;
  let trees = '';
  for (const [i, { from, label, count }] of groups.entries()) {
    const x = MARGIN + column * (i + 0.5);
    const height = MIN_TREE_HEIGHT + (count / largest) * TREE_GROWTH;
    const countY = TREE_Y - 12 - height;
    const halfWidth = Math.min(column * 0.46, 9 + height * 0.17);
    const countLook = `${MIDDLE} ${BOLD} ${halo(rank.rock[1], 5)}`;
    trees +=
      treeShape(x, height, halfWidth, rankOf(from).color, theme) +
      text(x, countY, 14, theme.text, formatNumber(count), countLook) +
      text(x, LABEL_Y, full ? 13 : 12, theme.soft, label, MIDDLE);
    // The title stays above the trees below it.
    const isBelowTitle = x + HALF_COLUMN > titleX && x - HALF_COLUMN < titleX + TITLE_WIDTH;
    if (isBelowTitle) titleY = Math.min(titleY, countY - 22);
    placer.reserve({ x: x - HALF_COLUMN, y: countY - 13, width: 2 * HALF_COLUMN, height: 400 });
  }
  placer.reserve({ x: titleX, y: titleY - 14, width: TITLE_WIDTH, height: 20 });
  return text(titleX, titleY, 15, theme.text, TITLE, `${BOLD} ${halo(rank.rock[1])}`) + trees;
}

function groupDifficulties(byDifficulty: readonly DifficultyCount[], full: boolean): Group[] {
  if (byDifficulty.length === 0) return [];
  const lowest = itemAt(byDifficulty, 0).difficulty;
  const highest = itemAt(byDifficulty, -1).difficulty;
  const fits = STEPS.find(
    (limit) => (highest - lowest) / limit.step < (full ? limit.full : limit.half),
  );
  const step = fits?.step ?? LARGEST_STEP;
  const groups: Group[] = [];
  for (let from = lowest; from <= highest; from += step) {
    const inGroup = byDifficulty.filter(
      ({ difficulty }) => difficulty >= from && difficulty < from + step,
    );
    const label = step > 100 ? `${from}+` : String(from);
    groups.push({ from, label, count: sumOf(inGroup, ({ count }) => count) });
  }
  return groups;
}

// A tree with 3 layers. The left half of each layer is darker.
function treeShape(x: number, height: number, halfWidth: number, color: string, theme: Theme) {
  let shape = rect(x - 1.5, TREE_Y - 6, 3, 8, TRUNK);
  for (let layer = 0; layer < LAYERS; layer++) {
    const bottom = TREE_Y - 5 - layer * height * 0.27;
    const side = halfWidth * (1 - layer * 0.24);
    const top = `M${px(x)} ${px(bottom - height * 0.46)}`;
    const start = `${top}l${px(side)} ${px(height * 0.46)}h`;
    shape +=
      path(`${start}${px(-2 * side)}z`, { fill: color }) +
      path(`${start}${px(-side)}z`, { fill: theme.ink, opacity: '.28' });
  }
  return shape;
}
