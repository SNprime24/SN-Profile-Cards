// The names under the street of the city: the dates, the months, or the years.

import { itemAt, MIDDLE, monthName, text, type Theme, type View } from '../../../shared/index.ts';
import { GROUND_Y } from './layout.ts';
import type { DayGroup } from './views.ts';

const LABEL_SIZE = 12;
// The days view shows each 5th date.
const DAYS_BETWEEN_LABELS = 5;
// A month with fewer days than this in the last year has no name, so that the names do not touch.
const MIN_MONTH_DAYS = 10;

interface Street {
  readonly left: number;
  // The width of one building and the gap after it.
  readonly step: number;
  readonly theme: Theme;
}

export function streetLabels(view: View, groups: readonly DayGroup[], street: Street): string {
  if (view === 'weeks') return weekLabels(groups, street);
  const names = { days: dayNames, months: monthNames, years: yearNames }[view](groups);
  return names
    .map((name, i) =>
      name === null ? '' : drawLabel(street, street.left + (i + 0.5) * street.step, name, MIDDLE),
    )
    .join('');
}

const drawLabel = ({ theme }: Street, x: number, name: string, anchor = ''): string =>
  text(x, GROUND_Y + 22, LABEL_SIZE, theme.soft, name, anchor);

const yearNames = (groups: readonly DayGroup[]): string[] =>
  groups.map(({ date }) => date.slice(0, 4));

// The oldest month has no name when the newest month shows the same name,
// so that each name shows once.
function monthNames(groups: readonly DayGroup[]): (string | null)[] {
  const isShort = ({ cells }: DayGroup) => cells.length < MIN_MONTH_DAYS;
  return groups.map((group, i) => {
    const name = monthName(group.date);
    const newest = itemAt(groups, -1);
    const isRepeated =
      i === 0 && groups.length > 1 && !isShort(newest) && name === monthName(newest.date);
    return isShort(group) || isRepeated ? null : name;
  });
}

// Each 5th date, counted back from today. A date has the month name when the month is new.
function dayNames(groups: readonly DayGroup[]): (string | null)[] {
  let lastMonth = '';
  return groups.map(({ date }, i) => {
    if ((groups.length - 1 - i) % DAYS_BETWEEN_LABELS !== 0) return null;
    const month = monthName(date);
    const day = String(Number(date.slice(8)));
    const name = month === lastMonth ? day : `${day} ${month}`;
    lastMonth = month;
    return name;
  });
}

// The name of a month starts at its first week. The first week and the last 2 weeks have no name.
function weekLabels(groups: readonly DayGroup[], street: Street): string {
  const months = groups.map(({ date }) => monthName(date));
  return months
    .map((month, i) => {
      const isNew = i > 0 && i < months.length - 2 && month !== months[i - 1];
      return isNew ? drawLabel(street, street.left + i * street.step, month) : '';
    })
    .join('');
}
