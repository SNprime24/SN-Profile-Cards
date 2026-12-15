// The views of the city card, their totals, and the tabs that show the view names.

import { MIDDLE, px, rect, text } from '../../../svg.js';

// The views of the city. In a view, each building is one day, one week, one month or one year.
export const VIEWS = ['days', 'weeks', 'months', 'years'];
const VIEW_NAMES = { days: 'Days', weeks: 'Weeks', months: 'Months', years: 'Years' };
export const UNITS = { days: 'day', weeks: 'week', months: 'month', years: 'year' };
// The days view shows only the last days, so that each day is a building with windows.
const LAST_DAYS = 30;
// With 2 or more views, the card shows each view for this number of seconds, in turn.
export const VIEW_SECONDS = 5;

// The number of contributions in a view, and its text.
export function totalOf(view, { total, calendar, years }) {
  if (view === 'days') return { total: calendar.slice(-LAST_DAYS).reduce((sum, day) => sum + day.count, 0), text: 'contributions in the last month' };
  if (view === 'years') return { total: years.reduce((sum, year) => sum + year.total, 0), text: years.length > 0 ? `contributions since ${years[0].year}` : 'contributions in all years' };
  return { total, text: 'contributions in the last year' };
}

// Each view fades in, shows for VIEW_SECONDS and fades out. Then the next view shows.
export function viewAnimation(count) {
  const share = 100 / count;
  const fade = (100 * 0.5) / (count * VIEW_SECONDS);
  return `@keyframes view{0%{opacity:0}${px(fade)}%,${px(share - fade)}%{opacity:1}${px(share)}%,100%{opacity:0}}.view{animation:view ${count * VIEW_SECONDS}s linear infinite}`;
}

// The names of the views under the title. The name of the view that shows now is lit.
export function drawTabs({ theme, placer }, views) {
  let x = 24;
  let tabs = '';
  views.forEach((view, i) => {
    const name = VIEW_NAMES[view];
    const tabWidth = name.length * 7.2 + 16;
    const lit = `<g class="view" style="animation-delay:${i * VIEW_SECONDS}s"${i > 0 ? ' opacity="0"' : ''}>${rect(x, 124, tabWidth, 20, theme.accent, 'rx="10"')}</g>`;
    tabs += rect(x, 124, tabWidth, 20, '#0a0d20', 'rx="10" opacity=".55"') + lit + text(x + tabWidth / 2, 138, 12, '#ffffff', name, `${MIDDLE} font-weight="600"`);
    x += tabWidth + 6;
  });
  placer.reserve({ x: 18, y: 120, width: x - 12, height: 28 });
  return tabs;
}

// The groups of days for each view: { sum, cells, date, label }. `cells` has the counts that the windows show.
export function groupsOf(view, { calendar, years }) {
  const group = (days) => ({ sum: days.reduce((sum, day) => sum + day.count, 0), cells: days.map((day) => day.count), date: days[0].date });
  if (view === 'days') return calendar.slice(-LAST_DAYS).map((day) => group([day]));
  if (view === 'years') return years.map(({ year, total }) => ({ sum: total, cells: [total], date: `${year}-01-01`, label: String(year) }));
  const groups = [];
  if (view === 'weeks') {
    // The calendar starts on a Sunday, so each group of 7 days is one week.
    for (let i = 0; i < calendar.length; i += 7) groups.push(calendar.slice(i, i + 7));
  } else {
    for (const day of calendar) {
      if (groups.at(-1)?.[0].date.slice(0, 7) === day.date.slice(0, 7)) groups.at(-1).push(day);
      else groups.push([day]);
    }
  }
  return groups.map(group);
}
