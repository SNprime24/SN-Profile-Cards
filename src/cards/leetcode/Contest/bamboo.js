// The bamboo grove of the contest card. Each contest is one stalk, and its height is the rating after that contest.

import { BOLD, formatNumber, halo, px, rect, text } from '../../../svg.js';
import { PANEL_Y } from '../../utils/layout.js';
import { DIFFICULTY_COLORS, GROUND, HILL_HALO, SKY_HALO } from '../shared/index.js';

// The grove shows the last contests only, so that the stalks are not too thin.
export const SHOWN = 40;

const GREEN = { body: '#3d9a66', node: '#24603f', leaf: '#5cc887', leafDark: '#2f8456' };
const GOLD = { body: '#c9a23a', node: '#8a6a1c', leaf: '#ffc01e', leafDark: '#d89a12' };
const GRID = '#3a4488';
// The space between 2 nodes of a stalk.
const NODE_GAP = 22;

// The area of the stalks. The lowest rating stands above the ground, so that each stalk shows.
const chartArea = ({ width, full }) => ({ left: 24, right: width - 24, top: full ? 150 : 172, bottom: GROUND - 34 });

// A bamboo leaf of length `size` that points to the right from (0, 0).
const leafPath = (size) => `M0 0Q${px(size / 2)} -${px(size * 0.22)} ${px(size)} 0Q${px(size / 2)} ${px(size * 0.22)} 0 0Z`;

// Tall dark stalks far behind the grove.
export function drawFarBamboo({ width, random }) {
  let far = '';
  for (let i = 0; i < width / 46; i++) {
    const [x, w] = [random() * width, 5 + random() * 5];
    far += rect(x, 0, w, GROUND, '#141b45', 'opacity=".9"');
    for (let y = 30 + random() * 30; y < GROUND; y += 34) far += rect(x - 0.5, y, w + 1, 2, '#0c1133');
  }
  return far;
}

// The moss ground of the grove, with tufts of grass.
export function drawMoss({ width, random }) {
  let edge = `M0 ${GROUND}`;
  for (let x = 0; x < width; x += 18) edge += `Q${px(x + 9)} ${px(GROUND - 3 - random() * 4)} ${px(x + 18)} ${GROUND}`;
  let tufts = '';
  for (let i = 0; i < width / 14; i++) {
    const [x, y] = [random() * width, GROUND + 6 + random() * (PANEL_Y - GROUND - 10)];
    tufts += `<path d="M${px(x)} ${px(y)}l-3 -6M${px(x)} ${px(y)}l0 -8M${px(x)} ${px(y)}l3 -6" stroke="#2b5c4a" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  return rect(0, GROUND, width, PANEL_Y - GROUND, '#0f2229') + `<path d="${edge}V${PANEL_Y}H0Z" fill="#14302e"/>` + tufts;
}

// The rating lines, the stalks, the falling leaves and the label of the highest rating.
export function drawGrove(ctx, history) {
  const { theme, width, full, random } = ctx;
  if (history.length === 0) return drawFirstShoot(ctx);
  const area = chartArea(ctx);
  const ratings = history.map((c) => c.rating);
  const [low, high] = [Math.min(...ratings), Math.max(...ratings)];
  // The rating lines are every 100, or every 200 for a large range.
  const step = high - low > 700 ? 200 : 100;
  const bottom = Math.floor((low - 30) / step) * step;
  const top = Math.ceil((high + 30) / step) * step;
  const X = (i) => area.left + ((i + 0.5) / history.length) * (area.right - area.left);
  const Y = (rating) => area.bottom - ((rating - bottom) / (top - bottom)) * (area.bottom - area.top);

  // A rating label goes on the left or the right of its line, where no stalk top is near. Else it does not show.
  const near = (x1, x2, y) => ratings.some((rating, i) => X(i) > x1 - 14 && X(i) < x2 + 14 && Y(rating) < y + 14);
  let grid = '';
  for (let rating = bottom; rating <= top; rating += step) {
    const y = Y(rating);
    grid += rect(area.left, y, area.right - area.left, 1, GRID, 'opacity=".55"');
    if (!near(area.left, area.left + 40, y)) grid += text(area.left, y - 5, 13, theme.muted, formatNumber(rating), halo(SKY_HALO));
    else if (!near(area.right - 40, area.right, y)) grid += text(area.right, y - 5, 13, theme.muted, formatNumber(rating), `text-anchor="end" ${halo(SKY_HALO)}`);
  }

  // The highest stalk is gold, and the last stalk has a ring at its top. A later contest wins a tie.
  const best = ratings.lastIndexOf(high);
  const last = history.length - 1;
  const stalkWidth = Math.max(3, Math.min(11, ((area.right - area.left) / history.length) * 0.46));
  let stalks = '';
  history.forEach((contest, i) => {
    const gold = i === best;
    const crown = (gold ? `<circle class="glow" r="${px(stalkWidth * 2 + 10)}" fill="${DIFFICULTY_COLORS.Medium}" opacity=".3"/>` : '') +
      (i === last ? `<circle r="${px(stalkWidth / 2 + 9)}" fill="none" stroke="#fff" stroke-width="1.6"/>` : '');
    stalks += drawStalk(X(i), Y(contest.rating), stalkWidth, gold ? GOLD : GREEN, random, crown);
  });
  const tops = history.map((contest, i) => [X(i), Y(contest.rating), i === best ? GOLD.leaf : i % 2 ? GREEN.leaf : GREEN.leafDark]);

  const [bestX, bestY] = [X(best), Y(high)];
  const anchor = bestX > width - 60 ? 'end' : bestX < 60 ? 'start' : 'middle';
  const highLabel = text(bestX, bestY - stalkWidth - 16, 14, DIFFICULTY_COLORS.Medium, formatNumber(high), `text-anchor="${anchor}" ${BOLD} ${halo(SKY_HALO)}`);
  return grid + stalks + drawFallingLeaves(random, tops, full ? 18 : 12) + highLabel;
}

// One stalk, drawn from its foot so that it shakes a little around the foot. Its top has 3 leaves that sway,
// and `crown`, extra drawing at the top such as a glow or a ring.
function drawStalk(x, y, width, look, random, crown) {
  const height = GROUND + 2 - y;
  let body = rect(-width / 2, -height, width, height, look.body, `rx="${px(Math.min(2, width / 3))}"`) +
    rect(-width / 2 + width * 0.15, -height + 2, width * 0.25, height - 2, '#b8f0c8', 'opacity=".35"');
  for (let nodeY = -NODE_GAP; nodeY > -height + 5; nodeY -= NODE_GAP) body += rect(-width / 2 - 0.6, nodeY, width + 1.2, 1.8, look.node);
  const size = 8 + width * 0.9;
  const leaf = (angle, fill) => `<path transform="rotate(${angle})" d="${leafPath(size)}" fill="${fill}"/>`;
  const leaves = leaf(-150, look.leafDark) + leaf(-35, look.leaf) + leaf(-95, look.leaf);
  const shake = `style="animation-duration:${px(2.6 + random() * 1.8)}s;animation-delay:-${px(random() * 4)}s"`;
  const sway = `style="animation-delay:-${px(random() * 3)}s"`;
  return `<g transform="translate(${px(x)} ${GROUND + 2})"><g class="shake" ${shake}>${body}` +
    `<g transform="translate(0 ${px(-height)})">${crown}<g class="sway" ${sway}>${leaves}</g></g></g></g>`;
}

// Leaves fall from the tops of the stalks. Half of them drift to the left, and half to the right.
function drawFallingLeaves(random, tops, count) {
  let leaves = '';
  for (let i = 0; i < count; i++) {
    const [x, y, fill] = tops[Math.floor(random() * tops.length)];
    const style = `style="animation-duration:${px(6 + random() * 5)}s;animation-delay:-${px(random() * 11)}s"`;
    leaves += `<g transform="translate(${px(x)} ${px(y)})"><path class="${i % 2 ? 'drop' : 'drop2'}" ${style} d="${leafPath(9)}" fill="${fill}"/></g>`;
  }
  return leaves;
}

// No contests yet: one small dashed shoot waits for the first contest.
function drawFirstShoot({ theme }) {
  return `<path d="M54 ${GROUND}v-22" stroke="${theme.soft}" stroke-width="4" stroke-dasharray="4 3"/>` +
    text(70, GROUND - 10, 14, theme.soft, 'Your first contest plants the first stalk', halo(HILL_HALO));
}
