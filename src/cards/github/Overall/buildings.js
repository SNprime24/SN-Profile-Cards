// The buildings of the city card. Each building is one day, week, month or year of contributions.

import { formatDate, formatNumber, halo, MIDDLE, px, rect, text } from '../../../svg.js';
import { GROUND_Y, TALLEST } from './layout.js';
import { groupsOf, UNITS } from './views.js';

const WINDOWS = ['#242b58', '#e39a4e', '#ffcf70', '#fff1b8'];

export function drawCity(ctx, view) {
  const { data, width, random, theme } = ctx;
  const groups = groupsOf(view, data.contributions);
  const busiest = Math.max(1, ...groups.map((group) => group.sum));
  const counts = groups.flatMap((group) => group.cells).filter(Boolean).sort((a, b) => a - b);
  const quartile = (share) => counts[Math.floor(share * (counts.length - 1))] ?? 1;
  const [low, high] = [quartile(0.33), quartile(0.75)];
  const window = (count) => WINDOWS[count === 0 ? 0 : count <= low ? 1 : count <= high ? 2 : 3];
  // The few year buildings are not wider than a tower, and they stand in the middle.
  const step = Math.min((width - 32) / Math.max(1, groups.length), view === 'years' ? 64 : Infinity);
  const left = 16 + (width - 32 - step * groups.length) / 2;
  let buildings = '';
  let tallest = null;
  groups.forEach((group, i) => {
    const height = 30 + Math.sqrt(group.sum / busiest) * (TALLEST - 30);
    const x = left + i * step;
    const top = GROUND_Y - height;
    const buildingWidth = step - 1.4;
    buildings += rect(x, top, buildingWidth, height, i % 2 ? '#141832' : '#191e40') + rect(x, top, buildingWidth, 1.4, '#4a5aa8');
    buildings += drawWindows(view, { x, top, width: buildingWidth, height, step }, group, { window, random, share: group.sum / busiest });
    if (group.sum > 0 && (!tallest || group.sum > tallest.sum)) tallest = { sum: group.sum, x: x + buildingWidth / 2, top };
  });
  return { buildings: `<g class="rise">${buildings}</g>`, labels: streetLabels(view, groups, { left, step, theme }), flag: drawBestWeek(ctx, tallest, UNITS[view]) };
}

const blinkOf = (random, count) => (count > 0 && random() < 0.08 ? ` style="animation:twinkle ${px(3 + random() * 5)}s ${px(random() * 5)}s infinite"` : '');

// Weeks: one window for each day. Months: a grid with one window for each day.
// Days and years: a grid of windows, and a busier day or year has more lit windows.
function drawWindows(view, { x, top, width, height, step }, group, { window, random, share }) {
  if (view === 'weeks') {
    const floor = (height - 6) / 7;
    return group.cells.map((count, k) => rect(x + width * 0.2, top + 4 + k * floor, width * 0.6, Math.min(floor - 1.6, 9), window(count), blinkOf(random, count))).join('');
  }
  const columns = view === 'days' ? (step >= 20 ? 3 : 2) : view === 'months' && step >= 40 ? 7 : 4;
  const cells = view === 'months'
    ? group.cells.map(window)
    : Array.from({ length: columns * Math.max(1, Math.floor((height - 8) / 10)) }, () => (group.sum > 0 && random() < 0.15 + share * 0.7 ? WINDOWS[1 + Math.floor(random() * 3)] : WINDOWS[0]));
  const rows = Math.ceil(cells.length / columns);
  const [cellWidth, floor] = [(width * 0.84) / columns, (height - 6) / rows];
  return cells.map((color, k) => {
    const [column, row] = [k % columns, Math.floor(k / columns)];
    const lit = color === WINDOWS[0] ? 0 : 1;
    return rect(x + width * 0.08 + column * cellWidth + cellWidth * 0.15, top + 4 + row * floor, cellWidth * 0.7, Math.max(0.8, Math.min(floor - 1.6, 7)), color, blinkOf(random, lit));
  }).join('');
}

// The names under the street: the dates, the months, or the years.
function streetLabels(view, groups, { left, step, theme }) {
  const label = (x, value, anchor = '') => text(x, GROUND_Y + 22, 12, theme.soft, value, anchor);
  if (view === 'years') return groups.map((group, i) => label(left + (i + 0.5) * step, group.label, MIDDLE)).join('');
  // A month with only a few days in the last year has no name, so that the names do not touch.
  // The oldest month has no name when the newest month shows the same name, so that each name shows once.
  if (view === 'months') {
    const name = (group) => formatDate(group.date).slice(0, 3);
    const short = (group) => group.cells.length < 10;
    const unnamed = (group, i) => short(group) || (i === 0 && groups.length > 1 && !short(groups.at(-1)) && name(group) === name(groups.at(-1)));
    return groups.map((group, i) => (unnamed(group, i) ? '' : label(left + (i + 0.5) * step, name(group), MIDDLE))).join('');
  }
  // Days: each 5th date, counted back from today. A date has the month name when the month is new.
  if (view === 'days') {
    let month = '';
    return groups.map((group, i) => {
      if ((groups.length - 1 - i) % 5 !== 0) return '';
      const name = formatDate(group.date).slice(0, 3);
      const day = Number(group.date.slice(8));
      const value = name === month ? String(day) : `${day} ${name}`;
      month = name;
      return label(left + (i + 0.5) * step, value, MIDDLE);
    }).join('');
  }
  let labels = '';
  let last = '';
  const end = groups.length - 2;
  groups.forEach((group, i) => {
    const month = formatDate(group.date).slice(0, 3);
    if (month !== last && i > 0 && i < end) labels += label(left + i * step, month);
    last = month;
  });
  return labels;
}

// A flag on the busiest day, week, month or year.
function drawBestWeek({ theme, placer }, tallest, unit) {
  if (!tallest) return '';
  const { x, top, sum } = tallest;
  const label = `Best ${unit}: ${formatNumber(sum)}`;
  const labelWidth = label.length * 7.4;
  placer.reserve({ x: x - 2, y: top - 24, width: 18, height: 24 });
  const spot = placer.place(labelWidth, 18, [[x + 18, top - 28], [x - labelWidth - 6, top - 28], [x - labelWidth / 2, top - 46]]);
  const flag = `<path d="M${px(x)} ${px(top)}v-22" stroke="#fff" stroke-width="1.6"/><path class="flag" style="transform-origin:${px(x)}px ${px(top)}px" d="M${px(x)} ${px(top - 22)}l14 5 -14 5z" fill="${theme.accent}"/>`;
  return flag + (spot ? text(spot.x, spot.y + 14, 14, '#ffb3c0', label, `font-weight="700" ${halo(theme.ink)}`) : '');
}
