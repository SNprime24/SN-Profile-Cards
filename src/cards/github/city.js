// The GitHub city card: an Indian city at night. One building for each week of the last year: a busier week
// is a taller building, and each day with contributions is a lit window. The moon shows the current streak.
// The Taj Mahal and India Gate stand behind the city, kites fly in the sky, and an Indian Railways train passes.

import { BOLD, formatDate, formatNumber, halo, MIDDLE, px, rect, seededRandom, text } from '../../svg.js';
import { blurFilter, renderCard, verticalGradient } from '../utils/card.js';
import { drawFacts } from '../utils/facts.js';
import { drawRating, drawTitle } from '../utils/header.js';
import { cardHeight, HALF_WIDTH, isFullWidth, PANEL_Y } from '../utils/layout.js';
import { createPlacer } from '../utils/placer.js';
import { drawStars, FIREWORK_COLORS, firework, meteor, meteorEnd, SKY_ANIMATIONS } from '../utils/sky.js';

const GROUND_Y = 404;
// The monuments are taller than the tallest building, so that they always show.
const TALLEST = 168;
const SKY = ['#0a0d20', '#1d2452', '#46407f'];
const WINDOWS = ['#242b58', '#e39a4e', '#ffcf70', '#fff1b8'];

const ANIMATIONS = {
  train: '@keyframes ride{from{transform:translateX(-300px)}to{transform:translateX(980px)}}.train{animation:ride 16s linear infinite}',
  flag: '@keyframes wave{50%{transform:scaleX(.68)}}.flag{animation:wave 1.4s ease-in-out infinite}',
  rise: '@keyframes rise{from{transform:translateY(220px)}}.rise{animation:rise 1.6s cubic-bezier(.2,.8,.2,1)}',
  meteor: SKY_ANIMATIONS.meteor,
  firework: SKY_ANIMATIONS.firework,
  kite: '@keyframes kite{from{transform:rotate(-7deg) translateY(-2px)}to{transform:rotate(7deg) translateY(3px)}}.kite{animation:kite 3.2s ease-in-out infinite alternate}',
};

export function renderGithubCity(entry, theme, { width = HALF_WIDTH } = {}) {
  const { data } = entry;
  const full = isFullWidth(width);
  const height = cardHeight(full);
  const ctx = { data, theme, width, height, full, random: seededRandom(21), placer: createPlacer(width), weeks: weeksOf(data.contributions.calendar) };
  const total = data.contributions.total;

  ctx.placer.reserve({ x: 14, y: 10, width: 260, height: 112 });
  const header = drawTitle(ctx, 'GitHub', entry.username) + drawRating(theme, total) + text(24, 111, 15, theme.soft, 'contributions in the last year');
  const moon = drawMoon(ctx);
  const city = drawCity(ctx);
  // The shooting stars only pass by, so they do not keep their place from the kites and the fireworks.
  const meteors = drawMeteors(ctx);
  const kites = drawKites(ctx);
  const fireworks = drawFireworks(ctx);
  const body = [
    rect(0, 0, width, height, 'url(#sky)'), drawStars(ctx), `<ellipse cx="${px(width * 0.62)}" cy="${GROUND_Y}" rx="${px(width * 0.55)}" ry="60" fill="#ff9933" opacity=".3" filter="url(#blur)"/>`,
    meteors, fireworks, moon, kites, drawLandmarks(ctx), drawFarCity(ctx), drawBackRow(ctx), city.buildings, drawStreet(ctx), city.flag, header, drawFacts(ctx, factItems(data)),
  ].join('');

  const label = `GitHub: ${formatNumber(total)} contributions in the last year, current streak ${data.contributions.currentStreak.length} days`;
  const defs = verticalGradient('sky', SKY, [0, 0.55, 0.85]) + verticalGradient('marble', ['#dfe2f6', '#8e94c6'], [0, 1]) +
    blurFilter(16, { x: '-100%', y: '-100%', width: '300%', height: '300%' });
  return renderCard({ width, height, label, defs, body, animations: ANIMATIONS });
}

// The calendar starts on a Sunday, so each group of 7 days is one week.
function weeksOf(calendar) {
  const weeks = [];
  for (let i = 0; i < calendar.length; i += 7) weeks.push(calendar.slice(i, i + 7));
  return weeks;
}

function drawCity(ctx) {
  const { weeks, width, random } = ctx;
  const sums = weeks.map((week) => week.reduce((sum, day) => sum + day.count, 0));
  const busiest = Math.max(1, ...sums);
  const counts = weeks.flat().map((day) => day.count).filter(Boolean).sort((a, b) => a - b);
  const quartile = (share) => counts[Math.floor(share * (counts.length - 1))] ?? 1;
  const [low, high] = [quartile(0.33), quartile(0.75)];
  const window = (count) => WINDOWS[count === 0 ? 0 : count <= low ? 1 : count <= high ? 2 : 3];
  const step = (width - 32) / Math.max(1, weeks.length);
  let buildings = '';
  let tallest = null;
  weeks.forEach((week, i) => {
    const height = 30 + Math.sqrt(sums[i] / busiest) * (TALLEST - 30);
    const x = 16 + i * step;
    const top = GROUND_Y - height;
    const buildingWidth = step - 1.4;
    buildings += rect(x, top, buildingWidth, height, i % 2 ? '#141832' : '#191e40') + rect(x, top, buildingWidth, 1.4, '#4a5aa8');
    const floor = (height - 6) / 7;
    week.forEach((day, k) => {
      const blink = day.count > 0 && random() < 0.08 ? ` style="animation:twinkle ${px(3 + random() * 5)}s ${px(random() * 5)}s infinite"` : '';
      buildings += rect(x + buildingWidth * 0.2, top + 4 + k * floor, buildingWidth * 0.6, Math.min(floor - 1.6, 9), window(day.count), blink);
    });
    if (sums[i] > 0 && (!tallest || sums[i] > tallest.sum)) tallest = { sum: sums[i], x: x + buildingWidth / 2, top };
  });
  return { buildings: `<g class="rise">${buildings}</g>`, flag: drawBestWeek(ctx, tallest) };
}

// A flag on the busiest week.
function drawBestWeek({ theme, placer }, tallest) {
  if (!tallest) return '';
  const { x, top, sum } = tallest;
  const label = `Best week: ${formatNumber(sum)}`;
  const labelWidth = label.length * 7.4;
  placer.reserve({ x: x - 2, y: top - 24, width: 18, height: 24 });
  const spot = placer.place(labelWidth, 18, [[x + 18, top - 28], [x - labelWidth - 6, top - 28], [x - labelWidth / 2, top - 46]]);
  const flag = `<path d="M${px(x)} ${px(top)}v-22" stroke="#fff" stroke-width="1.6"/><path class="flag" style="transform-origin:${px(x)}px ${px(top)}px" d="M${px(x)} ${px(top - 22)}l14 5 -14 5z" fill="${theme.accent}"/>`;
  return flag + (spot ? text(spot.x, spot.y + 14, 14, '#ffb3c0', label, `font-weight="700" ${halo(theme.ink)}`) : '');
}

// The moon shows the current streak.
function drawMoon({ data, width, full, placer }) {
  const [x, y, r] = [width - (full ? 120 : 76), full ? 96 : 92, full ? 40 : 34];
  placer.reserve({ x: x - r, y: y - r, width: r * 2, height: r * 2 });
  const streak = data.contributions.currentStreak.length;
  return `<circle cx="${px(x)}" cy="${y}" r="${r + 16}" fill="#f3dfa0" opacity=".3" filter="url(#blur)"/><circle cx="${px(x)}" cy="${y}" r="${r}" fill="#fbf0c8"/>` +
    `<circle cx="${px(x - r * 0.45)}" cy="${px(y - r * 0.4)}" r="${px(r * 0.15)}" fill="#e6cf8c" opacity=".6"/><circle cx="${px(x + r * 0.5)}" cy="${px(y + r * 0.55)}" r="${px(r * 0.18)}" fill="#e6cf8c" opacity=".6"/>` +
    text(x, y + 6, full ? 32 : 28, '#2a2140', formatNumber(streak), `${MIDDLE} ${BOLD}`) + text(x, y + (full ? 24 : 21), 12, '#4a3a5c', 'day streak', `${MIDDLE} font-weight="600"`);
}

// The Taj Mahal in the middle and India Gate on the left, lit by the moon.
function drawLandmarks({ width, full }) {
  return indiaGate(width * (full ? 0.2 : 0.14), GROUND_Y, full ? 1.3 : 0.95) + tajMahal(width * (full ? 0.52 : 0.56), GROUND_Y, full ? 1.35 : 1.1);
}

function tajMahal(cx, base, scale) {
  const at = (dx, dy) => `${px(cx + dx * scale)} ${px(base - dy * scale)}`;
  const box = (x, y, w, h, fill) => rect(cx + x * scale, base - (y + h) * scale, w * scale, h * scale, fill);
  const dome = (x, y, w, h) => `<path d="M${at(x - w / 2, y)}C${at(x - w * 0.62, y + h * 0.55)} ${at(x - w * 0.2, y + h * 0.72)} ${at(x, y + h)}C${at(x + w * 0.2, y + h * 0.72)} ${at(x + w * 0.62, y + h * 0.55)} ${at(x + w / 2, y)}z" fill="url(#marble)"/>`;
  const arch = (x, y, w, h) => `<path d="M${at(x - w / 2, y)}V${px(base - (y + h * 0.65) * scale)}Q${at(x, y + h)} ${at(x + w / 2, y + h * 0.65)}V${px(base - y * scale)}z" fill="#3a3f72"/>`;
  const minaret = (x) => box(x - 3.5, 14, 7, 96, '#b9bde0') + [40, 70, 96].map((y) => box(x - 5, y, 10, 2.5, '#8e94c6')).join('') + dome(x, 110, 12, 10);
  return `<g opacity=".42">${minaret(-104)}${minaret(104)}${box(-114, 0, 228, 14, '#9da2cf')}${box(-62, 14, 124, 58, 'url(#marble)')}` +
    `${arch(0, 14, 30, 46)}${arch(-40, 18, 14, 22)}${arch(40, 18, 14, 22)}${arch(-40, 44, 14, 20)}${arch(40, 44, 14, 20)}` +
    `${box(-24, 72, 48, 16, '#c3c7e8')}${dome(0, 88, 62, 64)}<path d="M${at(0, 152)}V${px(base - 166 * scale)}" stroke="#e8c76a" stroke-width="${px(2 * scale)}"/>` +
    `${box(-50, 72, 12, 10, '#b9bde0')}${dome(-44, 82, 18, 14)}${box(38, 72, 12, 10, '#b9bde0')}${dome(44, 82, 18, 14)}</g>`;
}

function indiaGate(cx, base, scale) {
  const box = (x, y, w, h, fill) => rect(cx + x * scale, base - (y + h) * scale, w * scale, h * scale, fill);
  const arch = `<path d="M${px(cx - 15 * scale)} ${base}V${px(base - 56 * scale)}Q${px(cx)} ${px(base - 78 * scale)} ${px(cx + 15 * scale)} ${px(base - 56 * scale)}V${base}z" fill="#2a3265"/>`;
  const flame = `<ellipse cx="${px(cx)}" cy="${px(base - 6 * scale)}" rx="${px(4 * scale)}" ry="${px(6 * scale)}" fill="#ffb84d"/>`;
  return `<g opacity=".38">${box(-34, 0, 68, 92, '#a9aed6')}${arch}${box(-38, 92, 76, 9, '#c3c7e8')}${box(-27, 101, 54, 11, '#b2b7dc')}` +
    `${box(-18, 112, 36, 6, '#c3c7e8')}<path d="M${px(cx - 12 * scale)} ${px(base - 118 * scale)}q${px(12 * scale)} ${px(-12 * scale)} ${px(24 * scale)} 0z" fill="#b2b7dc"/>${flame}</g>`;
}

// Shooting stars in the open sky, clear of the title and the moon. Each one moves in a different direction.
const METEOR_DIRECTIONS = [{ angle: 0, flip: false }, { angle: 8, flip: true }, { angle: 18, flip: false }];

function drawMeteors({ width, full, placer }) {
  const random = seededRandom(43);
  const count = full ? 3 : 2;
  const starts = [];
  for (let tries = 0; starts.length < count && tries < 300; tries++) {
    // On the half-width card the title fills the top, so the shooting stars can start lower.
    const direction = METEOR_DIRECTIONS[starts.length % METEOR_DIRECTIONS.length];
    const [endX, endY] = meteorEnd(direction);
    const [x, y] = [20 + random() * (width - 40), 14 + random() * (full ? 100 : 136)];
    const box = { x: x + Math.min(0, endX) - 4, y: y - 4, width: Math.abs(endX) + 8, height: endY + 8 };
    if (box.x < 8 || box.x + box.width > width - 8 || !placer.isFree(box)) continue;
    // Each shooting star starts away from the others.
    if (starts.some(([otherX, otherY]) => Math.abs(otherX - x) < 90 && Math.abs(otherY - y) < 40)) continue;
    starts.push([x, y, direction]);
  }
  return starts.map(([x, y, direction], i) => meteor(x, y, px(i * 3 + 1.5), direction)).join('');
}

// Fireworks in mixed colours, above the monuments.
const FIREWORKS_BOTTOM = 172;

function drawFireworks({ width, full, placer }) {
  const random = seededRandom(47);
  const count = full ? 7 : 4;
  let fireworks = '';
  for (let tries = 0, placed = 0; placed < count && tries < 400; tries++) {
    const size = 10 + random() * 12;
    const x = size + random() * (width - 2 * size);
    const y = 24 + size + random() * (FIREWORKS_BOTTOM - 24 - 2 * size);
    // The box is a little larger than the firework, so that the sparks do not touch the moon or the text.
    const box = { x: x - size - 4, y: y - size - 4, width: size * 2 + 8, height: size * 2 + 8 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    const colors = [FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)], FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)]];
    fireworks += firework(x, y, size, colors, placed % 3, px((placed * 0.61) % 4.2));
    placed++;
  }
  return fireworks;
}

// Kites with tails, in festival colours. They keep clear of the title and the moon.
const KITE_COLORS = [['#ff9933', '#ffffff'], ['#e0245e', '#ffd166'], ['#2f9e44', '#ffffff'], ['#4263eb', '#ff9933'], ['#ffd43b', '#e03131']];

function drawKites({ width, full, placer }) {
  const random = seededRandom(31);
  const count = full ? 5 : 3;
  let kites = '';
  for (let tries = 0, placed = 0; placed < count && tries < 300; tries++) {
    const size = 11 + random() * 6;
    const [x, y] = [30 + random() * (width - 60), 40 + random() * 150];
    const box = { x: x - size - 6, y: y - size - 6, width: size * 2 + 12, height: size * 2 + 50 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    const [main, second] = KITE_COLORS[placed % KITE_COLORS.length];
    const tail = `M${px(x)} ${px(y + size)}c-6 10 6 18 -2 28c-5 6 2 12 -3 18`;
    kites += `<g class="kite" style="transform-origin:${px(x)}px ${px(y)}px;animation-delay:${px(-placed * 0.9)}s">` +
      `<path d="${tail}" fill="none" stroke="${second}" stroke-width="1.2" opacity=".8"/>` +
      `<path d="M${px(x)} ${px(y - size)}L${px(x + size * 0.8)} ${px(y)}L${px(x)} ${px(y + size)}L${px(x - size * 0.8)} ${px(y)}z" fill="${main}"/>` +
      `<path d="M${px(x)} ${px(y - size)}L${px(x + size * 0.8)} ${px(y)}L${px(x)} ${px(y)}z" fill="${second}" opacity=".85"/>` +
      `<path d="M${px(x)} ${px(y - size)}V${px(y + size)}M${px(x - size * 0.8)} ${px(y)}H${px(x + size * 0.8)}" stroke="#2a2140" stroke-width=".8" opacity=".6"/></g>`;
    placed++;
  }
  return kites;
}

// A row of darker buildings behind the weeks, on the full-width card only. They are not data,
// so they have few windows and only dim ones.
function drawBackRow({ width, full }) {
  if (!full) return '';
  const random = seededRandom(57);
  let row = '';
  for (let x = 8; x < width - 8;) {
    const buildingWidth = 16 + random() * 20;
    const height = 44 + random() * 86;
    const top = GROUND_Y - height;
    row += rect(x, top, buildingWidth, height, '#1e2550') + rect(x, top, buildingWidth, 1.2, '#3a4682');
    for (let y = top + 6; y < GROUND_Y - 8; y += 9) {
      for (let k = 0; k < Math.floor(buildingWidth / 8); k++) {
        const lit = random();
        if (lit < 0.5) continue;
        row += rect(x + 3 + k * 8, y, 4, 4, lit > 0.93 ? '#c9954f' : '#2f3a6e', lit > 0.93 ? 'opacity=".55"' : '');
      }
    }
    x += buildingWidth + 2 + random() * 8;
  }
  return row;
}

function drawFarCity({ width, random }) {
  let far = '';
  for (let x = -6; x < width; x += 26) {
    const h = 30 + random() * 52;
    far += rect(x, GROUND_Y - h, 26.4, h, '#2a3265');
  }
  return far;
}

// The rail with a train, and the month names.
function drawStreet({ weeks, width, theme }) {
  const step = (width - 32) / Math.max(1, weeks.length);
  let months = '';
  let last = '';
  weeks.forEach((week, i) => {
    const month = formatDate(week[0].date).slice(0, 3);
    if (month !== last && i > 0 && i < weeks.length - 2) months += text(16 + i * step, GROUND_Y + 22, 12, theme.soft, month);
    last = month;
  });
  // Indian Railways: blue coaches with a cream band, and a red and white engine in front.
  const coach = (x) => rect(x, 0, 58, 15, '#2c4f9e', 'rx="2"') + rect(x, 9, 58, 2.5, '#f3e6c4') + [5, 18, 31, 44].map((k) => rect(x + k, 3, 9, 5, '#ffcf70')).join('');
  const engine = (x) => `<path d="M${x} 0h50l8 6v9h-58z" fill="#c92a2a"/>` + rect(x, 9, 58, 2.5, '#f3e6c4') + rect(x + 6, 3, 10, 5, '#ffe8a3') + `<circle cx="${x + 56}" cy="11" r="2" fill="#fff3bf"/>`;
  const car = (x, i) => (i === 3 ? engine(x) : coach(x));
  return rect(0, GROUND_Y, width, PANEL_Y - GROUND_Y, theme.ground) + rect(0, GROUND_Y, width, 2, '#5b6bc0') +
    `<g class="train"><g transform="translate(0 ${GROUND_Y - 15})">${[0, 60, 120, 180].map(car).join('')}</g></g>` + months;
}

function factItems({ contributions, totalCommits, totalPullRequests, totalIssues }) {
  const longest = contributions.longestStreak;
  return [
    ['Longest streak', `${formatNumber(longest.length)} day${longest.length === 1 ? '' : 's'}`, longest.start ? `from ${formatDate(longest.start, { withDay: true })}` : 'no streak yet'],
    ['Commits', formatNumber(totalCommits), 'in the last year'],
    ['Pull requests', formatNumber(totalPullRequests), 'in the last year'],
    ['Issues', formatNumber(totalIssues), 'in the last year'],
  ];
}
