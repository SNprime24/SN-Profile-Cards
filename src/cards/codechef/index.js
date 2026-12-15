// The CodeChef card: a lantern festival at night. One lantern is lit for each star,
// the rating history is a string of bulbs, and a crowd walks between the food stalls.

import { BOLD, END, escapeXml, FONT, formatDate, formatNumber, halo, MIDDLE, px, rect, seededRandom, text } from '../../svg.js';
import { createPlacer } from '../codeforces/placer.js';

export const HALF_WIDTH = 414;
export const FULL_WIDTH = 840;

const PANEL_Y = 432;
const CHART = { top: 228, bottom: 368 };
// The chart always shows the bands from 1 to 5 stars.
const ALWAYS_LOW = 1200;
const ALWAYS_HIGH = 2200;

// The CodeChef stars. `color` follows the CodeChef colour, made lighter for a dark card.
export const STARS = [
  { stars: 1, from: -Infinity, color: '#a3a9c0' },
  { stars: 2, from: 1400, color: '#4cc26a' },
  { stars: 3, from: 1600, color: '#5f8ff0' },
  { stars: 4, from: 1800, color: '#b07ee0' },
  { stars: 5, from: 2000, color: '#ffc531' },
  { stars: 6, from: 2200, color: '#ff8f2e' },
  { stars: 7, from: 2500, color: '#ff4f60' },
];
export const starsOf = (rating) => STARS.findLast((s) => rating >= s.from);

const UNLIT = '#2a3160';
// The 2 poles that hold the lantern rope and the string of bulbs.
const POLE_INSET = 12;
const POLE_TOP = 142;
// The street: the stalls stand on it, and the crowd walks on it.
const STREET_Y = 418;
const SKY = ['#070a1c', '#18204a', '#3a2f6a'];

export function renderCodechef(entry, theme, { width = HALF_WIDTH } = {}) {
  const data = entry.data;
  const full = width > 600;
  const height = full ? 520 : 596;
  const rated = data.history.length > 0;
  const level = rated ? starsOf(data.rating ?? data.history.at(-1).rating) : null;
  const random = seededRandom(7);
  const chart = buildChart(data.history, width, full);
  const placer = createPlacer(width, chart.points);
  const ctx = { data, theme, width, height, full, rated, level, random, chart, placer };

  const header = drawHeader(ctx, entry.username);
  for (const { x, y } of lanternSpots(ctx)) placer.reserve({ x: x - 18, y: y - 4, width: 36, height: 56 });
  for (const band of bands(chart)) placer.reserve(band.labelBox);
  if (rated) placer.reserve({ x: chart.points.at(-1)[0] - 12, y: chart.points.at(-1)[1] - 12, width: 24, height: 24 });
  const goal = drawGoal(ctx);
  const fireworks = drawFireworks(ctx);
  const bulbs = drawBulbs(ctx);
  const body = [
    rect(0, 0, width, height, 'url(#sky)'), drawStarsInSky(ctx), fireworks, drawBands(ctx), drawPoles(ctx), goal,
    bulbs, drawStalls(ctx), drawCrowd(ctx), drawLanterns(ctx), header, drawFacts(ctx),
  ].join('');

  const label = rated
    ? `CodeChef: rating ${formatNumber(data.rating ?? data.history.at(-1).rating)}, ${data.stars} stars, highest ${formatNumber(data.highestRating ?? 0)}`
    : 'CodeChef: no rated contests yet';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}" font-family="${FONT}">` +
    `<defs>${drawDefs(ctx)}</defs><style>${styles(body)}</style><g clip-path="url(#card)">${body}</g></svg>\n`;
}

const badgeWidth = (label, size) => label.length * size * 0.53 + size * 1.2;

function badge(x, y, size, fill, label, theme) {
  const width = badgeWidth(label, size);
  return rect(x - 2, y - 2, width + 4, size * 1.6 + 4, '#05060f', 'rx="7" opacity=".6"') + rect(x, y, width, size * 1.6, fill, 'rx="5"') +
    text(x + width / 2, y + size * 1.16, size, theme.ink, label, `${MIDDLE} ${BOLD}`);
}

function drawHeader({ data, theme, width, rated, level, placer }, username) {
  const userWidth = username.length * 8 + 14;
  placer.reserve({ x: 14, y: 10, width: 150, height: 120 }, { x: width - userWidth, y: 14, width: userWidth, height: 24 });
  const title = text(24, 34, 18, theme.text, 'CodeChef', BOLD) + text(width - 14, 32, 14, theme.soft, username, END);
  if (!rated) return title + text(24, 80, 42, theme.text, 'Unrated', `${BOLD} letter-spacing="-1"`) + text(24, 108, 15, theme.soft, 'No rated contests yet');
  const rating = data.rating ?? data.history.at(-1).rating;
  const starLabel = `${data.stars} ★`;
  let header = title + text(24, 85, 54, theme.text, formatNumber(rating), `${BOLD} letter-spacing="-1.5"`) + badge(24, 97, 18, level.color, starLabel, theme);
  if (data.division) {
    const x = 34 + badgeWidth(starLabel, 18);
    header += rect(x, 97, badgeWidth(data.division, 15), 28.8, 'none', `rx="5" stroke="${theme.soft}" stroke-width="1.5"`) +
      text(x + badgeWidth(data.division, 15) / 2, 116, 15, theme.soft, data.division, `${MIDDLE} font-weight="700"`);
  }
  return header;
}

// The rating history as points. A long history keeps the first, the last and the highest contest.
// A user with no contests gets the scale with no points.
function buildChart(history, width, full) {
  const ratings = history.map((c) => c.rating);
  const last = ratings.length - 1;
  const highest = ratings.length > 0 ? Math.max(...ratings) : ALWAYS_LOW;
  const highestIndex = ratings.indexOf(highest);
  const next = ratings.length > 0 ? STARS.find((s) => s.from > ratings[last]) ?? null : null;
  const low = Math.min(ALWAYS_LOW, Math.floor((Math.min(highest, ...ratings) - 60) / 100) * 100);
  const high = Math.max(ALWAYS_HIGH, highest + 40, (next?.from ?? 0) + 40);
  const [left, right] = [26, width - (full ? 120 : 64)];
  const x = (i) => (last === 0 ? right : left + (i / last) * (right - left));
  const y = (rating) => CHART.bottom - ((rating - low) / (high - low)) * (CHART.bottom - CHART.top);
  const every = Math.ceil(ratings.length / (full ? 110 : 56));
  const shown = ratings.map((_, i) => i).filter((i) => i % every === 0 || i === highestIndex || i === last || i === 0);
  return { ratings, highest, highestIndex, next, low, high, x, y, width, full, shown, points: shown.map((i) => [x(i), y(ratings[i])]) };
}

// The star bands in the chart. Each one has a label at the right edge.
function bands(chart) {
  return STARS.map((s, i) => {
    const top = Math.max(chart.low, s.from);
    const bottom = Math.min(chart.high, STARS[i + 1]?.from ?? Infinity);
    if (top >= bottom) return null;
    const [y1, y2] = [chart.y(bottom), chart.y(top)];
    // A thin band gets a smaller label, but every band gets one.
    const size = Math.max(11, Math.min(chart.full ? 14 : 13, y2 - y1 - 3));
    const labelY = Math.min(y2 - 3, (y1 + y2) / 2 + size * 0.36);
    return { star: s, y1, y2, size, labelY, labelBox: { x: chart.width - 46, y: labelY - size, width: 46, height: size + 4 } };
  }).filter(Boolean);
}

function drawBands({ chart, theme, width }) {
  return bands(chart).map(({ star, y1, y2, size, labelY }) => rect(0, y1, width, y2 - y1, star.color, `opacity="${star.stars % 2 ? 0.07 : 0.12}"`) +
    text(width - 14, labelY, size, star.color, `${star.stars} ★`, `${END} font-weight="700" ${halo(theme.ink)}`)).join('');
}

// A dashed line at the next star, with the points that are missing.
function drawGoal({ chart, data, theme, width, full, placer }) {
  if (!chart.next) return '';
  const { next } = chart;
  const y = chart.y(next.from);
  const rating = data.rating ?? chart.ratings.at(-1);
  const label = full ? `${formatNumber(next.from - rating)} points to ${next.stars} ★` : `+${formatNumber(next.from - rating)} to ${next.stars} ★`;
  const labelWidth = badgeWidth(label, 14);
  const [nowX] = chart.points.at(-1);
  const columns = [nowX - 14 - labelWidth, width / 2 - labelWidth / 2, width * 0.3, 40];
  const spot = placer.place(labelWidth, 24, [...columns.map((x) => [x, y - 29]), ...columns.map((x) => [x, y + 6])]);
  return `<path d="M0 ${px(y)}H${width}" stroke="${next.color}" stroke-width="1.6" stroke-dasharray="7 6"/>` + (spot ? badge(spot.x, spot.y, 14, next.color, label, theme) : '');
}

// The bulb string, from the left pole through each contest to the right pole.
function bulbString({ chart, width }) {
  const { points } = chart;
  return [[POLE_INSET, points[0][1]], ...points, [width - POLE_INSET, points.at(-1)[1]]];
}

// The lowest point of the bulb string between x1 and x2, with space for the bulbs.
function stringBottom(ctx, x1, x2) {
  if (!ctx.rated) return CHART.top + 40;
  const tied = bulbString(ctx);
  let bottom = -Infinity;
  for (let i = 1; i < tied.length; i++) {
    const [[ax, ay], [bx, by]] = [tied[i - 1], tied[i]];
    if (bx < x1 || ax > x2) continue;
    // The wire sags 6 below the lower bulb, and a bulb has a glow of 7.
    bottom = Math.max(bottom, ay, by);
  }
  return bottom + 14;
}

function drawBulbs(ctx) {
  const { chart, data, theme, random, placer, rated } = ctx;
  if (!rated) return '';
  const { points, shown, ratings, highestIndex } = chart;
  // The wire hangs a little between 2 bulbs, and its ends are tied to the poles.
  const tied = bulbString(ctx);
  let wire = `M${px(tied[0][0])} ${px(tied[0][1])}`;
  for (let i = 1; i < tied.length; i++) {
    const [[x1, y1], [x2, y2]] = [tied[i - 1], tied[i]];
    wire += `Q${px((x1 + x2) / 2)} ${px(Math.max(y1, y2) + 6)} ${px(x2)} ${px(y2)}`;
  }
  let bulbs = '';
  shown.forEach((index, i) => {
    const [x, y] = points[i];
    const color = starsOf(ratings[index]).color;
    const top = index === highestIndex;
    const twinkle = random() < 0.35 ? ` class="bulb" style="animation-delay:${px(random() * 4)}s"` : '';
    bulbs += `<circle cx="${px(x)}" cy="${px(y)}" r="${top ? 11 : 7}" fill="${color}" opacity=".25"/><circle${twinkle} cx="${px(x)}" cy="${px(y)}" r="${top ? 5.5 : 3.4}" fill="${top ? '#fff6d8' : color}"/>`;
  });
  // The label of the highest rating.
  const [hx, hy] = points[shown.indexOf(highestIndex)];
  const label = `Highest ${formatNumber(data.highestRating ?? chart.highest)}`;
  const date = formatDate(data.history[highestIndex].date);
  const labelWidth = label.length * 7.8;
  // Places near the bulb, the closest first.
  const near = [[hx - labelWidth / 2, hy - 44], [hx + 12, hy - 36], [hx - labelWidth - 12, hy - 36], [hx + 12, hy + 4], [hx - labelWidth - 12, hy + 4], [hx - labelWidth / 2, hy + 14], [hx - labelWidth / 2, hy + 30], [hx - labelWidth - 30, hy + 20]];
  const further = [16, 32, 48, 64].flatMap((dy) => [40, 80, 120, 180, 240, 320, -labelWidth - 40, -labelWidth - 80].map((dx) => [hx + dx, hy + dy]));
  const spot = placer.place(labelWidth, 32, [...near, ...further]);
  const tag = spot ? text(spot.x, spot.y + 14, 15, theme.text, label, `${BOLD} ${halo(theme.ink)}`) + text(spot.x, spot.y + 31, 13, theme.soft, date, halo(theme.ink)) : '';
  // The newest contest gets a ring.
  const [nx, ny] = points.at(-1);
  const now = `<circle cx="${px(nx)}" cy="${px(ny)}" r="9" fill="none" stroke="#ffffff" stroke-width="2"/>`;
  return `<path d="${wire}" fill="none" stroke="#6d79bd" stroke-width="1.4"/>${bulbs}${now}${tag}`;
}

function drawPoles({ width }) {
  return [POLE_INSET, width - POLE_INSET].map((x) => rect(x - 3, POLE_TOP, 6, STREET_Y - POLE_TOP, '#3b2b35') + rect(x - 3, POLE_TOP, 2, STREET_Y - POLE_TOP, '#5a4350') +
    rect(x - 6, POLE_TOP - 4, 12, 5, '#2a1f28', 'rx="1.5"') + `<circle cx="${px(x)}" cy="${POLE_TOP - 9}" r="12" fill="#ffcf70" opacity=".35" filter="url(#blur)"/><circle cx="${px(x)}" cy="${POLE_TOP - 9}" r="4.5" fill="#ffe7b0"/>`).join('');
}

// 7 lanterns on a rope. One is lit for each star.
const LANTERNS = 7;

// The rope hangs from the top of one pole to the top of the other pole.
function rope({ width }) {
  const [left, right] = [POLE_INSET, width - POLE_INSET];
  const start = left + 32;
  const gap = (right - 32 - start) / (LANTERNS - 1);
  return { start, gap, left, right, y: (x) => POLE_TOP + 4 + Math.sin(((x - left) / (right - left)) * Math.PI) * 24 };
}

function lanternSpots(ctx) {
  const { start, gap, y } = rope(ctx);
  return Array.from({ length: LANTERNS }, (_, i) => ({ x: start + i * gap, y: y(start + i * gap) }));
}

function drawLanterns(ctx) {
  const { data } = ctx;
  const { left, right, y: ropeY } = rope(ctx);
  let lanterns = '';
  for (const [i, { x, y }] of lanternSpots(ctx).entries()) {
    const lit = i < data.stars;
    const color = lit ? STARS[i].color : UNLIT;
    const glow = lit ? `<circle cx="${px(x)}" cy="${px(y + 26)}" r="24" fill="${color}" opacity=".45" filter="url(#blur)"/>` : '';
    lanterns += `<g class="lantern" style="transform-origin:${px(x)}px ${px(y)}px;animation-delay:${px(-i * 0.5)}s">${glow}` +
      `<path d="M${px(x)} ${px(y)}v8" stroke="#8d97c4"/>${rect(x - 7, y + 7, 14, 4, '#0a0d20')}` +
      `<ellipse cx="${px(x)}" cy="${px(y + 26)}" rx="14.5" ry="16" fill="${color}"/>` +
      `<path d="M${px(x - 13)} ${px(y + 20)}h26M${px(x - 14)} ${px(y + 26)}h28M${px(x - 13)} ${px(y + 32)}h26" stroke="#0a0d20" stroke-opacity=".3"/>` +
      `${rect(x - 7, y + 41, 14, 4, '#0a0d20')}${text(x, y + 32, 16, lit ? '#fff8e0' : '#4b5696', '★', MIDDLE)}</g>`;
  }
  const line = [];
  for (let x = left; x < right; x += 8) line.push(`${px(x)} ${px(ropeY(x))}`);
  line.push(`${px(right)} ${px(ropeY(right))}`);
  return `<path d="M${line.join('L')}" fill="none" stroke="#8d97c4" stroke-width="1.5"/>${lanterns}`;
}

// Fireworks in mixed colours, on every card. A higher star level adds more fireworks.
const FIREWORK_COLORS = ['#ff5c72', '#ffc531', '#4cc26a', '#5fb8ff', '#c58bff', '#ff8f2e', '#7cf2d0', '#ff7ad9', '#fff3c4'];
const SKY_BOTTOM = 136;

function drawFireworks({ data, width, full, placer }) {
  // Each star level has its own layout of fireworks.
  const random = seededRandom(23 + data.stars * 7);
  const count = (full ? 9 : 6) + data.stars;
  let fireworks = '';
  for (let tries = 0, placed = 0; placed < count && tries < 400; tries++) {
    // The size gets smaller when the sky is full.
    const size = 11 + random() * Math.max(4, 17 - tries / 25);
    const x = size + random() * (width - 2 * size);
    const y = 20 + size + random() * (SKY_BOTTOM - 20 - 2 * size);
    const box = { x: x - size * 0.75, y: y - size * 0.75, width: size * 1.5, height: size * 1.5 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    const colors = [FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)], FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)]];
    fireworks += firework(x, y, size, colors, placed % 3, px((placed * 0.61) % 4.2));
    placed++;
  }
  return fireworks;
}

// 3 shapes: rays, rings of sparks, and rays with a spark at each end.
function firework(x, y, size, [main, second], shape, delay) {
  const at = (count, radius) => Array.from({ length: count }, (_, k) => {
    const angle = (k / count) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const sparks = (count, radius, r, fill) => at(count, radius).map(([dx, dy]) => `<circle cx="${px(dx)}" cy="${px(dy)}" r="${r}" fill="${fill}"/>`).join('');
  const rays = (count, length) => `<path d="${at(count, length).map(([dx, dy]) => `M${px(dx * 0.32)} ${px(dy * 0.32)}L${px(dx)} ${px(dy)}`).join('')}" stroke="${main}" stroke-width="2" stroke-linecap="round"/>`;
  const shapes = [
    () => rays(12, size),
    () => sparks(14, size, 1.9, main) + sparks(8, size * 0.55, 1.6, second),
    () => rays(10, size * 0.8) + sparks(10, size, 2.1, second),
  ];
  return `<g transform="translate(${px(x)} ${px(y)})"><g class="firework" style="animation-delay:${delay}s" opacity=".9">${shapes[shape]()}<circle r="2.4" fill="#fff6d8"/></g></g>`;
}

function drawStarsInSky({ width, random }) {
  let stars = '';
  for (let i = 0; i < width / 9; i++) {
    const look = i % 3 === 0 ? `style="animation:twinkle ${px(2 + random() * 4)}s ${px(random() * 4)}s infinite"` : `opacity="${px(0.3 + random() * 0.7)}"`;
    stars += `<circle cx="${px(random() * width)}" cy="${px(random() * 200)}" r="${px(0.5 + random())}" fill="#eef1ff" ${look}/>`;
  }
  return stars;
}

// Food stalls of different sizes. A stall is always lower than the bulb string above it,
// and it keeps clear of the labels.
const AWNINGS = ['#d0505a', '#3f78c4', '#d0962f', '#3a9a6a', '#9a5ac4'];
const MIN_STALL = 14;

function drawStalls(ctx) {
  const { width, theme, placer } = ctx;
  // Each user gets their own street.
  const random = seededRandom(5 + ctx.data.history.length * 3 + ctx.data.stars);
  let scene = `<path d="M0 ${PANEL_Y}V${STREET_Y - 4}H${width}V${PANEL_Y}z" fill="${theme.ground}"/>`;
  for (let x = POLE_INSET + 8; x < width - POLE_INSET - 30;) {
    const stallWidth = Math.min(30 + random() * 36, width - POLE_INSET - 8 - x);
    const wanted = 18 + random() * 38;
    const style = Math.floor(random() * 3);
    const awning = AWNINGS[Math.floor(random() * AWNINGS.length)];
    let top = Math.max(STREET_Y - wanted, stringBottom(ctx, x - 4, x + stallWidth + 4));
    while (top < STREET_Y - MIN_STALL && !placer.isFree({ x: x - 4, y: top - 6, width: stallWidth + 8, height: STREET_Y - top + 6 })) top += 4;
    if (STREET_Y - top >= MIN_STALL) scene += stall(x, top, stallWidth, style, awning);
    x += stallWidth + 5 + random() * 12;
  }
  return scene;
}

// 3 kinds of stall: a striped awning, a tiled roof, and a small cart with a curtain.
function stall(x, top, width, style, awning) {
  const height = STREET_Y - top;
  const middle = x + width / 2;
  const light = `<ellipse cx="${px(middle)}" cy="${STREET_Y + 2}" rx="${px(width * 0.62)}" ry="10" fill="#ffb45c" opacity=".26" filter="url(#blur)"/>`;
  const body = rect(x, top + 6, width, height - 6, '#2a1c2e');
  const window = height > 30 ? rect(x + 4, top + 12, width - 8, Math.max(6, height - 22), '#f5b45a', 'opacity=".85"') : rect(x + 4, top + 9, width - 8, height - 12, '#f5b45a', 'opacity=".85"');
  if (style === 0) {
    const stripes = Math.max(3, Math.round(width / 11));
    const stripe = (width + 8) / stripes;
    let cloth = '';
    for (let k = 0; k < stripes; k++) {
      cloth += `<path d="M${px(x - 4 + k * stripe)} ${px(top)}h${px(stripe)}v9a${px(stripe / 2)} 4 0 0 1 ${px(-stripe)} 0z" fill="${k % 2 ? '#f4efe4' : awning}"/>`;
    }
    return light + body + window + cloth;
  }
  if (style === 1) {
    const roof = `<path d="M${px(x - 6)} ${px(top + 8)}L${px(middle)} ${px(top - 6)}L${px(x + width + 6)} ${px(top + 8)}z" fill="${awning}"/><path d="M${px(x - 6)} ${px(top + 8)}H${px(x + width + 6)}" stroke="#1a1220" stroke-width="2"/>`;
    const panels = Math.max(2, Math.round(width / 16));
    const panelWidth = (width - 10) / panels;
    const curtain = Array.from({ length: panels }, (_, k) => rect(x + 5 + k * panelWidth + 1, top + 10, panelWidth - 2, Math.min(10, height * 0.3), '#f4efe4', 'opacity=".9"')).join('');
    return light + body + window + curtain + roof;
  }
  // A cart on 2 wheels.
  const wheels = [x + 6, x + width - 6].map((wx) => `<circle cx="${px(wx)}" cy="${STREET_Y - 4}" r="3.5" fill="#1a1220" stroke="#6a5060" stroke-width="1.5"/>`).join('');
  return light + body + window + rect(x - 3, top + 2, width + 6, 6, awning, 'rx="2"') + wheels;
}

// A crowd of small people that walk slowly in front of the stalls.
const CLOTHES = ['#d0505a', '#3f78c4', '#e0b040', '#4a9a7a', '#9a6ad0', '#e07a40', '#c8cde0', '#2f3f6a', '#b0485a'];
const SKIN = ['#f1c9a5', '#d9a77c', '#b47a52', '#8a5a3a'];

function drawCrowd({ data, width, full }) {
  const random = seededRandom(13 + data.history.length);
  const count = full ? 30 : 17;
  const people = Array.from({ length: count }, () => {
    const back = random() < 0.45;
    const child = random() < 0.15;
    return { x: 8 + random() * (width - 16), y: back ? STREET_Y + 8 : STREET_Y + 13, scale: (back ? 1 : 1.2) * (child ? 0.68 : 0.95 + random() * 0.2), back, random: [random(), random(), random(), random(), random()] };
  });
  // The people at the back are drawn first.
  people.sort((a, b) => a.y - b.y);
  return people.map(({ x, y, scale, back, random: [r1, r2, r3, r4, r5] }) => {
    const clothes = CLOTHES[Math.floor(r1 * CLOTHES.length)];
    const skin = SKIN[Math.floor(r2 * SKIN.length)];
    const carry = r3 < 0.25 ? '<path d="M3 -10l4 -5" stroke="#3a2a2a" stroke-width="1"/><circle cx="7.5" cy="-16" r="2.4" fill="#ff9a4a"/>' : '';
    const person = `<path d="M-1.6 0v-6M1.6 0v-6" stroke="#1a1626" stroke-width="1.8" stroke-linecap="round"/>` +
      `<rect x="-3.2" y="-14" width="6.4" height="9" rx="2.4" fill="${clothes}"/><circle cy="-16.8" r="2.7" fill="${skin}"/>${carry}`;
    const shade = back ? ' opacity=".8"' : '';
    return `<g transform="translate(${px(x)} ${y}) scale(${px(scale)})"${shade}><g class="walker" style="animation-duration:${px(6 + r4 * 6)}s;animation-delay:${px(-r5 * 12)}s">${person}</g></g>`;
  }).join('');
}

function drawFacts({ data, theme, width, height, full }) {
  const history = data.history;
  const best = history.length > 0 ? history.reduce((a, c) => (c.place < a.place ? c : a)) : null;
  const highestIndex = history.length > 0 ? history.findIndex((c) => c.rating === Math.max(...history.map((h) => h.rating))) : -1;
  const none = '–';
  const items = [
    ['Global rank', data.globalRank ? `#${formatNumber(data.globalRank)}` : none, data.countryRank ? `country #${formatNumber(data.countryRank)}` : 'after the first contest'],
    ['Highest rating', data.highestRating ? formatNumber(data.highestRating) : none, highestIndex >= 0 ? formatDate(history[highestIndex].date) : 'after the first contest'],
    ['Problems solved', formatNumber(data.problemsSolved), `in ${formatNumber(data.contests)} contest${data.contests === 1 ? '' : 's'}`],
    ['Best finish', best ? `#${formatNumber(best.place)}` : none, best ? formatDate(best.date, { withDay: true }) : 'after the first contest'],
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

function drawDefs({ width, height }) {
  const sky = SKY.map((c, i) => `<stop offset="${[0, 0.4, 0.75][i]}" stop-color="${c}"/>`).join('');
  return `<clipPath id="card"><rect width="${width}" height="${height}" rx="12"/></clipPath><linearGradient id="sky" x2="0" y2="1">${sky}</linearGradient>` +
    '<filter id="blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>';
}

const ANIMATIONS = {
  lantern: '@keyframes sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}.lantern{animation:sway 2.6s ease-in-out infinite alternate}',
  bulb: '@keyframes glow{50%{opacity:.35}}.bulb{animation:glow 3s ease-in-out infinite}',
  firework: '@keyframes burst{0%{transform:scale(.2);opacity:0}15%{opacity:1}60%,100%{transform:scale(1);opacity:0}}.firework{animation:burst 4.2s ease-out infinite}',
  walker: '@keyframes stroll{0%{transform:translate(-18px,0)}25%{transform:translate(-9px,-1px)}50%{transform:translate(0,0)}75%{transform:translate(9px,-1px)}100%{transform:translate(18px,0)}}.walker{animation:stroll 8s ease-in-out infinite alternate}',
};

function styles(body) {
  const used = Object.entries(ANIMATIONS).filter(([name]) => body.includes(`class="${name}"`)).map(([, css]) => css);
  return `@keyframes twinkle{50%{opacity:.15}}${used.join('')}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
}
