// Draws the bonsai of the problems card: the wood, the leaves and the falling leaves.

import { element, ellipse, group, itemAt, path, px } from '../../../shared/index.ts';
import { BASE } from './layout.ts';
import type { Branch, Leaf, Tree } from './tree.ts';

const WOOD = { dark: '#5d3f33', light: '#8a6250' };
const LEAF = { shadow: '#05060f', shine: '#fff' };
// Only a branch that is wider than this has a light side.
const THIN_BRANCH = 3;
const FALLING_LEAVES = 8;
const MIN_LEAVES_TO_FALL = 7;

// The area for the tree on the card. The trunk stands at `center` when the tree fits there.
export interface TreeArea {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly center: number;
  readonly maxScale: number;
}
interface TreePlace {
  readonly x: number;
  readonly scale: number;
}

// The scale and the place of the tree, so that it fits in `area`.
export function fitTree({ branches, leaves }: Tree, area: TreeArea): TreePlace {
  const xs = [
    ...branches.flatMap((branch) => [branch.x, branch.x2]),
    ...leaves.flatMap((leaf) => [leaf.x - leaf.r * 1.3, leaf.x + leaf.r * 1.3]),
  ];
  const ys = [...branches.map((branch) => branch.y2), ...leaves.map((leaf) => leaf.y - leaf.r)];
  const [minX, maxX, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys)];
  const widthScale = (area.right - area.left) / (maxX - minX);
  const scale = Math.min(area.maxScale, widthScale, (BASE - area.top) / -top);
  let x = area.center;
  if (x + scale * minX < area.left) x = area.left - scale * minX;
  if (x + scale * maxX > area.right) x = area.right - scale * maxX;
  return { x, scale };
}

export function drawTree({ branches, leaves }: Tree, { x, scale }: TreePlace): string {
  const thick = branches.filter(({ width }) => width > THIN_BRANCH);
  const wood = [
    ...branches.map((branch) => drawBranch(branch, 0, WOOD.dark, branch.width)),
    ...thick.map((branch) =>
      drawBranch(branch, -branch.width * 0.22, WOOD.light, branch.width * 0.3),
    ),
  ];
  const tree = [...wood, ...leaves.map(leafShadow), ...leaves.map(leafPad)].join('');
  const place = `translate(${px(x)} ${BASE}) scale(${Number(px(scale * 100)) / 100})`;
  return group({ transform: place }, tree);
}

function drawBranch(branch: Branch, shift: number, stroke: string, width: number): string {
  const { x, y, x2, y2, cx, cy } = branch;
  const curve = `Q${px(cx + shift)} ${px(cy)} ${px(x2 + shift)} ${px(y2)}`;
  return path(`M${px(x + shift)} ${px(y)}${curve}`, {
    stroke,
    'stroke-width': px(width),
    'stroke-linecap': 'round',
    fill: 'none',
  });
}

// Each leaf is a flat pad, as on a bonsai: a shadow, the pad and a light spot.
function leafShadow({ x, y, r }: Leaf): string {
  return ellipse(x + r * 0.2, y + r * 0.45, r * 1.35, r * 0.8, LEAF.shadow, { opacity: '.3' });
}

function leafPad({ x, y, r, color }: Leaf): string {
  return (
    ellipse(x, y, r * 1.3, r * 0.8, color, { opacity: '.92' }) +
    ellipse(x - r * 0.3, y - r * 0.32, r * 0.6, r * 0.3, LEAF.shine, { opacity: '.22' })
  );
}

// 8 leaves fall from the tree, each from its own pad.
export function drawFallingLeaves({ leaves }: Tree, { x, scale }: TreePlace): string {
  if (leaves.length < MIN_LEAVES_TO_FALL) return '';
  return Array.from({ length: FALLING_LEAVES }, (_, i) => {
    const leaf = itemAt(leaves, Math.floor(leaves.length * ((i * 0.37) % 1)));
    const place = `translate(${px(x + leaf.x * scale)} ${px(BASE + leaf.y * scale)})`;
    const falling = element('ellipse', {
      class: 'fall',
      style: `animation-duration:${7 + (i % 4)}s;animation-delay:-${px(i * 1.3)}s`,
      rx: 4,
      ry: 2.2,
      fill: leaf.color,
    });
    return group({ transform: place }, falling);
  }).join('');
}
