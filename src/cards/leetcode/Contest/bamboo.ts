// The bamboo grove of the contest card. The height of a stalk is the rating after that contest.

import {
  BOLD,
  element,
  END,
  formatNumber,
  group,
  halo,
  path,
  pick,
  type PlatformData,
  px,
  type Random,
  rect,
  text,
} from '../../../shared/index.ts';
import { type CardContext, PANEL_Y } from '../../utils/index.ts';
import { DIFFICULTY_COLORS, GROUND, HILL_HALO, SKY_HALO } from '../shared/index.ts';

type History = PlatformData<'leetcode'>['history'];

// The grove shows the last contests only, so that the stalks are not too thin.
export const SHOWN = 40;

interface StalkLook {
  readonly body: string;
  readonly node: string;
  readonly leaf: string;
  readonly leafDark: string;
}
const GREEN: StalkLook = {
  body: '#3d9a66',
  node: '#24603f',
  leaf: '#5cc887',
  leafDark: '#2f8456',
};
const GOLD: StalkLook = {
  body: '#c9a23a',
  node: '#8a6a1c',
  leaf: '#ffc01e',
  leafDark: '#d89a12',
};
const COLORS = { grid: '#3a4488', ring: '#fff', shine: '#b8f0c8' };
const FAR = { stalk: '#141b45', node: '#0c1133' };
const MOSS = { soil: '#0f2229', moss: '#14302e', tuft: '#2b5c4a' };

// The space between 2 nodes of a stalk.
const NODE_GAP = 22;
const STALK_WIDTH = { min: 3, max: 11 };
// The rating lines are every 100, or every 200 for a large range.
const LARGE_RANGE = 700;
const RANGE_MARGIN = 30;
const GRID_LABEL_WIDTH = 40;
const FALLING_LEAVES = { half: 12, full: 18 };

// A bamboo leaf of length `size` that points to the right from (0, 0).
function leafPath(size: number): string {
  const [middle, bend] = [px(size / 2), px(size * 0.22)];
  return `M0 0Q${middle} -${bend} ${px(size)} 0Q${middle} ${bend} 0 0Z`;
}

// Tall dark stalks far behind the grove.
export function drawFarBamboo({ width, random }: CardContext): string {
  let far = '';
  for (let i = 0; i < width / 46; i++) {
    const [x, stalkWidth] = [random() * width, 5 + random() * 5];
    far += rect(x, 0, stalkWidth, GROUND, FAR.stalk, 'opacity=".9"');
    for (let y = 30 + random() * 30; y < GROUND; y += 34) {
      far += rect(x - 0.5, y, stalkWidth + 1, 2, FAR.node);
    }
  }
  return far;
}

// The moss ground of the grove, with tufts of grass.
export function drawMoss({ width, random }: CardContext): string {
  let edge = `M0 ${GROUND}`;
  for (let x = 0; x < width; x += 18) {
    edge += `Q${px(x + 9)} ${px(GROUND - 3 - random() * 4)} ${px(x + 18)} ${GROUND}`;
  }
  const blades = { stroke: MOSS.tuft, 'stroke-width': 1.2, 'stroke-linecap': 'round' };
  let tufts = '';
  for (let i = 0; i < width / 14; i++) {
    const [x, y] = [random() * width, GROUND + 6 + random() * (PANEL_Y - GROUND - 10)];
    const start = `M${px(x)} ${px(y)}l`;
    tufts += path(`${start}-3 -6${start}0 -8${start}3 -6`, blades);
  }
  return (
    rect(0, GROUND, width, PANEL_Y - GROUND, MOSS.soil) +
    path(`${edge}V${PANEL_Y}H0Z`, { fill: MOSS.moss }) +
    tufts
  );
}

// The places of the contests and the ratings in the grove.
interface Scale {
  readonly left: number;
  readonly right: number;
  // The lowest and the highest rating line, and the step between the lines.
  readonly low: number;
  readonly high: number;
  readonly step: number;
  x(index: number): number;
  y(rating: number): number;
}

function buildScale({ width, full }: CardContext, ratings: readonly number[]): Scale {
  const [left, right] = [24, width - 24];
  // The lowest rating stands above the ground, so that each stalk shows.
  const [top, bottom] = [full ? 150 : 172, GROUND - 34];
  const [lowest, highest] = [Math.min(...ratings), Math.max(...ratings)];
  const step = highest - lowest > LARGE_RANGE ? 200 : 100;
  const low = Math.floor((lowest - RANGE_MARGIN) / step) * step;
  const high = Math.ceil((highest + RANGE_MARGIN) / step) * step;
  return {
    left,
    right,
    low,
    high,
    step,
    x: (index) => left + ((index + 0.5) / ratings.length) * (right - left),
    y: (rating) => bottom - ((rating - low) / (high - low)) * (bottom - top),
  };
}

// The rating lines, the stalks, the falling leaves and the label of the highest rating.
export function drawGrove(ctx: CardContext, history: History): string {
  if (history.length === 0) return drawFirstShoot(ctx);
  const { width, full, random } = ctx;
  const ratings = history.map(({ rating }) => rating);
  const scale = buildScale(ctx, ratings);
  const highest = Math.max(...ratings);
  // The highest stalk is gold. A later contest wins a tie.
  const best = ratings.lastIndexOf(highest);
  const share = ((scale.right - scale.left) / history.length) * 0.46;
  const stalkWidth = Math.max(STALK_WIDTH.min, Math.min(STALK_WIDTH.max, share));
  const stalks = ratings.map((rating, i) => {
    const crown = drawCrown(stalkWidth, i === best, i === history.length - 1);
    const look = i === best ? GOLD : GREEN;
    return drawStalk({ x: scale.x(i), y: scale.y(rating), width: stalkWidth, look, crown }, random);
  });
  const tops = ratings.map((rating, i) => {
    const greenLeaf = i % 2 ? GREEN.leaf : GREEN.leafDark;
    return { x: scale.x(i), y: scale.y(rating), fill: i === best ? GOLD.leaf : greenLeaf };
  });
  const leaves = full ? FALLING_LEAVES.full : FALLING_LEAVES.half;

  const [bestX, bestY] = [scale.x(best), scale.y(highest)];
  const anchor = bestX > width - 60 ? 'end' : bestX < 60 ? 'start' : 'middle';
  const labelLook = `text-anchor="${anchor}" ${BOLD} ${halo(SKY_HALO)}`;
  const labelY = bestY - stalkWidth - 16;
  return (
    drawGrid(ctx, scale, ratings) +
    stalks.join('') +
    drawFallingLeaves(random, tops, leaves) +
    text(bestX, labelY, 14, DIFFICULTY_COLORS.Medium, formatNumber(highest), labelLook)
  );
}

// The rating lines. A label goes on the left or the right of its line, where no stalk top is near.
// With a stalk top on both sides, the label does not show.
function drawGrid({ theme }: CardContext, scale: Scale, ratings: readonly number[]): string {
  const { left, right, low, high, step } = scale;
  const isNear = (from: number, to: number, y: number) =>
    ratings.some((rating, i) => {
      const x = scale.x(i);
      return x > from - 14 && x < to + 14 && scale.y(rating) < y + 14;
    });
  const outline = halo(SKY_HALO);
  let grid = '';
  for (let rating = low; rating <= high; rating += step) {
    const y = scale.y(rating);
    const label = formatNumber(rating);
    grid += rect(left, y, right - left, 1, COLORS.grid, 'opacity=".55"');
    if (!isNear(left, left + GRID_LABEL_WIDTH, y)) {
      grid += text(left, y - 5, 13, theme.muted, label, outline);
    } else if (!isNear(right - GRID_LABEL_WIDTH, right, y)) {
      grid += text(right, y - 5, 13, theme.muted, label, `${END} ${outline}`);
    }
  }
  return grid;
}

// The extra drawing at the top of a stalk: a glow for the highest, and a ring for the last contest.
function drawCrown(stalkWidth: number, isBest: boolean, isLast: boolean): string {
  const glow = element('circle', {
    class: 'glow',
    r: px(stalkWidth * 2 + 10),
    fill: DIFFICULTY_COLORS.Medium,
    opacity: '.3',
  });
  const ring = element('circle', {
    r: px(stalkWidth / 2 + 9),
    fill: 'none',
    stroke: COLORS.ring,
    'stroke-width': 1.6,
  });
  return (isBest ? glow : '') + (isLast ? ring : '');
}

interface Stalk {
  // The place of the top.
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly look: StalkLook;
  readonly crown: string;
}

// One stalk, drawn from its foot so that it shakes a little around the foot.
// Its top has 3 leaves that sway.
function drawStalk({ x, y, width, look, crown }: Stalk, random: Random): string {
  const height = GROUND + 2 - y;
  const [left, top] = [-width / 2, -height];
  const corner = `rx="${px(Math.min(2, width / 3))}"`;
  let body =
    rect(left, top, width, height, look.body, corner) +
    rect(left + width * 0.15, top + 2, width * 0.25, height - 2, COLORS.shine, 'opacity=".35"');
  for (let nodeY = -NODE_GAP; nodeY > top + 5; nodeY -= NODE_GAP) {
    body += rect(left - 0.6, nodeY, width + 1.2, 1.8, look.node);
  }
  const d = leafPath(8 + width * 0.9);
  const leaf = (angle: number, fill: string) =>
    element('path', { transform: `rotate(${angle})`, d, fill });
  const leaves = leaf(-150, look.leafDark) + leaf(-35, look.leaf) + leaf(-95, look.leaf);
  const shake = swing(2.6 + random() * 1.8, random() * 4);
  const sway = `animation-delay:-${px(random() * 3)}s`;
  const crownAndLeaves = crown + group({ class: 'sway', style: sway }, leaves);
  return group(
    { transform: `translate(${px(x)} ${GROUND + 2})` },
    group(
      { class: 'shake', style: shake },
      body + group({ transform: `translate(0 ${px(top)})` }, crownAndLeaves),
    ),
  );
}

// The time of an animation that starts in the middle, so that the parts do not move together.
const swing = (seconds: number, start: number): string =>
  `animation-duration:${px(seconds)}s;animation-delay:-${px(start)}s`;

interface LeafSource {
  readonly x: number;
  readonly y: number;
  readonly fill: string;
}

// Leaves fall from the tops of the stalks. Half of them drift to the left, and half to the right.
function drawFallingLeaves(random: Random, tops: readonly LeafSource[], count: number): string {
  return Array.from({ length: count }, (_, i) => {
    const { x, y, fill } = pick(random, tops);
    const style = swing(6 + random() * 5, random() * 11);
    const leaf = { class: i % 2 ? 'drop' : 'drop2', style, d: leafPath(9), fill };
    return group({ transform: `translate(${px(x)} ${px(y)})` }, element('path', leaf));
  }).join('');
}

// No contests yet: one small dashed shoot waits for the first contest.
function drawFirstShoot({ theme }: CardContext): string {
  const shoot = { stroke: theme.soft, 'stroke-width': 4, 'stroke-dasharray': '4 3' };
  const message = 'Your first contest plants the first stalk';
  return (
    path(`M54 ${GROUND}v-22`, shoot) +
    text(70, GROUND - 10, 14, theme.soft, message, halo(HILL_HALO))
  );
}
