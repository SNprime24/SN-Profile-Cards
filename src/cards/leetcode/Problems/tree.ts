// Grows the bonsai of the problems card. The tree has 5 stages, which follow the solved count.

import {
  type Difficulty,
  itemAt,
  type PlatformData,
  type Point,
  type Random,
  sumOf,
} from '../../../shared/index.ts';
import { DIFFICULTY_COLORS } from '../shared/index.ts';

interface Stage {
  // The lowest solved count of the stage.
  readonly from: number;
  readonly name: string;
  // The number of branch levels.
  readonly depth: number;
  // The length of the first branch.
  readonly length: number;
}

export const STAGES: readonly Stage[] = [
  { from: 0, name: 'Seedling', depth: 2, length: 30 },
  { from: 50, name: 'Sapling', depth: 3, length: 42 },
  { from: 200, name: 'Young tree', depth: 4, length: 52 },
  { from: 500, name: 'Bonsai', depth: 5, length: 60 },
  { from: 1000, name: 'Old maple', depth: 6, length: 64 },
];

export function stageOf(solved: number): Stage & { readonly index: number } {
  const index = Math.max(
    0,
    STAGES.findLastIndex(({ from }) => solved >= from),
  );
  return { ...itemAt(STAGES, index), index };
}

// A curve from (x, y) to (x2, y2), with a control point at (cx, cy).
export interface Branch {
  readonly x: number;
  readonly y: number;
  readonly x2: number;
  readonly y2: number;
  readonly cx: number;
  readonly cy: number;
  readonly width: number;
}
export interface Leaf {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly color: string;
}
// The tree has its own coordinates: (0, 0) is the foot of the trunk, and y goes up
// as a negative number.
export interface Tree {
  readonly branches: readonly Branch[];
  readonly leaves: readonly Leaf[];
}

type Solved = PlatformData<'leetcode'>['solved'];

// The trunk leans a little to the left.
const TRUNK_ANGLE = -0.14;
const THREE_BRANCHES_SHARE = 0.3;
const MIN_LEAVES = 8;
const MAX_LEAVES = 150;
const PROBLEMS_PER_LEAF = 5;
// A user with no solved problems gets a seedling with 3 green leaves.
const SEEDLING_LEAVES = 3;

export function growTree(solved: Solved, random: Random): Tree {
  const { depth, length } = stageOf(solved.all);
  const { branches, tips } = growBranches(depth, length, random);
  const leaves = leafColors(solved, random).map((color, i) => {
    const [x, y] = itemAt(tips, i % tips.length);
    const angle = random() * Math.PI * 2;
    const distance = random() * length * 0.34;
    return {
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance * 0.5,
      r: length * 0.17 * (0.7 + random() * 0.5),
      color,
    };
  });
  return { branches, leaves: leaves.sort((a, b) => a.y - b.y) };
}

// Grows the trunk, and then 2 or 3 new branches from the end of each branch.
function growBranches(depth: number, length: number, random: Random) {
  const branches: Branch[] = [];
  const tips: Point[] = [];
  const grow = ([x, y]: Point, angle: number, size: number, width: number, level: number) => {
    const x2 = x + Math.sin(angle) * size;
    const y2 = y - Math.cos(angle) * size;
    const bend = (random() - 0.5) * size * 0.35;
    const cx = (x + x2) / 2 + Math.cos(angle) * bend;
    const cy = (y + y2) / 2 + Math.sin(angle) * bend;
    branches.push({ x, y, x2, y2, cx, cy, width });
    if (level === 0) {
      tips.push([x2, y2]);
      return;
    }
    const count = level > 2 && random() < THREE_BRANCHES_SHARE ? 3 : 2;
    // The side of each new branch: left, middle or right.
    const sides = count === 3 ? [-1, 0, 1] : [-1, 1];
    for (const side of sides) {
      const spread = 0.45 + random() * 0.3 + (depth - level) * 0.05;
      const newAngle = angle + side * spread + (random() - 0.5) * 0.2;
      const newSize = size * (0.68 + random() * 0.1);
      grow([x2, y2], newAngle, newSize, width * 0.66, level - 1);
    }
  };
  grow([0, 0], TRUNK_ANGLE, length, depth * 2.4 + 2, depth);
  return { branches, tips };
}

// The colour of each leaf, in a random order. The share of each colour is the share
// of each difficulty.
function leafColors(solved: Solved, random: Random): string[] {
  const wanted = MIN_LEAVES + solved.all / PROBLEMS_PER_LEAF;
  const total = solved.all ? Math.round(Math.min(MAX_LEAVES, wanted)) : SEEDLING_LEAVES;
  const parts: [Difficulty, number][] = solved.all
    ? [
        ['Easy', solved.easy],
        ['Medium', solved.medium],
        ['Hard', solved.hard],
      ]
    : [['Easy', 1]];
  const sum = sumOf(parts, ([, count]) => count);
  // A difficulty with 1 or more solved problems gets at least 1 leaf.
  const leavesOf = (count: number) => (count ? Math.max(1, Math.round((total * count) / sum)) : 0);
  return parts
    .flatMap(([difficulty, count]) =>
      Array.from({ length: leavesOf(count) }, () => DIFFICULTY_COLORS[difficulty]),
    )
    .map((color) => ({ order: random(), color }))
    .sort((a, b) => a.order - b.order)
    .map(({ color }) => color);
}
