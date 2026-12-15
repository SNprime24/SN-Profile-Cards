// The rating chart: the star bands, the next star, and the rating history as a string of bulbs.

import { BOLD, END, formatDate, formatNumber, halo, px, rect, text } from '../../svg.js';
import { badgeWidth, drawBadge } from '../utils/badge.js';
import { ALWAYS_HIGH, ALWAYS_LOW, CHART, POLE_INSET } from './layout.js';
import { STARS, starsOf } from './stars.js';

// The rating history as points. A long history keeps the first, the last and the highest contest.
// A user with no contests gets the scale with no points.
export function buildChart(history, width, full) {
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
export function bands(chart) {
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

export function drawBands({ chart, theme, width }) {
  return bands(chart).map(({ star, y1, y2, size, labelY }) => rect(0, y1, width, y2 - y1, star.color, `opacity="${star.stars % 2 ? 0.07 : 0.12}"`) +
    text(width - 14, labelY, size, star.color, `${star.stars} ★`, `${END} font-weight="700" ${halo(theme.ink)}`)).join('');
}

// A dashed line at the next star, with the points that are missing.
export function drawGoal({ chart, data, theme, width, full, placer }) {
  if (!chart.next) return '';
  const { next } = chart;
  const y = chart.y(next.from);
  const rating = data.rating ?? chart.ratings.at(-1);
  const label = full ? `${formatNumber(next.from - rating)} points to ${next.stars} ★` : `+${formatNumber(next.from - rating)} to ${next.stars} ★`;
  const labelWidth = badgeWidth(label, 14);
  const [nowX] = chart.points.at(-1);
  const columns = [nowX - 14 - labelWidth, width / 2 - labelWidth / 2, width * 0.3, 40];
  const spot = placer.place(labelWidth, 24, [...columns.map((x) => [x, y - 29]), ...columns.map((x) => [x, y + 6])]);
  return `<path d="M0 ${px(y)}H${width}" stroke="${next.color}" stroke-width="1.6" stroke-dasharray="7 6"/>` + (spot ? drawBadge(spot.x, spot.y, 14, next, label, theme) : '');
}

// The bulb string, from the left pole through each contest to the right pole.
function bulbString({ chart, width }) {
  const { points } = chart;
  return [[POLE_INSET, points[0][1]], ...points, [width - POLE_INSET, points.at(-1)[1]]];
}

// The lowest point of the bulb string between x1 and x2, with space for the bulbs.
export function stringBottom(ctx, x1, x2) {
  if (!ctx.rated) return CHART.top + 40;
  const tied = bulbString(ctx);
  let bottom = -Infinity;
  for (let i = 1; i < tied.length; i++) {
    const [[ax, ay], [bx, by]] = [tied[i - 1], tied[i]];
    if (bx < x1 || ax > x2) continue;
    bottom = Math.max(bottom, ay, by);
  }
  // The wire sags 6 below the lower bulb, and a bulb has a glow of 7.
  return bottom + 14;
}

export function drawBulbs(ctx) {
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
  // The newest contest gets a ring.
  const [nx, ny] = points.at(-1);
  const now = `<circle cx="${px(nx)}" cy="${px(ny)}" r="9" fill="none" stroke="#ffffff" stroke-width="2"/>`;
  return `<path d="${wire}" fill="none" stroke="#6d79bd" stroke-width="1.4"/>${bulbs}${now}${drawHighest(ctx)}`;
}

// The label of the highest rating, at a free place near its bulb.
function drawHighest({ chart, data, theme, placer }) {
  const { points, shown, highestIndex } = chart;
  const [hx, hy] = points[shown.indexOf(highestIndex)];
  const label = `Highest ${formatNumber(data.highestRating ?? chart.highest)}`;
  const date = formatDate(data.history[highestIndex].date);
  const labelWidth = label.length * 7.8;
  // Places near the bulb, the closest first.
  const near = [[hx - labelWidth / 2, hy - 44], [hx + 12, hy - 36], [hx - labelWidth - 12, hy - 36], [hx + 12, hy + 4], [hx - labelWidth - 12, hy + 4], [hx - labelWidth / 2, hy + 14], [hx - labelWidth / 2, hy + 30], [hx - labelWidth - 30, hy + 20]];
  const further = [16, 32, 48, 64].flatMap((dy) => [40, 80, 120, 180, 240, 320, -labelWidth - 40, -labelWidth - 80].map((dx) => [hx + dx, hy + dy]));
  const spot = placer.place(labelWidth, 32, [...near, ...further]);
  return spot ? text(spot.x, spot.y + 14, 15, theme.text, label, `${BOLD} ${halo(theme.ink)}`) + text(spot.x, spot.y + 31, 13, theme.soft, date, halo(theme.ink)) : '';
}
