// The Codeforces card: the rating history as a mountain. The rank chooses the scene.

import { BOLD, END, escapeXml, FONT, formatDate, formatNumber, halo, MIDDLE, px, rect, seededRandom, text } from '../../svg.js';
import { createPlacer } from './placer.js';
import { rankOf, RANKS } from './ranks.js';
import { buildRidge } from './ridge.js';
import { drawScene, drawStars } from './scenes.js';
import { stylesFor } from './styles.js';
import { summarize } from './summary.js';

export const HALF_WIDTH = 414;
export const FULL_WIDTH = 840;

const PANEL_Y = 432;
const TREE_Y = 402;

export function renderCodeforces(entry, theme, { width = HALF_WIDTH } = {}) {
  const facts = summarize(entry.data);
  const full = width > 600;
  const height = full ? 520 : 596;
  const rank = facts.rank ?? RANKS[0];
  const ridge = buildRidge(facts, width, full);
  const placer = createPlacer(width, ridge.points);
  const random = seededRandom(11);
  const [nowX, nowY] = ridge.points.at(-1);
  const ctx = { facts, theme, width, height, full, rank, ridge, placer, random, now: { x: nowX, y: nowY } };

  // The order is the priority for the free places.
  const header = drawHeader(ctx, entry.username);
  const flag = drawFlag(ctx);
  const goal = drawGoal(ctx);
  const trees = drawTrees(ctx);
  const milestones = drawMilestones(ctx);
  ctx.peaks = findPeaks(ctx);
  const stars = drawStars(ctx, rank.scene);
  const scene = drawScene(rank.scene, ctx);

  const body = [
    rect(0, 0, width, height, 'url(#sky)'), stars, scene.back,
    drawHills(ctx), drawMountain(ctx, scene.rock), drawContours(ctx), goal.line, drawRidgeLine(ctx),
    `<path d="M-4 ${height}V372Q${px(width * 0.25)} 350 ${px(width * 0.5)} 368T${width + 4} 356V${height}z" fill="${theme.ground}"/>`,
    scene.middle, milestones, goal.label, flag, drawClimber(ctx), scene.front, header, trees, drawFacts(ctx),
  ].join('');

  const label = facts.rated
    ? `Codeforces: rating ${formatNumber(facts.rating)}, ${rank.name}, highest ${formatNumber(facts.highest)}`
    : 'Codeforces: no rated contests yet';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}" font-family="${FONT}">` +
    `<defs>${drawDefs(ctx)}</defs><style>${stylesFor(body)}</style><g clip-path="url(#card)">${body}</g></svg>\n`;
}

const rankName = (rank, full) => (full ? rank.name : rank.short);
const badgeWidth = (label, size) => label.length * size * 0.53 + size * 1.2;

// A label on the colour of a rank.
function badge(x, y, size, rank, label, theme) {
  const width = badgeWidth(label, size);
  const height = size * 1.6;
  const shadow = rect(x - 2, y - 2, width + 4, height + 4, '#05060f', 'rx="7" opacity=".6"');
  const [textX, textY] = [x + width / 2, y + size * 1.16];
  if (!rank.twoColors) {
    return shadow + rect(x, y, width, height, rank.color, 'rx="5"') + text(textX, textY, size, theme.ink, label, `${MIDDLE} ${BOLD}`);
  }
  const first = /^[A-Z]/.test(label) ? label[0] : '';
  return shadow + rect(x, y, width, height, '#0b0710', `rx="5" stroke="${rank.color}" stroke-width="2"`) +
    `<text x="${px(textX)}" y="${px(textY)}" font-size="${size}" fill="#ff7a80" ${MIDDLE} ${BOLD}><tspan fill="${theme.text}">${first}</tspan>${escapeXml(label.slice(first.length))}</text>`;
}

function drawHeader({ facts, theme, width, full, rank, placer, now }, username) {
  const userWidth = username.length * 8 + 14;
  placer.reserve({ x: 14, y: 10, width: 150, height: 84 }, { x: width - userWidth, y: 14, width: userWidth, height: 24 });
  const title = text(24, 34, 18, theme.text, 'Codeforces', BOLD) + text(width - 14, 32, 14, theme.soft, username, END);
  if (!facts.rated) {
    placer.reserve({ x: 14, y: 92, width: 170, height: 28 });
    return title + text(24, 80, 42, theme.text, 'Unrated', `${BOLD} letter-spacing="-1"`) + text(24, 108, 15, theme.soft, 'No rated contests yet');
  }
  const { name, size, width: nameWidth } = rankBadge(rank, full);
  placer.reserve({ x: 14, y: 92, width: nameWidth + 16, height: 38 }, { x: now.x - 14, y: now.y - 44, width: 34, height: 50 });
  return title + text(24, 85, 54, theme.text, formatNumber(facts.rating), `${BOLD} letter-spacing="-1.5"`) + badge(24, 97, size, rank, name, theme);
}

function rankBadge(rank, full) {
  const name = rankName(rank, full);
  const size = full || badgeWidth(name, 18) <= 160 ? 18 : 15;
  return { name, size, width: badgeWidth(name, size) };
}

const flagShape = (x, y, theme) => `<path d="M${px(x)} ${px(y)}v-32" stroke="#fff" stroke-width="2.2"/>` +
  `<path class="flag" style="transform-origin:${px(x)}px ${px(y)}px" d="M${px(x)} ${px(y - 32)}l22 7 -22 8z" fill="${theme.accent}"/>`;

const isAtHighest = (facts) => facts.highestIndex === facts.history.length - 1;

// The flag on the highest rating. When that is the rating now, the climber holds the flag.
function drawFlag({ facts, theme, rank, ridge, placer }) {
  if (!facts.rated || isAtHighest(facts)) return '';
  const x = ridge.x(facts.highestIndex);
  const y = ridge.y(facts.highest);
  const label = `Highest ${formatNumber(facts.highest)}`;
  const labelWidth = label.length * 7.8;
  placer.reserve({ x: x - 4, y: y - 36, width: 32, height: 40 });
  const spot = placer.place(labelWidth, 32, [
    [x - 12, y - 71], [x - labelWidth + 8, y - 71], [x + 28, y - 46], [x - labelWidth - 10, y - 46], [x - labelWidth / 2, y - 84],
  ]) ?? { x: x - 12, y: y - 71 };
  return flagShape(x, y, theme) + text(spot.x, spot.y + 14, 15, theme.text, label, `${BOLD} ${halo(rank.sky[0])}`) +
    text(spot.x, spot.y + 31, 13, theme.soft, formatDate(facts.history[facts.highestIndex].date), halo(rank.sky[0]));
}

// A dashed line at the next rank, with the points that are missing.
function drawGoal({ facts, theme, width, full, rank, ridge, placer, now }) {
  if (!facts.next) return { line: '', label: '' };
  const { next } = facts;
  const y = ridge.y(next.from);
  const missing = formatNumber(next.from - facts.rating);
  const label = full ? `${missing} points to ${next.name}` : `+${missing} to ${next.short}`;
  const labelWidth = badgeWidth(label, 14);
  const columns = [now.x - 18 - labelWidth, now.x - 40 - labelWidth, (width - labelWidth) / 2, width * 0.4, width - 14 - labelWidth, width * 0.3];
  const spot = placer.place(labelWidth, 24, [
    ...columns.map((x) => [x, y - 29]), [width - 14 - labelWidth, 46], [width * 0.42, 46], [width * 0.42, 12], ...columns.map((x) => [x, y + 6]),
  ]);
  // The line starts after the badge of the rank when they have the same height.
  const start = y > 88 && y < 132 ? 34 + rankBadge(rank, full).width : 0;
  return {
    line: `<path d="M${px(start)} ${px(y)}H${width}" stroke="${next.color}" stroke-width="1.6" stroke-dasharray="7 6"/>`,
    label: spot ? badge(spot.x, spot.y, 14, next, label, theme) : '',
  };
}

// The first contest at each rank. The highest ranks get a badge first, when there is a free place.
function drawMilestones({ facts, theme, full, rank, ridge, placer }) {
  if (!facts.rated) return '';
  const { history, highest } = facts;
  const reached = RANKS.filter((r) => r.from > history[0].rating && r.from <= highest).reverse();
  let badgesLeft = full ? 5 : 3;
  let dots = '';
  let badges = '';
  for (const milestone of reached) {
    const index = history.findIndex((c) => c.rating >= milestone.from);
    const x = ridge.x(index);
    const y = ridge.y(history[index].rating);
    const label = `${rankName(milestone, full)} ${formatNumber(milestone.from)}`;
    const labelWidth = badgeWidth(label, 15);
    const spot = badgesLeft > 0
      ? placer.place(labelWidth + 4, 46, [15, 34, 60, 88].flatMap((gap) => [[x - 6, y + gap], [x - labelWidth + 6, y + gap], [x - labelWidth / 2, y + gap]]))
      : null;
    if (spot) {
      badgesLeft--;
      badges += `<path d="M${px(x)} ${px(y)}V${px(spot.y + 4)}" stroke="${milestone.color}" stroke-width="2.5"/>` + badge(spot.x, spot.y, 15, milestone, label, theme) +
        text(spot.x + 2, spot.y + 41, 14, theme.text, formatDate(history[index].date), `font-weight="600" ${halo(rank.rock[1])}`);
    }
    dots += `<circle cx="${px(x)}" cy="${px(y)}" r="${spot ? 5.5 : 3.5}" fill="#fff" stroke="${milestone.color}" stroke-width="${spot ? 3 : 2}"/>`;
  }
  return dots + badges;
}

// One tree for each difficulty, or for a group of difficulties when there are many.
function drawTrees({ facts, theme, width, full, rank, placer }) {
  const groups = groupDifficulties(facts.solved.byDifficulty, full);
  if (groups.length === 0) return '';
  const largest = Math.max(...groups.map((g) => g.count));
  const column = (width - 32) / groups.length;
  const title = { x: full ? 108 : 62, y: 314, width: 226 };
  let trees = '';
  groups.forEach(({ from, label, count }, i) => {
    const x = 16 + column * (i + 0.5);
    const treeHeight = 16 + (count / largest) * 82;
    const countY = TREE_Y - 12 - treeHeight;
    trees += treeShape(x, treeHeight, Math.min(column * 0.46, 9 + treeHeight * 0.17), rankOf(from).color, theme) +
      text(x, countY, 14, theme.text, formatNumber(count), `${MIDDLE} ${BOLD} ${halo(rank.rock[1], 5)}`) +
      text(x, 421, full ? 13 : 12, theme.soft, label, MIDDLE);
    // The title stays above the trees below it.
    if (x + 14 > title.x && x - 14 < title.x + title.width) title.y = Math.min(title.y, countY - 22);
    placer.reserve({ x: x - 14, y: countY - 13, width: 28, height: 400 });
  });
  placer.reserve({ x: title.x, y: title.y - 14, width: title.width, height: 20 });
  return text(title.x, title.y, 15, theme.text, 'Problems solved by difficulty', `${BOLD} ${halo(rank.rock[1])}`) + trees;
}

function groupDifficulties(byDifficulty, full) {
  if (byDifficulty.length === 0) return [];
  const lowest = byDifficulty[0].difficulty;
  const highest = byDifficulty.at(-1).difficulty;
  const limits = [[100, 12], [200, full ? 14 : 10], [300, Infinity]];
  const [step] = limits.find(([size, limit]) => (highest - lowest) / size < limit);
  const groups = [];
  for (let from = lowest; from <= highest; from += step) {
    const count = byDifficulty.filter((d) => d.difficulty >= from && d.difficulty < from + step).reduce((sum, d) => sum + d.count, 0);
    groups.push({ from, count, label: step > 100 ? `${from}+` : String(from) });
  }
  return groups;
}

function treeShape(x, height, halfWidth, color, theme) {
  let shape = rect(x - 1.5, TREE_Y - 6, 3, 8, '#3a2a2a');
  for (let layer = 0; layer < 3; layer++) {
    const bottom = TREE_Y - 5 - layer * height * 0.27;
    const side = halfWidth * (1 - layer * 0.24);
    const start = `M${px(x)} ${px(bottom - height * 0.46)}l${px(side)} ${px(height * 0.46)}h`;
    shape += `<path d="${start}${px(-2 * side)}z" fill="${color}"/><path d="${start}${px(-side)}z" fill="${theme.ink}" opacity=".28"/>`;
  }
  return shape;
}

// The local high points of the ridge. Each one is a function from an offset to a point.
function findPeaks({ ridge: { points }, full }) {
  const scale = full ? 1.5 : 1;
  const peaks = [];
  let lastX = -Infinity;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    if (y > points[i - 1][1] || y > points[i + 1][1] || x - lastX < (full ? 26 : 17)) continue;
    lastX = x;
    peaks.push((dx, dy) => `${px(x + dx * scale)} ${px(y + dy)}`);
  }
  return peaks;
}

const ridgePath = (points) => points.map(([x, y]) => `${px(x)} ${px(y)}`).join('L');

function mountainPath({ ridge: { points }, width, height, now }) {
  return `M-4 ${height}V${px(points[0][1] + 14)}L${ridgePath(points)}L${width + 4} ${px(now.y + 20)}V${height}z`;
}

function drawHills({ rank, width, height }) {
  const at = (share, y) => `${px(width * share)} ${y}`;
  return `<path d="M-10 330L${at(0.12, 236)} ${at(0.2, 268)} ${at(0.33, 190)} ${at(0.44, 244)} ${at(0.6, 176)} ${at(0.74, 226)} ${at(0.9, 168)} ${width + 10} 214V${height}H-10z" fill="${rank.hills}"/>`;
}

function drawMountain(ctx, rock) {
  const { facts, rank, width, random, ridge, peaks } = ctx;
  const shadows = peaks.map((at) => {
    const bend = random() * 12;
    return `<path d="M${at(0, 0)}L${at(-4, 24)} ${at(5, 44 + bend)} ${at(-6, 72)} ${at(7, 104 + bend)} ${at(-2, 150)}L${at(46, 150)} ${at(30, 96)} ${at(34, 60)}z" fill="url(#shadow)"/>`;
  }).join('');
  let snow = '';
  if (rank.snow && facts.rated) {
    const snowY = ridge.y(facts.highest) + 34;
    const edge = [];
    for (let x = 0; x <= width + 14; x += 13) edge.push(`${x} ${px(snowY + (edge.length % 2 ? 9 : -6) + (random() - 0.5) * 6)}`);
    snow = `<path d="M0 0L${edge.join('L')}L${width + 14} 0z" fill="${rank.snow}"/>`;
  }
  return `<path d="${mountainPath(ctx)}" fill="url(#rock)"/><g clip-path="url(#mountain)">${shadows}${rock}${snow}</g>`;
}

// A dotted line at each rank.
function drawContours({ facts, width, ridge }) {
  if (!facts.rated) return '';
  return RANKS.filter((r) => r.from > ridge.bottom && r.from < ridge.top && r !== facts.next)
    .map((r) => `<path d="M0 ${px(ridge.y(r.from))}H${width}" stroke="#dfe5ff" stroke-opacity=".28" stroke-dasharray="2 6"/>`).join('');
}

function drawRidgeLine({ facts, ridge }) {
  if (!facts.rated) return '';
  return `<path class="ridge" pathLength="100" d="M${ridgePath(ridge.points)}" fill="none" stroke="url(#ranks)" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>`;
}

function drawClimber({ facts, theme, now }) {
  if (!facts.rated) return '';
  const hand = isAtHighest(facts) ? flagShape(12, 2, theme) : '<path d="M9 -14l3 15" stroke="#fff" stroke-width="1.5"/>';
  return `<g class="climber"><g transform="translate(${px(now.x)} ${px(now.y - 2)})">${hand}` +
    '<path d="M-1 0l1 -9 5 9M0 -9l1 -8" stroke="#ff8a4c" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M1 -15l9 2" stroke="#ff8a4c" stroke-width="2.6" stroke-linecap="round"/><rect x="-6" y="-19" width="6" height="9" rx="2" fill="#ffd166"/>' +
    `<circle cx="2" cy="-22" r="3.8" fill="#ffe0c2"/><path d="M-2 -23a4 4 0 0 1 8 0z" fill="${theme.accent}"/></g></g>`;
}

function drawFacts({ facts, theme, width, height, full }) {
  const { best, wins, lastGain, solved, hardest, history, gains } = facts;
  const none = '–';
  const items = [
    best
      ? ['Best finish', `#${formatNumber(best.place)}`, wins > 1 ? `won ${formatNumber(wins)} contests` : formatDate(best.date, { withDay: true })]
      : ['Best finish', none, 'after the first contest'],
    lastGain === null || lastGain === undefined
      ? ['Last contest', none, 'after 2 contests']
      : ['Last contest', `${lastGain > 0 ? '+' : ''}${formatNumber(lastGain)}`, 'rating points'],
    ['Problems solved', formatNumber(solved.total), hardest ? `hardest rated ${formatNumber(hardest)}` : 'no rated problems yet'],
    ['Contests', formatNumber(history.length), history.length > 1 ? `rating went up in ${formatNumber(gains)}` : `rated contest${history.length === 1 ? '' : 's'}`],
  ];
  const columns = full ? 4 : 2;
  const columnWidth = (width - 20) / columns;
  let panel = rect(0, PANEL_Y, width, height - PANEL_Y, theme.panel);
  items.forEach(([label, value, note], i) => {
    const x = 24 + (i % columns) * columnWidth;
    const y = PANEL_Y + Math.floor(i / columns) * 80;
    if (i % columns) panel += rect(x - 20, y + 14, 1, 58, theme.divider);
    panel += text(x, y + 25, 14, theme.muted, label) + text(x, y + 54, 27, theme.text, value, BOLD) + text(x, y + 74, 13, theme.muted, note);
  });
  return full ? panel : panel + rect(24, PANEL_Y + 80, width - 48, 1, theme.divider);
}

function drawDefs(ctx) {
  const { facts, rank, width, height, ridge } = ctx;
  const vertical = (id, colors, offsets) => `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${offsets[i]}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  let ranks = '';
  if (facts.rated) {
    // The ridge line changes its colour at each rank.
    const share = (rating) => Math.round(Math.min(1, Math.max(0, (rating - ridge.bottom) / (ridge.top - ridge.bottom))) * 1e4) / 1e4;
    const stops = RANKS.flatMap((r, i) => [r.from, RANKS[i + 1]?.from ?? Infinity].map((rating) => `<stop offset="${share(rating)}" stop-color="${r.color}"/>`));
    ranks = `<linearGradient id="ranks" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${px(ridge.y(ridge.bottom))}" y2="${px(ridge.y(ridge.top))}">${stops.join('')}</linearGradient>`;
  }
  const summit = rank.scene !== 'summit' ? '' : '<radialGradient id="halo"><stop stop-color="#ffe28a" stop-opacity=".85"/><stop offset=".35" stop-color="#ffb83c" stop-opacity=".4"/><stop offset="1" stop-color="#ffb83c" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="ray" x2="0" y1="1" y2="0"><stop stop-color="#ffe9a8" stop-opacity=".4"/><stop offset=".8" stop-color="#ffd45e" stop-opacity="0"/></linearGradient>';
  return `<clipPath id="card"><rect width="${width}" height="${height}" rx="12"/></clipPath><clipPath id="mountain"><path d="${mountainPath(ctx)}"/></clipPath>` +
    vertical('sky', rank.sky, [0, 0.28, 0.5]) + vertical('rock', rank.rock, [0, 0.6]) + ranks +
    '<linearGradient id="shadow" x2="0" y2="1"><stop stop-color="#0a0d20" stop-opacity=".42"/><stop offset="1" stop-color="#0a0d20" stop-opacity="0"/></linearGradient>' + summit +
    '<filter id="blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="20"/></filter>';
}
