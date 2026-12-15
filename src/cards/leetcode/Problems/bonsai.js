// The bonsai of the problems card. The tree grows through 5 stages with the solved count,
// and the share of each leaf colour is the share of each difficulty.

import { px, rect } from '../../../svg.js';
import { DIFFICULTY_COLORS, GROUND } from '../shared/index.js';

// The foot of the trunk, on the soil of the pot.
export const BASE = 360;

// `from` is the lowest solved count of the stage. `depth` is the number of branch levels, and `length` the first branch.
export const STAGES = [
  { from: 0, name: 'Seedling', depth: 2, length: 30 },
  { from: 50, name: 'Sapling', depth: 3, length: 42 },
  { from: 200, name: 'Young tree', depth: 4, length: 52 },
  { from: 500, name: 'Bonsai', depth: 5, length: 60 },
  { from: 1000, name: 'Old maple', depth: 6, length: 64 },
];

export const stageOf = (solved) => STAGES.findLastIndex((stage) => solved >= stage.from);

// The most leaf pads on one tree.
const MAX_LEAVES = 150;

// Returns the tree in its own coordinates: (0, 0) is the foot of the trunk, and y goes up as a negative number.
export function growTree(solved, random) {
  const { depth, length } = STAGES[stageOf(solved.all)];
  const branches = [];
  const tips = [];
  const grow = (x, y, angle, size, width, level) => {
    const x2 = x + Math.sin(angle) * size;
    const y2 = y - Math.cos(angle) * size;
    const bend = (random() - 0.5) * size * 0.35;
    branches.push({ x, y, x2, y2, cx: (x + x2) / 2 + Math.cos(angle) * bend, cy: (y + y2) / 2 + Math.sin(angle) * bend, width });
    if (level === 0) {
      tips.push([x2, y2]);
      return;
    }
    const count = level > 2 && random() < 0.3 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const spread = 0.45 + random() * 0.3 + (depth - level) * 0.05;
      const turn = count === 2 ? (i ? 1 : -1) * spread : (i - 1) * spread;
      grow(x2, y2, angle + turn + (random() - 0.5) * 0.2, size * (0.68 + random() * 0.1), width * 0.66, level - 1);
    }
  };
  grow(0, 0, -0.14, length, depth * 2.4 + 2, depth);

  // A user with no solved problems gets a seedling with 3 green leaves.
  const total = solved.all ? Math.round(Math.min(MAX_LEAVES, 8 + solved.all / 5)) : 3;
  const parts = solved.all
    ? [[DIFFICULTY_COLORS.Easy, solved.easy], [DIFFICULTY_COLORS.Medium, solved.medium], [DIFFICULTY_COLORS.Hard, solved.hard]]
    : [[DIFFICULTY_COLORS.Easy, 1]];
  const sum = parts.reduce((all, [, count]) => all + count, 0);
  // A difficulty with 1 or more solved problems gets at least 1 leaf.
  const colors = parts.flatMap(([color, count]) => Array(count ? Math.max(1, Math.round((total * count) / sum)) : 0).fill(color))
    .map((color) => [random(), color]).sort((a, b) => a[0] - b[0]).map(([, color]) => color);
  const leaves = colors.map((color, i) => {
    const [x, y] = tips[i % tips.length];
    const angle = random() * Math.PI * 2;
    const distance = random() * length * 0.34;
    return { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance * 0.5, r: length * 0.17 * (0.7 + random() * 0.5), color };
  }).sort((a, b) => a.y - b.y);
  return { branches, leaves };
}

// The scale and the place of the tree, so that it fits in `area`: { left, right, top, center, maxScale }.
export function fitTree({ branches, leaves }, area) {
  const xs = [...branches.flatMap((b) => [b.x, b.x2]), ...leaves.flatMap((l) => [l.x - l.r * 1.3, l.x + l.r * 1.3])];
  const top = Math.min(...branches.map((b) => b.y2), ...leaves.map((l) => l.y - l.r));
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const scale = Math.min(area.maxScale, (area.right - area.left) / (maxX - minX), (BASE - area.top) / -top);
  let x = area.center;
  if (x + scale * minX < area.left) x = area.left - scale * minX;
  if (x + scale * maxX > area.right) x = area.right - scale * maxX;
  return { x, scale };
}

export function drawTree({ branches, leaves }, { x, scale }) {
  const path = (b, shift) => `M${px(b.x + shift)} ${px(b.y)}Q${px(b.cx + shift)} ${px(b.cy)} ${px(b.x2 + shift)} ${px(b.y2)}`;
  const wood = branches.map((b) => `<path d="${path(b, 0)}" stroke="#5d3f33" stroke-width="${px(b.width)}" stroke-linecap="round" fill="none"/>`).join('') +
    branches.filter((b) => b.width > 3).map((b) => `<path d="${path(b, -b.width * 0.22)}" stroke="#8a6250" stroke-width="${px(b.width * 0.3)}" stroke-linecap="round" fill="none"/>`).join('');
  // Each leaf is a flat pad, as on a bonsai: a shadow, the pad and a light spot.
  const shadows = leaves.map((l) => `<ellipse cx="${px(l.x + l.r * 0.2)}" cy="${px(l.y + l.r * 0.45)}" rx="${px(l.r * 1.35)}" ry="${px(l.r * 0.8)}" fill="#05060f" opacity=".3"/>`).join('');
  const pads = leaves.map((l) => `<ellipse cx="${px(l.x)}" cy="${px(l.y)}" rx="${px(l.r * 1.3)}" ry="${px(l.r * 0.8)}" fill="${l.color}" opacity=".92"/>` +
    `<ellipse cx="${px(l.x - l.r * 0.3)}" cy="${px(l.y - l.r * 0.32)}" rx="${px(l.r * 0.6)}" ry="${px(l.r * 0.3)}" fill="#fff" opacity=".22"/>`).join('');
  return `<g transform="translate(${px(x)} ${BASE}) scale(${px(scale * 100) / 100})">${wood}${shadows}${pads}</g>`;
}

// The pot on a low wooden stand. A later stage has a wider pot.
export function drawPot(x, stage) {
  const half = 16 + stage * 7;
  return rect(x - half - 14, GROUND - 12, (half + 14) * 2, 6, '#4a2f2a', 'rx="2"') +
    rect(x - half - 8, GROUND - 6, 6, 6, '#3a2420') + rect(x + half + 2, GROUND - 6, 6, 6, '#3a2420') +
    `<path d="M${px(x - half)} ${BASE + 4}H${px(x + half)}L${px(x + half - 5)} ${GROUND - 12}H${px(x - half + 5)}Z" fill="#3b2f66"/>` +
    rect(x - half, BASE + 4, half * 0.5, GROUND - 16 - BASE, '#54469a', 'opacity=".6"') +
    rect(x - half - 4, BASE, half * 2 + 8, 6, '#54469a', 'rx="2"') +
    `<ellipse cx="${px(x)}" cy="${BASE}" rx="${px(half - 2)}" ry="4" fill="#2f6b4f"/>`;
}

// 8 leaves fall from the tree, each from its own pad.
export function drawFallingLeaves({ leaves }, { x, scale }) {
  if (leaves.length <= 6) return '';
  return Array.from({ length: 8 }, (_, i) => {
    const leaf = leaves[Math.floor(leaves.length * ((i * 0.37) % 1))];
    return `<g transform="translate(${px(x + leaf.x * scale)} ${px(BASE + leaf.y * scale)})">` +
      `<ellipse class="fall" style="animation-duration:${7 + (i % 4)}s;animation-delay:-${px(i * 1.3)}s" rx="4" ry="2.2" fill="${leaf.color}"/></g>`;
  }).join('');
}

// Raked gravel in front of the pot, with one rock.
export function drawGravel(width, rockX) {
  let gravel = rect(0, GROUND, width, 34, '#0e1230');
  for (let k = 0; k < 4; k++) {
    const y = GROUND + 7 + k * 8;
    gravel += `<path d="M0 ${y}Q${px(width / 4)} ${y - 3} ${px(width / 2)} ${y}T${width} ${y}" stroke="#232a5a" stroke-width="1.3" fill="none"/>`;
  }
  return gravel + `<ellipse cx="${px(rockX)}" cy="${GROUND + 16}" rx="40" ry="13" fill="#0e1230" stroke="#2a3266" stroke-width="1.3"/>` +
    `<ellipse cx="${px(rockX)}" cy="${GROUND + 15}" rx="24" ry="8" fill="#2b3160"/><ellipse cx="${px(rockX - 4)}" cy="${GROUND + 12}" rx="14" ry="4" fill="#3e4682"/>`;
}
