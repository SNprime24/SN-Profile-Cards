// The views of the city card, their totals, and the tabs that show the view names.

import {
  group,
  itemAt,
  MIDDLE,
  px,
  rect,
  SEMIBOLD,
  sumOf,
  text,
  type View,
} from '../../../shared/index.ts';
import { LEFT } from '../../utils/index.ts';
import type { Context, Contributions } from './context.ts';

const VIEW_NAMES: Readonly<Record<View, string>> = {
  days: 'Days',
  weeks: 'Weeks',
  months: 'Months',
  years: 'Years',
};
export const UNITS: Readonly<Record<View, string>> = {
  days: 'day',
  weeks: 'week',
  months: 'month',
  years: 'year',
};
// The days view shows only the last days, so that each day is a building with windows.
const LAST_DAYS = 30;
const DAYS_IN_WEEK = 7;
const MONTH_LENGTH = 'YYYY-MM'.length;
// With 2 or more views, the card shows each view for this number of seconds, in turn.
const VIEW_SECONDS = 5;
const FADE_SECONDS = 0.5;

const TAB = { y: 124, height: 20, letterWidth: 7.2, padding: 16, gap: 6 };
const TAB_COLORS = { background: '#0a0d20', text: '#ffffff' };

type Day = Contributions['calendar'][number];

export interface ViewTotal {
  readonly total: number;
  readonly text: string;
}

// The number of contributions in a view, and its text.
export function totalOf(view: View, { total, calendar, years }: Contributions): ViewTotal {
  if (view === 'days') {
    const lastDays = calendar.slice(-LAST_DAYS);
    return { total: sumOf(lastDays, (day) => day.count), text: 'contributions in the last month' };
  }
  if (view === 'years') {
    const first = years[0];
    const label = first ? `contributions since ${first.year}` : 'contributions in all years';
    return { total: sumOf(years, (year) => year.total), text: label };
  }
  return { total, text: 'contributions in the last year' };
}

// The layer of view number `index`. The first view shows when there is no motion.
export function viewLayer(index: number, svg: string): string {
  const style = `animation-delay:${index * VIEW_SECONDS}s`;
  return group({ class: 'view', style, opacity: index > 0 ? 0 : undefined }, svg);
}

// Each view fades in, shows for VIEW_SECONDS and fades out. Then the next view shows.
export function viewAnimation(count: number): string {
  const share = 100 / count;
  const fade = (100 * FADE_SECONDS) / (count * VIEW_SECONDS);
  const show = `${px(fade)}%,${px(share - fade)}%{opacity:1}`;
  return (
    `@keyframes view{0%{opacity:0}${show}${px(share)}%,100%{opacity:0}}` +
    `.view{animation:view ${count * VIEW_SECONDS}s linear infinite}`
  );
}

// The names of the views under the title. The name of the view that shows now is lit.
export function drawTabs({ theme, placer }: Context, views: readonly View[]): string {
  const { y, height } = TAB;
  let x = LEFT;
  let tabs = '';
  for (const [i, view] of views.entries()) {
    const name = VIEW_NAMES[view];
    const width = name.length * TAB.letterWidth + TAB.padding;
    const nameLook = `${MIDDLE} ${SEMIBOLD}`;
    tabs +=
      rect(x, y, width, height, TAB_COLORS.background, 'rx="10" opacity=".55"') +
      viewLayer(i, rect(x, y, width, height, theme.accent, 'rx="10"')) +
      text(x + width / 2, 138, 12, TAB_COLORS.text, name, nameLook);
    x += width + TAB.gap;
  }
  placer.reserve({ x: 18, y: 120, width: x - 12, height: 28 });
  return tabs;
}

// The days of one building.
export interface DayGroup {
  readonly sum: number;
  // The counts that the windows show.
  readonly cells: readonly number[];
  // The first date.
  readonly date: string;
}

const groupDays = (days: readonly Day[]): DayGroup => ({
  sum: sumOf(days, (day) => day.count),
  cells: days.map((day) => day.count),
  date: itemAt(days, 0).date,
});

// The groups of days for each view, oldest first.
export function groupsOf(view: View, { calendar, years }: Contributions): DayGroup[] {
  switch (view) {
    case 'days':
      return calendar.slice(-LAST_DAYS).map((day) => groupDays([day]));
    case 'weeks':
      return weeksOf(calendar).map(groupDays);
    case 'months':
      return monthsOf(calendar).map(groupDays);
    case 'years':
      return years.map(({ year, total }) => ({
        sum: total,
        cells: [total],
        date: `${year}-01-01`,
      }));
  }
}

// The calendar starts on a Sunday, so each group of 7 days is one week.
const weeksOf = (calendar: readonly Day[]): Day[][] =>
  Array.from({ length: Math.ceil(calendar.length / DAYS_IN_WEEK) }, (_, i) =>
    calendar.slice(i * DAYS_IN_WEEK, (i + 1) * DAYS_IN_WEEK),
  );

function monthsOf(calendar: readonly Day[]): Day[][] {
  const months = new Map<string, Day[]>();
  for (const day of calendar) {
    const month = day.date.slice(0, MONTH_LENGTH);
    const days = months.get(month) ?? [];
    days.push(day);
    months.set(month, days);
  }
  return [...months.values()];
}
