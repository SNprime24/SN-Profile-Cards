// The buildings of the city card. Each building is one day, week, month or year of contributions.

import {
  element,
  formatNumber,
  group as svgGroup,
  halo,
  path,
  pick,
  px,
  type Random,
  rect,
  text,
  type View,
} from '../../../shared/index.ts';
import type { Context } from './context.ts';
import { GROUND_Y, TALLEST } from './layout.ts';
import { streetLabels } from './street-labels.ts';
import { type DayGroup, groupsOf, UNITS } from './views.ts';

const DARK_WINDOW = '#242b58';
// The colours of a lit window, from a quiet day to a busy day.
const LIT_WINDOWS = { low: '#e39a4e', middle: '#ffcf70', high: '#fff1b8' };
const WALLS = { even: '#191e40', odd: '#141832', edge: '#4a5aa8' };
const FLAG = { pole: '#fff', text: '#ffb3c0' };
const MARGIN = 16;
const LOWEST = 30;
// The few year buildings are not wider than a tower.
const MAX_YEAR_STEP = 64;
const BUILDING_GAP = 1.4;
const BLINK_SHARE = 0.08;
const DAYS_IN_WEEK = 7;
const FLAG_LETTER_WIDTH = 7.4;

interface Building {
  readonly group: DayGroup;
  readonly x: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  // The width of the building and the gap after it.
  readonly step: number;
  // The contributions as a share of the busiest building.
  readonly share: number;
}
interface City {
  readonly buildings: string;
  readonly labels: string;
  readonly flag: string;
}

export function drawCity(ctx: Context, view: View): City {
  const { data, width, random, theme } = ctx;
  const groups = groupsOf(view, data.contributions);
  const busiest = Math.max(1, ...groups.map(({ sum }) => sum));
  const space = width - 2 * MARGIN;
  const maxStep = view === 'years' ? MAX_YEAR_STEP : Infinity;
  const step = Math.min(space / Math.max(1, groups.length), maxStep);
  // The buildings stand in the middle.
  const left = MARGIN + (space - step * groups.length) / 2;
  const buildings = groups.map((group, i): Building => {
    const share = group.sum / busiest;
    const height = LOWEST + Math.sqrt(share) * (TALLEST - LOWEST);
    const place = { x: left + i * step, top: GROUND_Y - height };
    return { group, ...place, width: step - BUILDING_GAP, height, step, share };
  });

  const colorOf = windowColors(groups);
  const drawn = buildings.map((building, i) => {
    const { x, top, width: wallWidth, height } = building;
    return (
      rect(x, top, wallWidth, height, i % 2 ? WALLS.odd : WALLS.even) +
      rect(x, top, wallWidth, 1.4, WALLS.edge) +
      drawWindows(view, building, colorOf, random)
    );
  });
  return {
    buildings: svgGroup({ class: 'rise' }, drawn.join('')),
    labels: streetLabels(view, groups, { left, step, theme }),
    flag: drawFlag(ctx, buildings, UNITS[view]),
  };
}

type WindowColor = (count: number) => string;

// The colour of a window for a day. The limits come from all days with contributions.
function windowColors(groups: readonly DayGroup[]): WindowColor {
  const counts = groups
    .flatMap(({ cells }) => cells)
    .filter((count) => count > 0)
    .sort((a, b) => a - b);
  const quantile = (share: number) => counts[Math.floor(share * (counts.length - 1))] ?? 1;
  const [low, high] = [quantile(0.33), quantile(0.75)];
  return (count) => {
    if (count === 0) return DARK_WINDOW;
    if (count <= low) return LIT_WINDOWS.low;
    return count <= high ? LIT_WINDOWS.middle : LIT_WINDOWS.high;
  };
}

// Some lit windows blink.
function blinkOf(random: Random, isLit: boolean): string {
  if (!isLit || random() >= BLINK_SHARE) return '';
  return ` style="animation:twinkle ${px(3 + random() * 5)}s ${px(random() * 5)}s infinite"`;
}

// Weeks: one window for each day. Months: a grid with one window for each day.
// Days and years: a grid of windows, and a busier day or year has more lit windows.
function drawWindows(view: View, building: Building, colorOf: WindowColor, random: Random) {
  if (view === 'weeks') return drawWeekWindows(building, colorOf, random);
  const columns = columnsOf(view, building.step);
  const colors =
    view === 'months'
      ? building.group.cells.map(colorOf)
      : randomWindows(building, columns, random);
  return drawWindowGrid(building, colors, columns, random);
}

function drawWeekWindows(
  { group, x, top, width, height }: Building,
  colorOf: WindowColor,
  random: Random,
) {
  const floor = (height - 6) / DAYS_IN_WEEK;
  const windowHeight = Math.min(floor - 1.6, 9);
  return group.cells
    .map((count, k) => {
      const [left, y] = [x + width * 0.2, top + 4 + k * floor];
      const blink = blinkOf(random, count > 0);
      return rect(left, y, width * 0.6, windowHeight, colorOf(count), blink);
    })
    .join('');
}

// The number of windows on one floor.
function columnsOf(view: View, step: number): number {
  if (view === 'days') return step >= 20 ? 3 : 2;
  return view === 'months' && step >= 40 ? 7 : 4;
}

function randomWindows({ group, height, share }: Building, columns: number, random: Random) {
  const floors = Math.max(1, Math.floor((height - 8) / 10));
  const lit = Object.values(LIT_WINDOWS);
  return Array.from({ length: columns * floors }, () =>
    group.sum > 0 && random() < 0.15 + share * 0.7 ? pick(random, lit) : DARK_WINDOW,
  );
}

function drawWindowGrid(
  { x, top, width, height }: Building,
  colors: readonly string[],
  columns: number,
  random: Random,
): string {
  const rows = Math.ceil(colors.length / columns);
  const [cellWidth, floor] = [(width * 0.84) / columns, (height - 6) / rows];
  const windowHeight = Math.max(0.8, Math.min(floor - 1.6, 7));
  return colors
    .map((color, k) => {
      const [column, row] = [k % columns, Math.floor(k / columns)];
      const left = x + width * 0.08 + column * cellWidth + cellWidth * 0.15;
      const blink = blinkOf(random, color !== DARK_WINDOW);
      return rect(left, top + 4 + row * floor, cellWidth * 0.7, windowHeight, color, blink);
    })
    .join('');
}

// A flag on the busiest day, week, month or year. The first one wins a tie.
function drawFlag({ theme, placer }: Context, buildings: readonly Building[], unit: string) {
  const most = Math.max(...buildings.map(({ group: { sum } }) => sum));
  const busiest = buildings.find(({ group: { sum } }) => sum === most);
  if (!busiest || most === 0) return '';
  const { top } = busiest;
  const x = busiest.x + busiest.width / 2;
  const label = `Best ${unit}: ${formatNumber(most)}`;
  const labelWidth = label.length * FLAG_LETTER_WIDTH;
  placer.reserve({ x: x - 2, y: top - 24, width: 18, height: 24 });
  const spot = placer.place(labelWidth, 18, [
    [x + 18, top - 28],
    [x - labelWidth - 6, top - 28],
    [x - labelWidth / 2, top - 46],
  ]);
  const pole = path(`M${px(x)} ${px(top)}v-22`, { stroke: FLAG.pole, 'stroke-width': 1.6 });
  const cloth = element('path', {
    class: 'flag',
    style: `transform-origin:${px(x)}px ${px(top)}px`,
    d: `M${px(x)} ${px(top - 22)}l14 5 -14 5z`,
    fill: theme.accent,
  });
  const look = `font-weight="700" ${halo(theme.ink)}`;
  return pole + cloth + (spot ? text(spot.x, spot.y + 14, 14, FLAG.text, label, look) : '');
}
